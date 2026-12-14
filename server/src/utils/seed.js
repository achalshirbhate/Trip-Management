/**
 * Seed script: creates demo user and admin accounts if they don't exist.
 * Run with: node src/utils/seed.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const demoAccounts = [
      {
        fullName: 'Demo User',
        email: 'user@demo.com',
        phone: '1234567890',
        password: 'password123',
        role: 'user',
      },
      {
        fullName: 'Admin User',
        email: 'admin@demo.com',
        phone: '0987654321',
        password: 'admin123',
        role: 'admin',
      },
    ];

    for (const account of demoAccounts) {
      const existing = await User.findOne({ email: account.email });
      if (existing) {
        console.log(`  ✓ ${account.email} already exists (skipped)`);
        continue;
      }
      await User.create(account);
      console.log(`  ✓ Created ${account.role}: ${account.email}`);
    }

    console.log('Seed complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();
