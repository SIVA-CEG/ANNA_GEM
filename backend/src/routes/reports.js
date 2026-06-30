const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

// GET /api/reports/overview?from=&to=
router.get('/overview', authenticate, authorize('super_admin', 'admin'), async (req, res) => {
  const { from, to } = req.query;
  try {
    const dateFilter = from && to ? `AND s.date BETWEEN '${from}' AND '${to}'` : '';

    const bookingStats = await pool.query(`
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE b.status = 'pending') as pending,
        COUNT(*) FILTER (WHERE b.status = 'approved') as approved,
        COUNT(*) FILTER (WHERE b.status = 'rejected') as rejected,
        COUNT(*) FILTER (WHERE b.status = 'completed') as completed,
        COUNT(*) FILTER (WHERE b.status = 'cancelled') as cancelled
      FROM bookings b JOIN slots s ON s.id = b.slot_id WHERE 1=1 ${dateFilter}
    `);

    const revenueStats = await pool.query(`
      SELECT COALESCE(SUM(p.amount),0) as total_revenue, COUNT(*) as verified_count
      FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN slots s ON s.id = b.slot_id
      WHERE p.status = 'verified' ${dateFilter}
    `);

    const topSchools = await pool.query(`
      SELECT sch.name, sch.school_code, COUNT(b.id) as booking_count, COALESCE(SUM(p.amount) FILTER (WHERE p.status='verified'),0) as total_paid
      FROM bookings b
      JOIN schools sch ON sch.id = b.school_id
      JOIN slots s ON s.id = b.slot_id
      LEFT JOIN payments p ON p.booking_id = b.id
      WHERE 1=1 ${dateFilter}
      GROUP BY sch.id ORDER BY booking_count DESC LIMIT 10
    `);

    const monthlyRevenue = await pool.query(`
      SELECT TO_CHAR(s.date, 'YYYY-MM') as month, COALESCE(SUM(p.amount),0) as revenue, COUNT(DISTINCT b.id) as bookings
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      LEFT JOIN payments p ON p.booking_id = b.id AND p.status = 'verified'
      WHERE s.date >= CURRENT_DATE - INTERVAL '6 months'
      GROUP BY month ORDER BY month
    `);

    res.json({
      success: true,
      data: {
        bookings: bookingStats.rows[0],
        revenue: revenueStats.rows[0],
        topSchools: topSchools.rows,
        monthlyRevenue: monthlyRevenue.rows,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to generate report' });
  }
});

module.exports = router;