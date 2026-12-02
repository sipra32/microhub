import express from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/database.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = express.Router();

function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash: _ignored, ...safe } = user;
  return safe;
}

router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone = '',
      company_name = '',
      gst_number = '',
      city = '',
      business_type = ''
    } = req.body || {};

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required.' });
    }

    if (!['store_owner', 'business'].includes(role)) {
      return res.status(400).json({
        error: 'Role must be either "store_owner" or "business".'
      });
    }

    const trimmedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(trimmedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    // Logistics businesses are active immediately; store owners await admin verification
    const isVerified = role === 'business' ? 1 : 0;

    const result = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, phone, company_name, gst_number, city, business_type, is_verified)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(name).trim(),
        trimmedEmail,
        passwordHash,
        role,
        String(phone).trim(),
        String(company_name).trim(),
        String(gst_number).trim(),
        String(city).trim(),
        String(business_type).trim(),
        isVerified
      );

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    const token = signToken(user);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Failed to register user.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = getDb();
    const trimmedEmail = String(email).trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(trimmedEmail);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(String(password), user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Logged in successfully.',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to log in.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

router.put('/profile', requireAuth, (req, res) => {
  try {
    const {
      name,
      phone,
      company_name,
      gst_number,
      city,
      business_type
    } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }

    const db = getDb();
    db.prepare(
      `UPDATE users
       SET name = ?, phone = ?, company_name = ?, gst_number = ?, city = ?, business_type = ?
       WHERE id = ?`
    ).run(
      String(name).trim(),
      String(phone ?? req.user.phone ?? '').trim(),
      String(company_name ?? req.user.company_name ?? '').trim(),
      String(gst_number ?? req.user.gst_number ?? '').trim(),
      String(city ?? req.user.city ?? '').trim(),
      String(business_type ?? req.user.business_type ?? '').trim(),
      req.user.id
    );

    const updated = db
      .prepare(
        `SELECT id, name, email, role, phone, company_name, gst_number, city, business_type, is_verified, verification_notes, created_at
         FROM users WHERE id = ?`
      )
      .get(req.user.id);

    return res.json({ message: 'Profile updated successfully.', user: updated });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
});

export default router;
