const express = require('express');
const crypto = require('crypto');
const pool = require('../config/database');
const razorpay = require('../config/razorpay');
const { authenticate, authorize, logActivity } = require('../middleware/auth');
const router = express.Router();

const generatePaymentNumber = () => 'PAY' + Date.now().toString().slice(-8);
const generateReceiptNumber = () => 'RCP' + Date.now().toString().slice(-8);

// ─────────────────────────────────────────────
// POST /api/payments/razorpay/create-order
// School clicks "Pay Now" → creates a Razorpay order
// ─────────────────────────────────────────────
router.post('/razorpay/create-order', authenticate, authorize('school_coordinator'), async (req, res) => {
  const { booking_id } = req.body;
  if (!booking_id) return res.status(400).json({ success: false, message: 'booking_id required' });

  try {
    const bookingResult = await pool.query(`
      SELECT b.*, su.school_id FROM bookings b
      JOIN school_users su ON su.school_id = b.school_id AND su.user_id = $1
      WHERE b.id = $2 AND b.status = 'approved'
    `, [req.user.id, booking_id]);

    const booking = bookingResult.rows[0];
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found or not approved' });

    // Block duplicate payment attempts
    const existing = await pool.query(
      `SELECT id, status FROM payments WHERE booking_id = $1 AND status != 'rejected'`, [booking_id]
    );
    if (existing.rows.some(p => p.status === 'verified')) {
      return res.status(409).json({ success: false, message: 'This booking is already paid' });
    }

    const amountPaise = Math.round(parseFloat(booking.amount) * 100);

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: booking.booking_number,
      notes: { booking_id: booking.id, school_id: booking.school_id },
    });

    res.json({
      success: true,
      data: {
        order_id: order.id,
        amount: amountPaise,
        currency: 'INR',
        key_id: process.env.RAZORPAY_KEY_ID,
        booking_number: booking.booking_number,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to create payment order' });
  }
});

// ─────────────────────────────────────────────
// POST /api/payments/razorpay/verify
// Frontend calls this after Razorpay checkout succeeds
// We verify the signature server-side — this is the real "did it actually pay" check
// ─────────────────────────────────────────────
router.post('/razorpay/verify', authenticate, authorize('school_coordinator'), async (req, res) => {
  const { booking_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!booking_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Missing payment verification fields' });
  }

  // Verify signature: HMAC-SHA256(order_id + "|" + payment_id, key_secret)
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Payment verification failed — signature mismatch' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const bookingResult = await client.query(`
      SELECT b.*, su.school_id FROM bookings b
      JOIN school_users su ON su.school_id = b.school_id AND su.user_id = $1
      WHERE b.id = $2
    `, [req.user.id, booking_id]);
    const booking = bookingResult.rows[0];
    if (!booking) throw new Error('Booking not found');

    const paymentNumber = generatePaymentNumber();
    const paymentResult = await client.query(
      `INSERT INTO payments
        (booking_id, payment_number, amount, payment_method, transaction_ref, payment_date, status, verified_at)
       VALUES ($1, $2, $3, 'upi', $4, NOW(), 'verified', NOW())
       RETURNING *`,
      [booking_id, paymentNumber, booking.amount, razorpay_payment_id]
    );
    const payment = paymentResult.rows[0];

    // Auto-generate receipt — no admin step needed since Razorpay already confirmed the money
    const receiptNumber = generateReceiptNumber();
    const receiptResult = await client.query(
      `INSERT INTO receipts (receipt_number, payment_id, booking_id, school_id, total_amount)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [receiptNumber, payment.id, booking_id, booking.school_id, payment.amount]
    );

    await client.query(
      `INSERT INTO notifications (school_id, type, title, message, data)
       VALUES ($1, 'payment_verified', 'Payment Successful ✅', $2, $3)`,
      [booking.school_id,
       `Payment for booking ${booking.booking_number} was successful. Receipt ${receiptNumber} is ready.`,
       JSON.stringify({ receipt_id: receiptResult.rows[0].id })]
    );

    await client.query('COMMIT');
    res.json({ success: true, data: { payment, receipt: receiptResult.rows[0] }, message: 'Payment verified successfully' });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ success: false, message: err.message || 'Verification failed' });
  } finally {
    client.release();
  }
});

// ─────────────────────────────────────────────
// Below: existing manual payment endpoints kept for offline/cash payments
// ─────────────────────────────────────────────

