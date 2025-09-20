const jwt = require('jsonwebtoken');

/**
 * Middleware to authenticate requests using JWT.
 * Attaches the decoded user payload to `req.user` if authentication is successful.
 */
module.exports = (req, res, next) => {
  // Get token from header
  const token = req.header('x-auth-token');

  // Check if no token is provided
  if (!token) {
    return res.status(401).json({ msg: 'Access denied: No token provided' });
  }

  // Verify the token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next(); // Move to the next middleware/route handler
  } catch (err) {
    // Handle token verification errors
    console.error('JWT verification error:', err.message);
    res.status(401).json({ msg: 'Access denied: Invalid token' });
  }
};
