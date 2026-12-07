import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import User from '../src/models/User.js';

const seedAdmin = async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env.');
  }

  if (ADMIN_PASSWORD.length < 8 || ADMIN_PASSWORD.length > 128) {
    throw new Error('ADMIN_PASSWORD must be between 8 and 128 characters.');
  }

  await connectDB();

  const email = ADMIN_EMAIL.trim().toLowerCase();
  let admin = await User.findOne({ email }).select('+password');

  if (!admin) {
    admin = new User({ name: 'Administrator', email, password: ADMIN_PASSWORD, role: 'admin' });
  } else {
    admin.password = ADMIN_PASSWORD;
    admin.role = 'admin';
  }

  await admin.save();
  console.log(`Admin account is ready for ${email}.`);
};

seedAdmin()
  .catch((error) => {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
