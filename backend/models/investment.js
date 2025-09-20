const pool = require('../config/db');

const Investment = {
  /**
   * Creates a new investment record in the database.
   * @param {object} data - Investment data including user_id, product_id, amount, expected_return, maturity_date.
   * @returns {object} The newly created investment object.
   */
  create: async ({ user_id, product_id, amount, expected_return, maturity_date }) => {
    const [result] = await pool.query(
      'INSERT INTO investments (user_id, product_id, amount, expected_return, maturity_date) VALUES (?, ?, ?, ?, ?)',
      [user_id, product_id, amount, expected_return, maturity_date]
    );
    const [newInvestment] = await pool.query('SELECT * FROM investments WHERE id = ?', [result.insertId]);
    return newInvestment[0];
  },

  /**
   * Finds all investments for a given user, joining with product information.
   * @param {string} user_id - The ID of the user.
   * @returns {Array<object>} A list of investment objects.
   */
  findByUserId: async (user_id) => {
    const [rows] = await pool.query(
      `SELECT
         i.*,
         p.name as product_name,
         p.investment_type,
         p.annual_yield,
         p.risk_level
       FROM investments i
       JOIN investment_products p ON i.product_id = p.id
       WHERE i.user_id = ?`,
      [user_id]
    );
    return rows;
  },

  /**
   * Retrieves a detailed portfolio for a specific user.
   * @param {string} user_id - The ID of the user.
   * @returns {Array<object>} A list of portfolio items with investment and product details.
   */
  getPortfolioByUserId: async (user_id) => {
    const [rows] = await pool.query(
      `SELECT
         i.id,
         p.name as product_name,
         i.amount,
         i.expected_return,
         i.invested_at,
         i.status,
         p.investment_type,
         p.annual_yield
       FROM investments i
       JOIN investment_products p ON i.product_id = p.id
       WHERE i.user_id = ?`,
      [user_id]
    );
    return rows;
  },

  /**
   * Provides a summary of the user's investment portfolio.
   * Includes total invested, total expected return, active investments, and placeholder change metrics.
   * @param {string} user_id - The ID of the user.
   * @returns {object} An object containing portfolio summary statistics.
   */
  getPortfolioSummary: async (user_id) => {
    const [summaryRows] = await pool.query(
      `SELECT
         COALESCE(SUM(i.amount), 0) as total_invested,
         COALESCE(SUM(i.expected_return), 0) as total_expected_return,
         COUNT(i.id) as active_investments
       FROM investments i
       WHERE i.user_id = ? AND i.status = 'active'`,
      [user_id]
    );

    const summary = summaryRows[0];

    // Placeholder for actual change calculation, for now, fixed dummy values
    const totalValue = (parseFloat(summary.total_invested) + parseFloat(summary.total_expected_return)).toFixed(2);
    const change = '+0.00%'; // Placeholder
    const changeType = 'neutral'; // Placeholder
    const newThisWeek = 0; // Placeholder

    return {
      totalValue: totalValue,
      change: change,
      changeType: changeType,
      activeInvestments: summary.active_investments,
      newThisWeek: newThisWeek,
    };
  },

  /**
   * Calculates the distribution of investments across different product types for a user.
   * @param {string} user_id - The ID of the user.
   * @returns {Array<object>} A list of objects showing investment types and their total amounts.
   */
  getPortfolioDistribution: async (user_id) => {
    const [distributionRows] = await pool.query(
      `SELECT
         p.investment_type,
         SUM(i.amount) as total_amount
       FROM investments i
       JOIN investment_products p ON i.product_id = p.id
       WHERE i.user_id = ?
       GROUP BY p.investment_type`,
      [user_id]
    );
    return distributionRows;
  },

  /**
   * Retrieves performance data for a user's portfolio over time.
   * Aggregates invested amounts by month.
   * @param {string} user_id - The ID of the user.
   * @returns {Array<object>} A list of objects with month and cumulative invested value.
   */
  getPortfolioPerformance: async (user_id) => {
    const [performanceRows] = await pool.query(
      `SELECT
         DATE_FORMAT(invested_at, '%Y-%m') as month,
         SUM(amount) as invested_amount
       FROM investments
       WHERE user_id = ?
       GROUP BY month
       ORDER BY month ASC`,
      [user_id]
    );

    let cumulativeValue = 0;
    const performanceData = performanceRows.map(row => {
      cumulativeValue += parseFloat(row.invested_amount);
      return { month: row.month, value: cumulativeValue };
    });

    return performanceData;
  },

  /**
   * Generates insights based on a user's total investments, expected returns, and risk appetite.
   * @param {string} user_id - The ID of the user.
   * @returns {object} An object containing investment insights.
   */
  getPortfolioInsights: async (user_id) => {
    const [insightsRows] = await pool.query(
      `SELECT
         COALESCE(SUM(i.amount), 0) as total_investment,
         COALESCE(SUM(i.expected_return), 0) as total_expected_return,
         u.risk_appetite
       FROM users u
       LEFT JOIN investments i ON u.id = i.user_id
       WHERE u.id = ?
       GROUP BY u.id, u.risk_appetite`,
      [user_id]
    );

    const insights = insightsRows[0];

    if (!insights) {
      return {
        totalInvestment: '0.00',
        totalExpectedReturn: '0.00',
        riskSummary: "User not found or no investments.",
        typeSummary: "No investments to analyze.",
      };
    }

    let riskSummary = `Your portfolio is aligned with your ${insights.risk_appetite} risk appetite.`;
    let typeSummary = 'No investments to analyze.';

    if (insights.total_investment > 0) {
        const [topType] = await pool.query(
            `SELECT p.investment_type, SUM(i.amount) as total_amount
             FROM investments i
             JOIN investment_products p ON i.product_id = p.id
             WHERE i.user_id = ?
             GROUP BY p.investment_type
             ORDER BY total_amount DESC
             LIMIT 1`,
            [user_id]
        );
        if (topType.length > 0) {
            riskSummary += ` Your largest investment type is ${topType[0].investment_type}.`;
            typeSummary = `Your portfolio is primarily composed of ${topType[0].investment_type}.`;
        }
    }

    return {
      totalInvestment: parseFloat(insights.total_investment).toFixed(2),
      totalExpectedReturn: parseFloat(insights.total_expected_return).toFixed(2),
      riskSummary: riskSummary,
      typeSummary: typeSummary,
    };
  },
};

module.exports = Investment;



