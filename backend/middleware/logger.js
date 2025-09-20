const pool = require('../config/db');

/**
 * Middleware to log all API transactions to the database.
 * Captures request method, URL, status code, and user information if available.
 */
const transactionLogger = async (req, res, next) => {
  const { method, originalUrl } = req;
  let userIdToLog = null;
  let emailToLog = null;

  // Attempt to get user information if authenticated
  if (req.user && req.user.id) {
    try {
      const [users] = await pool.query('SELECT id, email FROM users WHERE id = ?', [req.user.id]);
      if (users.length > 0) {
        userIdToLog = users[0].id;
        emailToLog = users[0].email;
      }
    } catch (dbErr) {
      console.error('[Logger] DB error fetching user details:', dbErr.message);
      // Continue logging without user details if there's a DB error
    }
  }

  // Attach a finish listener to the response to log after the request is complete
  res.on('finish', async () => {
    const { statusCode } = res;
    const errorMessage = req.error ? req.error.message : null; // Capture error from request object

    try {
      await pool.query(
        'INSERT INTO transaction_logs (user_id, email, endpoint, http_method, status_code, error_message) VALUES (?, ?, ?, ?, ?, ?)',
        [userIdToLog, emailToLog, originalUrl, method, statusCode, errorMessage]
      );
    } catch (logDbErr) {
      console.error('[Logger] DB error inserting transaction log:', logDbErr.message);
    }
  });

  next(); // Pass control to the next middleware
};

module.exports = transactionLogger;



