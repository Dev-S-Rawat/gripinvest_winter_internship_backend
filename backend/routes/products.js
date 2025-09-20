const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../config/db');
const Product = require('../models/product');
const User = require('../models/user'); // Import User model to fetch risk_appetite

// Middleware for admin authorization (currently commented out/simplified)
const authorizeAdmin = (req, res, next) => {
  // In a real application, you would check req.user.role or similar.
  // For now, assuming any authenticated user can perform admin-like actions on products for demonstration.
  if (req.user && req.user.id) {
    next();
  } else {
    res.status(403).json({ msg: 'Admin access required' });
  }
};

// @route   POST api/products
// @desc    Create a new investment product (Admin-only in a real app, currently any authenticated user)
// @access  Private (Auth & Admin)
router.post('/', auth, authorizeAdmin, async (req, res) => {
  const { name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description } = req.body;

  try {
    const newProduct = await Product.create({
      name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description
    });
    res.status(201).json(newProduct);
  } catch (err) {
    console.error('[Products Route] Error creating product:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/products/:id
// @desc    Update an existing investment product by ID (Admin-only in a real app)
// @access  Private (Auth & Admin)
router.put('/:id', auth, authorizeAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description } = req.body;

  try {
    const updatedProduct = await Product.update(id, {
      name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment, description
    });
    if (updatedProduct.affectedRows === 0) {
      return res.status(404).json({ msg: 'Product not found or no changes made' });
    }
    res.json({ msg: 'Product updated successfully' });
  } catch (err) {
    console.error('[Products Route] Error updating product:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/products/:id
// @desc    Delete an investment product by ID (Admin-only in a real app)
// @access  Private (Auth & Admin)
router.delete('/:id', auth, authorizeAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    const deletedProduct = await Product.delete(id);
    if (deletedProduct.affectedRows === 0) {
      return res.status(404).json({ msg: 'Product not found' });
    }
    res.json({ msg: 'Product deleted successfully' });
  } catch (err) {
    console.error('[Products Route] Error deleting product:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/products
// @desc    Get all investment products
// @access  Public
router.get('/', async (req, res) => {
  try {
    const products = await Product.findAll();
    res.json(products);
  } catch (err) {
    console.error('[Products Route] Error fetching all products:', err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/products/generate-description
// @desc    Auto-generate product descriptions from structured fields (AI simulation)
// @access  Private (Auth & Admin)
router.post('/generate-description', auth, authorizeAdmin, (req, res) => {
  const { name, investment_type, tenure_months, annual_yield, risk_level, min_investment, max_investment } = req.body;

  let description = `This ${name} is a ${investment_type} investment with a tenure of ${tenure_months} months.`;
  description += ` It offers an annual yield of ${annual_yield}% and has a ${risk_level} risk level.`;
  description += ` The minimum investment is $${min_investment}.`;
  if (max_investment) {
    description += ` The maximum investment is $${max_investment}.`;
  }
  description += ` This product is designed for investors looking for a balance of returns and risk tailored to their financial goals.`;

  res.json({ description });
});

// @route   GET api/products/suggestions
// @desc    Suggest products based on best returns and user risk appetite (AI simulation)
// @access  Private (Auth)
router.get('/suggestions', auth, async (req, res) => {
  const userId = req.user.id;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    const userRiskAppetite = user.risk_appetite;

    let query = 'SELECT * FROM investment_products WHERE 1=1';
    const params = [];

    // Simple AI logic: Suggest products matching or slightly above user's risk appetite
    if (userRiskAppetite === 'low') {
      query += ' AND risk_level IN (?, ?)';
      params.push('low', 'moderate');
    } else if (userRiskAppetite === 'moderate') {
      query += ' AND risk_level IN (?, ?)';
      params.push('moderate', 'high');
    } else if (userRiskAppetite === 'high') {
      query += ' AND risk_level IN (?, ?)';
      params.push('moderate', 'high'); // High risk users can still see moderate options
    }

    query += ' ORDER BY annual_yield DESC'; // Order by annual yield for "best returns"

    const [suggestedProducts] = await pool.query(query, params);
    res.json(suggestedProducts);

  } catch (err) {
    console.error('[Products Route] Error fetching product suggestions:', err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
