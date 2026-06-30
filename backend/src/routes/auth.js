const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// POST /api/auth/register-school
router.post('/register-school', [
  body('schoolName').trim().notEmpty().withMessage('School name is required'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('coordinatorName').trim().notEmpty(),
  body('phone').optional().isMobilePhone(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { schoolName, email, password, coordinatorName, phone, address, city, principalName } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existingUser = await client.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const hash = await bcrypt.hash(password, 12);
    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, 'school_coordinator') RETURNING id, name, email, role`,
      [coordinatorName, email, hash, phone]
    );
    const user = userResult.rows[0];

    // Generate school code
    const schoolCode = 'SCH' + Date.now().toString().slice(-6);
    const schoolResult = await client.query(
      `INSERT INTO schools (name, address, city, principal_name, contact_email, contact_phone, school_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, name, school_code`,
      [schoolName, address, city, principalName, email, phone, schoolCode]
    );
    const school = schoolResult.rows[0];

    await client.query(
      `INSERT INTO school_users (user_id, school_id, is_primary) VALUES ($1, $2, true)`,
      [user.id, school.id]
    );

    await client.query('COMMIT');

    const token = generateToken(user.id);
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: { token, user: { ...user, school } }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ success: false, message: 'Registration failed' });
  } finally {
    client.release();
  }
});

// POST /api/auth/login
router.post('/login', [
  body('email').isEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { email, password } = req.body;
  try {
    const result = await pool.query(
      `SELECT u.*, su.school_id,
       s.name as school_name, s.school_code, s.is_verified as school_verified
       FROM users u
       LEFT JOIN school_users su ON su.user_id = u.id AND su.is_primary = true
       LEFT JOIN schools s ON s.id = su.school_id
       WHERE u.email = $1`,
      [email]
    );

    const user = result.rows[0];
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });
    if (!user.is_active) return res.status(403).json({ success: false, message: 'Account deactivated' });

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = generateToken(user.id);
    const { password_hash, ...userdata } = user;

    res.json({
      success: true,
      data: { token, user: userdata }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.phone, u.avatar_url, u.created_at,
       su.school_id, s.name as school_name, s.school_code, s.is_verified, s.logo_url as school_logo
       FROM users u
       LEFT JOIN school_users su ON su.user_id = u.id AND su.is_primary = true
       LEFT JOIN schools s ON s.id = su.school_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', authenticate, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 8 }),
], async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  try {
    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const isValid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!isValid) return res.status(400).json({ success: false, message: 'Current password incorrect' });

    const hash = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to change password' });
  }
});

module.exports = router;