// POST /api/payments - manual submission (cash, cheque, or manual UPI claim)
router.post('/', authenticate, authorize('school_coordinator'), async (req, res) => {
  const { booking_id, payment_method, transaction_ref, payment_date, amount, screenshot_url } = req.body;
  if (!booking_id || !payment_method || !transaction_ref) {
    return res.status(400).json({ success: false, message: 'booking_id, payment_method, and transaction_ref are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bookingResult = await client.query(`
      SELECT b.*, su.school_id FROM bookings b
      JOIN school_users su ON su.school_id = b.school_id AND su.user_id = $1
      WHERE b.id = $2 AND b.status = 'approved'
    `, [req.user.id, booking_id]);

    if (!bookingResult.rows[0]) return res.status(404).json({ success: false, message: 'Booking not found or not approved' });
    const booking = bookingResult.rows[0];

    const existingPayment = await client.query(
      `SELECT id FROM payments WHERE booking_id = $1 AND status != 'rejected'`, [booking_id]
    );
    if (existingPayment.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Payment already submitted for this booking' });
    }

    const paymentNumber = generatePaymentNumber();
    const result = await client.query(
      `INSERT INTO payments (booking_id, payment_number, amount, payment_method, transaction_ref, payment_date, screenshot_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [booking_id, paymentNumber, amount || booking.amount, payment_method, transaction_ref, payment_date || new Date(), screenshot_url]
    );

    await client.query(
      `INSERT INTO notifications (school_id, type, title, message, data)
       VALUES ($1, 'payment_submitted', 'Payment Submitted for Verification', $2, $3)`,
      [booking.school_id,
       `Payment ${paymentNumber} submitted for booking ${booking.booking_number}. Please verify.`,
       JSON.stringify({ payment_id: result.rows[0].id, booking_id })]
    );

    await client.query('COMMIT');
    res.status(201).json({ success: true, data: result.rows[0], message: 'Payment submitted for verification' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: 'Failed to submit payment' });
  } finally {
    client.release();
  }
});

// PUT /api/payments/:id/verify - admin manually verifies offline payments (cash/cheque only)
router.put('/:id/verify', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const paymentResult = await client.query(
      `UPDATE payments SET status='verified', verified_by=$1, verified_at=NOW()
       WHERE id=$2 AND status='pending' RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (!paymentResult.rows[0]) return res.status(404).json({ success: false, message: 'Payment not found' });
    const payment = paymentResult.rows[0];

    const receiptNumber = generateReceiptNumber();
    const bookingResult = await client.query('SELECT school_id FROM bookings WHERE id = $1', [payment.booking_id]);
    const schoolId = bookingResult.rows[0].school_id;

    const receiptResult = await client.query(
      `INSERT INTO receipts (receipt_number, payment_id, booking_id, school_id, issued_by, total_amount)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [receiptNumber, payment.id, payment.booking_id, schoolId, req.user.id, payment.amount]
    );

    await client.query(
      `INSERT INTO notifications (school_id, type, title, message, data)
       VALUES ($1, 'payment_verified', 'Payment Verified ✅', $2, $3)`,
      [schoolId, `Your payment has been verified. Receipt ${receiptNumber} is ready.`,
       JSON.stringify({ receipt_id: receiptResult.rows[0].id })]
    );

    await client.query('COMMIT');
    await logActivity(req, 'VERIFY_PAYMENT', 'payment', payment.id, `Verified payment ${payment.payment_number}`);
    res.json({ success: true, data: { payment, receipt: receiptResult.rows[0] } });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: 'Failed to verify payment' });
  } finally {
    client.release();
  }
});

// PUT /api/payments/:id/reject
router.put('/:id/reject', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { reason } = req.body;
  try {
    const result = await pool.query(
      `UPDATE payments SET status='rejected', notes=$1, verified_by=$2, verified_at=NOW()
       WHERE id=$3 RETURNING *`,
      [reason, req.user.id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Payment not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to reject payment' });
  }
});

// GET /api/payments
router.get('/', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { status, from, to, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  try {
    let sql = `
      SELECT p.*, b.booking_number, b.amount as booking_amount,
        sch.name as school_name, s.date as slot_date, s.start_time, s.end_time
      FROM payments p
      JOIN bookings b ON b.id = p.booking_id
      JOIN schools sch ON sch.id = b.school_id
      JOIN slots s ON s.id = b.slot_id
      WHERE 1=1
    `;
    const params = [];
    if (status) { params.push(status); sql += ` AND p.status = $${params.length}`; }
    if (from) { params.push(from); sql += ` AND s.date >= $${params.length}`; }
    if (to) { params.push(to); sql += ` AND s.date <= $${params.length}`; }
    sql += ` ORDER BY p.created_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`;
    params.push(limit, offset);

    const result = await pool.query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch payments' });
  }
});

// GET /api/payments/receipt/:receiptId
router.get('/receipt/:receiptId', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, p.payment_method, p.transaction_ref, p.payment_date,
        b.booking_number, b.purpose, b.expected_students,
        s.date as slot_date, s.start_time, s.end_time,
        sch.name as school_name, sch.school_code, sch.address as school_address,
        sch.principal_name, sch.contact_phone, sch.contact_email
      FROM receipts r
      JOIN payments p ON p.id = r.payment_id
      JOIN bookings b ON b.id = r.booking_id
      JOIN slots s ON s.id = b.slot_id
      JOIN schools sch ON sch.id = r.school_id
      WHERE r.id = $1
    `, [req.params.receiptId]);

    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Receipt not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch receipt' });
  }
});

module.exports = router;