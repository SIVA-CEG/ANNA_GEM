const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize, logActivity } = require('../middleware/auth');
const router = express.Router();

// GET /api/schools - admin: list all schools
router.get('/', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { search } = req.query;
  try {
    let sql = `
      SELECT s.*,
        COUNT(DISTINCT b.id) as total_bookings,
        COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'completed') as completed_bookings,
        COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'verified'), 0) as total_paid
      FROM schools s
      LEFT JOIN bookings b ON b.school_id = s.id
      LEFT JOIN payments p ON p.booking_id = b.id
      WHERE 1=1
    `;
    const params = [];
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (s.name ILIKE $${params.length} OR s.school_code ILIKE $${params.length})`;
    }
    sql += ` GROUP BY s.id ORDER BY s.created_at DESC`;
    const result = await pool.query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch schools' });
  }
});

// GET /api/schools/:id
router.get('/:id', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM schools WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'School not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch school' });
  }
});

// PUT /api/schools/:id - verify / update / activate-deactivate
router.put('/:id', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { is_verified, is_active, name, address, city, principal_name, contact_phone } = req.body;
  try {
    const result = await pool.query(
      `UPDATE schools SET
        is_verified = COALESCE($1, is_verified),
        is_active = COALESCE($2, is_active),
        name = COALESCE($3, name),
        address = COALESCE($4, address),
        city = COALESCE($5, city),
        principal_name = COALESCE($6, principal_name),
        contact_phone = COALESCE($7, contact_phone)
       WHERE id = $8 RETURNING *`,
      [is_verified, is_active, name, address, city, principal_name, contact_phone, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'School not found' });
    await logActivity(req, 'UPDATE_SCHOOL', 'school', req.params.id, `Updated school ${result.rows[0].name}`);
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update school' });
  }
});

module.exports = router;