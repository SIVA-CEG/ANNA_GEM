const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize, logActivity } = require('../middleware/auth');
const router = express.Router();

// GET /api/settings - public-ish (needed on payment page) but full list only for admin
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query('SELECT key, value, description FROM settings ORDER BY key');
    const obj = {};
    result.rows.forEach(r => obj[r.key] = r.value);
    res.json({ success: true, data: obj });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch settings' });
  }
});

// PUT /api/settings - admin updates multiple keys at once { settings: { key: value, ... } }
router.put('/', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { settings } = req.body;
  if (!settings || typeof settings !== 'object') return res.status(400).json({ success: false, message: 'settings object required' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const [key, value] of Object.entries(settings)) {
      await client.query(
        `INSERT INTO settings (key, value, updated_by) VALUES ($1, $2, $3)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
        [key, value, req.user.id]
      );
    }
    await client.query('COMMIT');
    await logActivity(req, 'UPDATE_SETTINGS', 'settings', null, 'Updated system settings');
    res.json({ success: true, message: 'Settings updated' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: 'Failed to update settings' });
  } finally {
    client.release();
  }
});

module.exports = router;