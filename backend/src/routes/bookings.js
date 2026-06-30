const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize, logActivity } = require('../middleware/auth');
const router = express.Router();

const generateBookingNumber = () => 'BK' + Date.now().toString().slice(-8);

// GET /api/bookings - Get bookings (admin: all, school: own)
router.get('/', authenticate, async (req, res) => {
  const { status, from, to, school_id, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  const isAdmin = ['super_admin', 'admin'].includes(req.user.role);

  try {
    // For school coordinators, get their school_id
    let schoolId = school_id;
    if (!isAdmin) {
      const schoolResult = await pool.query(
        'SELECT school_id FROM school_users WHERE user_id = $1 AND is_primary = true',
        [req.user.id]
      );
      if (!schoolResult.rows[0]) return res.status(403).json({ success: false, message: 'No school associated' });
      schoolId = schoolResult.rows[0].school_id;
    }

    let sql = `
      SELECT b.*,
        s.date, s.start_time, s.end_time, s.base_price,
        sch.name as school_name, sch.school_code,
        u.name as booked_by_name, u.email as booked_by_email,
        ap.name as approved_by_name,
        p.status as payment_status, p.amount as paid_amount, p.payment_method
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      JOIN schools sch ON sch.id = b.school_id
      JOIN users u ON u.id = b.booked_by
      LEFT JOIN users ap ON ap.id = b.approved_by
      LEFT JOIN payments p ON p.booking_id = b.id
      WHERE 1=1
    `;
    const params = [];

    if (!isAdmin && schoolId) {
      params.push(schoolId);
      sql += ` AND b.school_id = $${params.length}`;
    } else if (schoolId) {
      params.push(schoolId);
      sql += ` AND b.school_id = $${params.length}`;
    }

    if (status) {
      params.push(status);
      sql += ` AND b.status = $${params.length}`;
    }
    if (from) { params.push(from); sql += ` AND s.date >= $${params.length}`; }
    if (to) { params.push(to); sql += ` AND s.date <= $${params.length}`; }

    sql += ` ORDER BY b.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(sql, params);
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM bookings b
       JOIN slots s ON s.id = b.slot_id
       WHERE 1=1 ${!isAdmin && schoolId ? `AND b.school_id = '${schoolId}'` : ''}
       ${status ? `AND b.status = '${status}'` : ''}`,
      []
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
  }
});

// POST /api/bookings - School creates booking request
router.post('/', authenticate, authorize('school_coordinator'), async (req, res) => {
  const { slot_id, purpose, expected_students, special_requirements } = req.body;
  if (!slot_id) return res.status(400).json({ success: false, message: 'Slot is required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get school
    const schoolResult = await client.query(
      'SELECT school_id FROM school_users WHERE user_id = $1 AND is_primary = true',
      [req.user.id]
    );
    if (!schoolResult.rows[0]) throw new Error('No school');
    const schoolId = schoolResult.rows[0].school_id;

    // Verify slot availability
    const slotResult = await client.query(
      `SELECT s.*,
       COUNT(b.id) FILTER (WHERE b.status IN ('pending','approved')) as booked_count
       FROM slots s
       LEFT JOIN bookings b ON b.slot_id = s.id
       WHERE s.id = $1 AND s.date >= CURRENT_DATE
       GROUP BY s.id`,
      [slot_id]
    );
    const slot = slotResult.rows[0];
    if (!slot) return res.status(404).json({ success: false, message: 'Slot not found' });
    if (!slot.is_available) return res.status(400).json({ success: false, message: 'Slot not available' });
    if (parseInt(slot.booked_count) >= slot.max_capacity) {
      return res.status(400).json({ success: false, message: 'Slot is fully booked' });
    }

    // Check if this school already booked this slot
    const dupCheck = await client.query(
      `SELECT id FROM bookings WHERE school_id = $1 AND slot_id = $2 AND status NOT IN ('rejected','cancelled')`,
      [schoolId, slot_id]
    );
    if (dupCheck.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'You have already booked this slot' });
    }

    const bookingNumber = generateBookingNumber();
    const result = await client.query(
      `INSERT INTO bookings (booking_number, school_id, slot_id, booked_by, purpose, expected_students, special_requirements, amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [bookingNumber, schoolId, slot_id, req.user.id, purpose, expected_students, special_requirements, slot.base_price]
    );
    const booking = result.rows[0];

    // Notify admin
    await client.query(
      `INSERT INTO notifications (school_id, type, title, message, data)
       VALUES ($1, 'new_booking', 'New Booking Request', $2, $3)`,
      [schoolId,
       `Booking ${bookingNumber} received for ${slot.date}`,
       JSON.stringify({ booking_id: booking.id, booking_number: bookingNumber })]
    );

    await client.query('COMMIT');
    await logActivity(req, 'CREATE_BOOKING', 'booking', booking.id, `Booking ${bookingNumber} created`);

    res.status(201).json({ success: true, data: booking, message: 'Booking request submitted successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ success: false, message: err.message || 'Failed to create booking' });
  } finally {
    client.release();
  }
});

// GET /api/bookings/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT b.*,
        s.date, s.start_time, s.end_time, s.base_price, s.notes as slot_notes,
        sch.name as school_name, sch.school_code, sch.address as school_address,
        sch.principal_name, sch.contact_phone,
        u.name as booked_by_name, u.email as booked_by_email, u.phone as booked_by_phone,
        ap.name as approved_by_name,
        p.id as payment_id, p.payment_number, p.status as payment_status,
        p.amount as paid_amount, p.payment_method, p.transaction_ref, p.payment_date,
        r.id as receipt_id, r.receipt_number, r.issued_at
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      JOIN schools sch ON sch.id = b.school_id
      JOIN users u ON u.id = b.booked_by
      LEFT JOIN users ap ON ap.id = b.approved_by
      LEFT JOIN payments p ON p.booking_id = b.id
      LEFT JOIN receipts r ON r.booking_id = b.id
      WHERE b.id = $1
    `, [req.params.id]);

    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch booking' });
  }
});

