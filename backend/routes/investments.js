const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../config/db');
const Investment = require('../models/investment');
const Product = require('../models/product');
const User = require('../models/user');

// Middleware for logging investment route access
router.use((req, res, next) => {
  console.log(`[Investments Router] ${req.method} ${req.originalUrl} by user ID: ${req.user ? req.user.id : 'N/A'}`);
  next();
});

// @route   POST api/investments
// @desc    Allows a user to invest in a specific product
// @access  Private
router.post('/', auth, async (req, res) => {
  const { product_id, amount } = req.body;
  const user_id = req.user.id; // Extracted from auth middleware

  try {
    // Validate user and balance
    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    if (user.balance < amount) {
      return res.status(400).json({ msg: 'Insufficient balance for this investment' });
    }

    // Validate investment product and amount
    const product = await Product.findById(product_id);
    if (!product) {
      return res.status(404).json({ msg: 'Investment product not found' });
    }
    if (amount < product.min_investment) {
      return res.status(400).json({ msg: `Investment amount must be at least ${product.min_investment}` });
    }
    if (product.max_investment && amount > product.max_investment) {
      return res.status(400).json({ msg: `Investment amount cannot exceed ${product.max_investment}` });
    }

    // Calculate expected return and maturity date
    const expected_return = amount * (product.annual_yield / 100) * (product.tenure_months / 12);
    const maturity_date = new Date();
    maturity_date.setMonth(maturity_date.getMonth() + product.tenure_months);

    // Create the investment record
    const newInvestment = await Investment.create({
      user_id, product_id, amount, expected_return, maturity_date
    });

    // Deduct investment amount from user balance
    await pool.query('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, user_id]);

    res.status(201).json(newInvestment);
  } catch (err) {
    console.error('[Investments Route] Error making investment:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/investments
// @desc    Fetch all investments for the authenticated user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const investments = await Investment.findByUserId(req.user.id);
    res.json(investments);
  } catch (err) {
    console.error('[Investments Route] Error fetching user investments:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/investments/portfolio
// @desc    Fetch a detailed portfolio for the authenticated user
// @access  Private
router.get('/portfolio', auth, async (req, res) => {
  const user_id = req.user.id;

  try {
    console.log(`[Investments Route] Fetching portfolio for user: ${user_id}`);
    const investments = await Investment.getPortfolioByUserId(user_id);
    res.json(investments);
  } catch (err) {
    console.error('[Investments Route] Error fetching user portfolio:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/investments/portfolio/insights
// @desc    Generate and fetch portfolio insights for the authenticated user (AI simulation)
// @access  Private
router.get('/portfolio/insights', auth, async (req, res) => {
  const user_id = req.user.id;
  try {
    console.log(`[Investments Route] Fetching portfolio insights for user: ${user_id}`);
    const insights = await Investment.getPortfolioInsights(user_id);
    res.json({ insights });
  } catch (err) {
    console.error('[Investments Route] Error fetching portfolio insights:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/investments/portfolio/summary
// @desc    Get portfolio summary statistics for the authenticated user
// @access  Private
router.get('/portfolio/summary', auth, async (req, res) => {
  const user_id = req.user.id;
  try {
    console.log(`[Investments Route] Fetching portfolio summary for user: ${user_id}`);
    const summary = await Investment.getPortfolioSummary(user_id);
    res.json(summary);
  } catch (err) {
    console.error('[Investments Route] Error fetching portfolio summary:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/investments/portfolio/distribution
// @desc    Get portfolio distribution by investment type for charting for the authenticated user
// @access  Private
router.get('/portfolio/distribution', auth, async (req, res) => {
  const user_id = req.user.id;
  try {
    console.log(`[Investments Route] Fetching portfolio distribution for user: ${user_id}`);
    const distribution = await Investment.getPortfolioDistribution(user_id);
    res.json(distribution);
  } catch (err) {
    console.error('[Investments Route] Error fetching portfolio distribution:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/investments/portfolio/performance
// @desc    Get portfolio historical performance data for charting for the authenticated user
// @access  Private
router.get('/portfolio/performance', auth, async (req, res) => {
  const user_id = req.user.id;
  try {
    console.log(`[Investments Route] Fetching portfolio performance for user: ${user_id}`);
    const performanceData = await Investment.getPortfolioPerformance(user_id);
    res.json(performanceData);
  } catch (err) {
    console.error('[Investments Route] Error fetching portfolio performance:', err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;