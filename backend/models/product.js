const pool = require('../config/db');

const Product = {
  /**
   * Creates a new investment product.
   * @param {object} productData - Object containing product details.
   * @returns {object} The newly created product.
   */
  create: async ({ name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description }) => {
    const [result] = await pool.query(
      'INSERT INTO investment_products (name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description]
    );
    const [newProduct] = await pool.query('SELECT * FROM investment_products WHERE id = ?', [result.insertId]);
    return newProduct[0];
  },

  /**
   * Updates an existing investment product.
   * @param {string} id - The ID of the product to update.
   * @param {object} productData - Object containing updated product details.
   * @returns {object} MySQL query result indicating affected rows.
   */
  update: async (id, { name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description }) => {
    const [result] = await pool.query(
      'UPDATE investment_products SET name = ?, investment_type = ?, tenure_months = ?, annual_yield = ?, risk_level = ?, min_investment = ?, max_investment = ?, description = ? WHERE id = ?',
      [name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description, id]
    );
    return result;
  },

  /**
   * Deletes an investment product by its ID.
   * @param {string} id - The ID of the product to delete.
   * @returns {object} MySQL query result indicating affected rows.
   */
  delete: async (id) => {
    const [result] = await pool.query('DELETE FROM investment_products WHERE id = ?', [id]);
    return result;
  },

  /**
   * Finds all investment products.
   * @returns {Array<object>} A list of all investment products.
   */
  findAll: async () => {
    const [rows] = await pool.query('SELECT * FROM investment_products');
    return rows;
  },

  /**
   * Finds an investment product by its ID.
   * @param {string} id - The ID of the product.
   * @returns {object|undefined} The product object if found, otherwise undefined.
   */
  findById: async (id) => {
    const [rows] = await pool.query('SELECT * FROM investment_products WHERE id = ?', [id]);
    return rows[0];
  }
};

module.exports = Product;




