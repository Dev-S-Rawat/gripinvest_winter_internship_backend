const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../config/db');

// @route   GET api/logs
// @desc    Fetch transaction logs (Admin-like functionality, currently accessible by any authenticated user for their own logs)
// @access  Private
router.get('/', auth, async (req, res) => {
  const { userId, email } = req.query;
  let query = 'SELECT * FROM transaction_logs WHERE 1=1';
  const params = [];

  // If an authenticated user requests logs, restrict to their own logs
  if (req.user && req.user.id) {
    query += ' AND user_id = ?';
    params.push(req.user.id);
  }

  if (userId) {
    // For administrators, this would allow fetching logs by any userId. For regular users, it filters their own logs.
    query += ' AND user_id = ?';
    params.push(userId);
  }
  if (email) {
    // Similarly, for administrators, this would allow fetching logs by any email.
    query += ' AND email = ?';
    params.push(email);
  }

  query += ' ORDER BY created_at DESC';

  try {
    const [logs] = await pool.query(query, params);
    res.json(logs);
  } catch (err) {
    console.error('[Logs Route] Error fetching transaction logs:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/logs/me
// @desc    Fetch transaction logs specifically for the authenticated user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const [logs] = await pool.query('SELECT * FROM transaction_logs WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(logs);
  } catch (err) {
    console.error('[Logs Route] Error fetching current user\'s transaction logs:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/logs/errors/summary
// @desc    Summarize error logs (AI simulation - currently aggregates unique error messages per user)
// @access  Private
router.get('/errors/summary', auth, async (req, res) => {
  try {
    // Fetch only error logs relevant to the authenticated user
    const [errorLogs] = await pool.query(
      'SELECT user_id, email, error_message FROM transaction_logs WHERE user_id = ? AND error_message IS NOT NULL ORDER BY created_at DESC',
      [req.user.id]
    );

    if (errorLogs.length === 0) {
      return res.json({ summary: 'No error logs found for this user.' });
    }

    const errorsByUser = {};
    errorLogs.forEach(log => {
      const userKey = log.user_id || log.email || 'unknown';
      if (!errorsByUser[userKey]) {
        errorsByUser[userKey] = [];
      }
      errorsByUser[userKey].push(log.error_message);
    });

    const summary = {};
    for (const userKey in errorsByUser) {
      const uniqueErrors = [...new Set(errorsByUser[userKey])];
      summary[userKey] = {
        errorCount: uniqueErrors.length,
        errorMessages: uniqueErrors,
        aiSummary: `This user encountered ${uniqueErrors.length} distinct errors, including: ${uniqueErrors.slice(0, 3).join(', ')}${uniqueErrors.length > 3 ? '...' : '.'}`
      };
    }

    res.json(summary);
  } catch (err) {
    console.error('[Logs Route] Error summarizing error logs:', err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;