// PUT /api/bookings/:id/approve - Admin approves
router.put('/:id/approve', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `UPDATE bookings SET status='approved', approved_by=$1, approved_at=NOW()
       WHERE id=$2 AND status='pending' RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Booking not found or already processed' });

    const booking = result.rows[0];
    // Notify school
    await client.query(
      `INSERT INTO notifications (school_id, type, title, message, data)
       VALUES ($1, 'booking_approved', 'Booking Approved! ✅', $2, $3)`,
      [booking.school_id,
       `Your booking ${booking.booking_number} has been approved. Please proceed with payment.`,
       JSON.stringify({ booking_id: booking.id })]
    );

    await client.query('COMMIT');
    await logActivity(req, 'APPROVE_BOOKING', 'booking', booking.id, `Approved booking ${booking.booking_number}`);
    res.json({ success: true, data: booking, message: 'Booking approved' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: 'Failed to approve booking' });
  } finally {
    client.release();
  }
});

// PUT /api/bookings/:id/reject
router.put('/:id/reject', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { reason } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `UPDATE bookings SET status='rejected', rejection_reason=$1, approved_by=$2, approved_at=NOW()
       WHERE id=$3 AND status='pending' RETURNING *`,
      [reason, req.user.id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Booking not found' });

    const booking = result.rows[0];
    await client.query(
      `INSERT INTO notifications (school_id, type, title, message, data)
       VALUES ($1, 'booking_rejected', 'Booking Request Rejected', $2, $3)`,
      [booking.school_id,
       `Your booking ${booking.booking_number} was rejected. Reason: ${reason || 'No reason provided'}`,
       JSON.stringify({ booking_id: booking.id })]
    );

    await client.query('COMMIT');
    res.json({ success: true, data: booking });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: 'Failed to reject booking' });
  } finally {
    client.release();
  }
});

// PUT /api/bookings/:id/cancel - School cancels
router.put('/:id/cancel', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE bookings SET status='cancelled' WHERE id=$1 AND status='pending' AND booked_by=$2 RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Cannot cancel this booking' });
    res.json({ success: true, message: 'Booking cancelled' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to cancel booking' });
  }
});

// PUT /api/bookings/:id/complete - Admin marks complete
router.put('/:id/complete', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE bookings SET status='completed' WHERE id=$1 AND status='approved' RETURNING *`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to complete booking' });
  }
});

module.exports = router;