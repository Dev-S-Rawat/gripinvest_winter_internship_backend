const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/db');
const User = require('../models/user');
const auth = require('../middleware/auth'); // Import auth middleware

// @route   POST api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', async (req, res) => {
  console.log('[Auth Route] Received signup request body:', req.body);
  const { first_name, last_name, email, password } = req.body;

  try {
    let existingUser = await User.findByEmail(email);

    if (existingUser) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newUser = await User.create({ first_name, last_name, email, password_hash });

    const payload = {
      user: {
        id: newUser.id,
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error('[Auth Route] Error during signup:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const userWithPassword = await User.findByEmailWithPassword(email);

    if (!userWithPassword) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, userWithPassword.password_hash);

    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const payload = {
      user: {
        id: userWithPassword.id,
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error('[Auth Route] Error during login:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const userProfile = await User.findById(req.user.id);
    if (!userProfile) {
      return res.status(404).json({ msg: 'User not found' });
    }
    // Exclude sensitive information like password_hash
    const { password_hash, reset_password_token, reset_password_expires, ...profile } = userProfile;
    res.json(profile);
  } catch (err) {
    console.error('[Auth Route] Error fetching user profile:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/auth/me
// @desc    Update user profile
// @access  Private
router.put('/me', auth, async (req, res) => {
  const { first_name, last_name, phone, address, date_of_birth, occupation, risk_appetite } = req.body;
  const userId = req.user.id;

  try {
    const [result] = await pool.query(
      'UPDATE users SET first_name = ?, last_name = ?, phone = ?, address = ?, date_of_birth = ?, occupation = ?, risk_appetite = ? WHERE id = ?',
      [first_name, last_name, phone, address, date_of_birth, occupation, risk_appetite, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ msg: 'User not found or no changes made' });
    }

    res.json({ msg: 'Profile updated successfully' });
  } catch (err) {
    console.error('[Auth Route] Error updating user profile:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/forgot-password
// @desc    Request password reset (generates a token and logs it, in a real app, it sends an email)
// @access  Public
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = Date.now() + 3600000; // 1 hour expiration

    await pool.query('UPDATE users SET reset_password_token = ?, reset_password_expires = ? WHERE id = ?', [resetToken, new Date(resetTokenExpiry), user.id]);

    console.log(`[Auth Route] Password Reset Token for ${email}: ${resetToken}`);
    // In a real application, an email service would send this token to the user's email.

    res.json({ msg: 'Password reset token generated and logged (check console/email in production)' });
  } catch (err) {
    console.error('[Auth Route] Error during forgot password request:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/reset-password/:token
// @desc    Reset user password using a valid token
// @access  Public
router.post('/reset-password/:token', async (req, res) => {
  const { token } = req.params;
  const { newPassword } = req.body;

  try {
    const [users] = await pool.query('SELECT id FROM users WHERE reset_password_token = ? AND reset_password_expires > ?', [token, new Date()]);

    if (users.length === 0) {
      return res.status(400).json({ msg: 'Invalid or expired reset token' });
    }

    const userId = users[0].id;

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(newPassword, salt);

    await User.updatePassword(userId, password_hash);
    await pool.query('UPDATE users SET reset_password_token = NULL, reset_password_expires = NULL WHERE id = ?', [userId]);

    res.json({ msg: 'Password has been successfully reset' });
  } catch (err) {
    console.error('[Auth Route] Error during password reset:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/password-strength
// @desc    Suggest password strength improvements (AI simulation)
// @access  Public
router.post('/password-strength', (req, res) => {
  const { password } = req.body;
  const suggestions = [];

  if (password.length < 8) {
    suggestions.push('Password should be at least 8 characters long.');
  }
  if (!/[A-Z]/.test(password)) {
    suggestions.push('Password should contain at least one uppercase letter.');
  }
  if (!/[a-z]/.test(password)) {
    suggestions.push('Password should contain at least one lowercase letter.');
  }
  if (!/[0-9]/.test(password)) {
    suggestions.push('Password should contain at least one number.');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    suggestions.push('Password should contain at least one special character.');
  }

  if (suggestions.length === 0) {
    res.json({ strength: 'Strong', suggestions: [] });
  } else {
    res.json({ strength: 'Weak', suggestions });
  }
});

module.exports = router;
