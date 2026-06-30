const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authenticate, authorize, logActivity } = require('../middleware/auth');
const router = express.Router();

// GET /api/users - super_admin only: list office staff
router.get('/', authenticate, authorize('super_admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, phone, role, is_active, created_at FROM users
       WHERE role IN ('super_admin','admin') ORDER BY created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// POST /api/users - create office staff
router.post('/', authenticate, authorize('super_admin'), async (req, res) => {
  const { name, email, password, phone, role = 'admin' } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'name, email, password required' });
  try {
    const exists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rows[0]) return res.status(409).json({ success: false, message: 'Email already in use' });
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, phone, role) VALUES ($1,$2,$3,$4,$5)
       RETURNING id, name, email, phone, role, is_active, created_at`,
      [name, email, hash, phone, role]
    );
    await logActivity(req, 'CREATE_USER', 'user', result.rows[0].id, `Created staff account ${email}`);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create user' });
  }
});

// PUT /api/users/:id/toggle-active
router.put('/:id/toggle-active', authenticate, authorize('super_admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, is_active`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update user' });
  }
});

// DELETE /api/users/:id
router.delete('/:id', authenticate, authorize('super_admin'), async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
  try {
    await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'User removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

module.exports = router;