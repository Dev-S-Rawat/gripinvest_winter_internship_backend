const pool = require('../config/db');

const User = {
  /**
   * Finds a user by their email address.
   * @param {string} email - The email address of the user.
   * @returns {object|undefined} The user object if found, otherwise undefined.
   */
  findByEmail: async (email) => {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0];
  },

  /**
   * Finds a user by their ID.
   * @param {string} id - The ID of the user.
   * @returns {object|undefined} The user object if found, otherwise undefined.
   */
  findById: async (id) => {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0];
  },

  /**
   * Finds a user by their email address and returns their ID and password hash.
   * This is typically used for authentication purposes.
   * @param {string} email - The email address of the user.
   * @returns {object|undefined} An object with user ID and password hash if found, otherwise undefined.
   */
  findByEmailWithPassword: async (email) => {
    const [rows] = await pool.query('SELECT id, password_hash FROM users WHERE email = ?', [email]);
    return rows[0];
  },

  /**
   * Creates a new user record in the database.
   * A default balance of 10,000.00 is assigned to new users.
   * @param {object} userData - User data including first_name, last_name, email, password_hash, risk_appetite.
   * @returns {object} The newly created user object (excluding password hash).
   */
  create: async ({ first_name, last_name, email, password_hash, risk_appetite = 'moderate' }) => {
    const [result] = await pool.query(
      'INSERT INTO users (first_name, last_name, email, password_hash, risk_appetite, balance) VALUES (?, ?, ?, ?, ?, ?)',
      [first_name, last_name, email, password_hash, risk_appetite, 10000.00] // Default balance of 10,000
    );
    // Fetch the newly created user to get their full details, including the generated ID.
    const [rows] = await pool.query('SELECT id, first_name, last_name, email, risk_appetite, balance FROM users WHERE email = ?', [email]);
    return rows[0];
  },

  /**
   * Updates a user's password.
   * @param {string} id - The ID of the user.
   * @param {string} password_hash - The new hashed password.
   * @returns {void}
   */
  updatePassword: async (id, password_hash) => {
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash, id]);
  },

  /**
   * Updates a user's risk appetite.
   * @param {string} id - The ID of the user.
   * @param {string} risk_appetite - The new risk appetite value.
   * @returns {void}
   */
  updateRiskAppetite: async (id, risk_appetite) => {
    await pool.query('UPDATE users SET risk_appetite = ? WHERE id = ?', [risk_appetite, id]);
  }
};

module.exports = User;
