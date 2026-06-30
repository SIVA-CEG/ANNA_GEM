const express = require('express');
const { body, validationResult, query } = require('express-validator');
const pool = require('../config/database');
const { authenticate, authorize, logActivity } = require('../middleware/auth');
const router = express.Router();

// GET /api/slots?date=&month=&year= - Public: get available slots
router.get('/', async (req, res) => {
  const { date, month, year, from, to } = req.query;
  try {
    let sql = `
      SELECT s.*,
        COUNT(b.id) FILTER (WHERE b.status IN ('pending','approved')) as booked_count,
        CASE WHEN COUNT(b.id) FILTER (WHERE b.status IN ('pending','approved')) >= s.max_capacity
             THEN false ELSE s.is_available END as actually_available
      FROM slots s
      LEFT JOIN bookings b ON b.slot_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (date) {
      params.push(date);
      sql += ` AND s.date = $${params.length}`;
    } else if (month && year) {
      params.push(year, month);
      sql += ` AND EXTRACT(YEAR FROM s.date) = $${params.length-1} AND EXTRACT(MONTH FROM s.date) = $${params.length}`;
    } else if (from && to) {
      params.push(from, to);
      sql += ` AND s.date BETWEEN $${params.length-1} AND $${params.length}`;
    } else {
      sql += ` AND s.date >= CURRENT_DATE`;
    }

    sql += ` GROUP BY s.id ORDER BY s.date ASC, s.start_time ASC`;

    const result = await pool.query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch slots' });
  }
});

// GET /api/slots/calendar?month=&year=
router.get('/calendar', async (req, res) => {
  const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;
  try {
    const result = await pool.query(`
      SELECT
        s.date,
        COUNT(s.id) as total_slots,
        COUNT(s.id) FILTER (WHERE s.is_available = true) as available_slots,
        COUNT(b.id) FILTER (WHERE b.status IN ('pending','approved')) as booked_count
      FROM slots s
      LEFT JOIN bookings b ON b.slot_id = s.id
      WHERE EXTRACT(YEAR FROM s.date) = $1 AND EXTRACT(MONTH FROM s.date) = $2
      GROUP BY s.date
      ORDER BY s.date
    `, [year, month]);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch calendar' });
  }
});

// POST /api/slots - Admin: create slot
router.post('/', authenticate, authorize('super_admin', 'admin'), [
  body('date').isDate(),
  body('start_time').matches(/^\d{2}:\d{2}$/),
  body('end_time').matches(/^\d{2}:\d{2}$/),
  body('base_price').isNumeric(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { date, start_time, end_time, base_price, notes, max_capacity = 1, is_available = true } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO slots (date, start_time, end_time, base_price, notes, max_capacity, is_available, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [date, start_time, end_time, base_price, notes, max_capacity, is_available, req.user.id]
    );
    await logActivity(req, 'CREATE_SLOT', 'slot', result.rows[0].id, `Created slot for ${date}`);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ success: false, message: 'Slot already exists for this time' });
    res.status(500).json({ success: false, message: 'Failed to create slot' });
  }
});

// POST /api/slots/bulk - Admin: bulk create slots
router.post('/bulk', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { slots } = req.body;
  if (!Array.isArray(slots) || slots.length === 0) {
    return res.status(400).json({ success: false, message: 'Slots array required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const created = [];
    for (const slot of slots) {
      const { date, start_time, end_time, base_price, notes, max_capacity = 1 } = slot;
      const r = await client.query(
        `INSERT INTO slots (date, start_time, end_time, base_price, notes, max_capacity, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING RETURNING *`,
        [date, start_time, end_time, base_price, notes, max_capacity, req.user.id]
      );
      if (r.rows[0]) created.push(r.rows[0]);
    }
    await client.query('COMMIT');
    res.status(201).json({ success: true, data: created, created: created.length });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: 'Bulk create failed' });
  } finally {
    client.release();
  }
});

// PUT /api/slots/:id
router.put('/:id', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { base_price, notes, max_capacity, is_available } = req.body;
  try {
    const result = await pool.query(
      `UPDATE slots SET base_price=$1, notes=$2, max_capacity=$3, is_available=$4
       WHERE id=$5 RETURNING *`,
      [base_price, notes, max_capacity, is_available, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Slot not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update slot' });
  }
});

// DELETE /api/slots/:id
router.delete('/:id', authenticate, authorize('super_admin'), async (req, res) => {
  try {
    const bookings = await pool.query(
      `SELECT id FROM bookings WHERE slot_id = $1 AND status IN ('pending','approved')`,
      [req.params.id]
    );
    if (bookings.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete slot with active bookings' });
    }
    await pool.query('DELETE FROM slots WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Slot deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete slot' });
  }
});

module.exports = router;