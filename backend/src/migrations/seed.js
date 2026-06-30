const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Super Admin
    const superAdminId = uuidv4();
    const hash = await bcrypt.hash('Admin@1234', 12);
    await client.query(`
      INSERT INTO users (id, name, email, password_hash, phone, role)
      VALUES ($1, 'Super Admin', 'admin@annagemschool.com', $2, '+91-9876543210', 'super_admin')
      ON CONFLICT (email) DO NOTHING
    `, [superAdminId, hash]);

    // Staff Admin
    const staffId = uuidv4();
    const staffHash = await bcrypt.hash('Staff@1234', 12);
    await client.query(`
      INSERT INTO users (id, name, email, password_hash, phone, role)
      VALUES ($1, 'Office Staff', 'staff@annagemschool.com', $2, '+91-9876543211', 'admin')
      ON CONFLICT (email) DO NOTHING
    `, [staffId, staffHash]);

    // Default settings
    const defaultSettings = [
      ['school_name', 'Anna Gem School', 'Name of the school'],
      ['school_address', '123 Main Street, Chennai, Tamil Nadu 600001', 'School address'],
      ['school_phone', '+91-9876543210', 'School contact number'],
      ['school_email', 'info@annagemschool.com', 'School email'],
      ['upi_id', 'annagemschool@ybl', 'UPI ID for payments'],
      ['bank_account', '1234567890', 'Bank account number'],
      ['ifsc_code', 'SBIN0001234', 'Bank IFSC code'],
      ['bank_name', 'State Bank of India', 'Bank name'],
      ['account_holder', 'Anna Gem School', 'Account holder name'],
      ['booking_lead_days', '2', 'Minimum days before booking'],
      ['max_advance_days', '60', 'Maximum advance booking days'],
    ];

    for (const [key, value, description] of defaultSettings) {
      await client.query(`
        INSERT INTO settings (key, value, description)
        VALUES ($1, $2, $3)
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
      `, [key, value, description]);
    }

    // Sample slots for next 7 days
    const today = new Date();
    for (let d = 1; d <= 7; d++) {
      const date = new Date(today);
      date.setDate(today.getDate() + d);
      const dateStr = date.toISOString().split('T')[0];

      const timeSlots = [
        ['06:00', '08:00', 500],
        ['08:00', '10:00', 500],
        ['14:00', '16:00', 600],
        ['16:00', '18:00', 600],
        ['18:00', '20:00', 700],
      ];

      for (const [start, end, price] of timeSlots) {
        await client.query(`
          INSERT INTO slots (date, start_time, end_time, base_price, created_by)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (date, start_time, end_time) DO NOTHING
        `, [dateStr, start, end, price, superAdminId]);
      }
    }

    await client.query('COMMIT');
    console.log('✅ Seed completed');
    console.log('\n📋 Default Login Credentials:');
    console.log('Super Admin: admin@annagemschool.com / Admin@1234');
    console.log('Staff:       staff@annagemschool.com / Staff@1234');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

seed().then(() => process.exit(0)).catch(() => process.exit(1));