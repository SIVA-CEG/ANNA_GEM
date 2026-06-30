const express = require('express');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

// GET /api/notifications
router.get('/', authenticate, async (req, res) => {
  const { limit = 20 } = req.query;
  const isAdmin = ['super_admin', 'admin'].includes(req.user.role);
  try {
    let sql, params;
    if (isAdmin) {
      // Admins see notifications not tied to a specific school's user, plus all school-targeted ones
      sql = `SELECT * FROM notifications WHERE user_id IS NULL OR user_id = $1 ORDER BY created_at DESC LIMIT $2`;
      params = [req.user.id, limit];
    } else {
      const schoolResult = await pool.query(
        'SELECT school_id FROM school_users WHERE user_id = $1 AND is_primary = true', [req.user.id]
      );
      const schoolId = schoolResult.rows[0]?.school_id;
      sql = `SELECT * FROM notifications WHERE school_id = $1 ORDER BY created_at DESC LIMIT $2`;
      params = [schoolId, limit];
    }
    const result = await pool.query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', authenticate, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = true WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update notification' });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', authenticate, async (req, res) => {
  const isAdmin = ['super_admin', 'admin'].includes(req.user.role);
  try {
    if (isAdmin) {
      await pool.query('UPDATE notifications SET is_read = true WHERE user_id = $1 OR user_id IS NULL', [req.user.id]);
    } else {
      const schoolResult = await pool.query(
        'SELECT school_id FROM school_users WHERE user_id = $1 AND is_primary = true', [req.user.id]
      );
      await pool.query('UPDATE notifications SET is_read = true WHERE school_id = $1', [schoolResult.rows[0]?.school_id]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update notifications' });
  }
});

module.exports = router;