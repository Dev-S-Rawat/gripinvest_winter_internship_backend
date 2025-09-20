const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: '*' })); // Allow all origins for development
app.use(express.json()); // Parse JSON request bodies
app.use(require('./middleware/logger')); // Transaction logger middleware

// Basic route
app.get('/', (req, res) => {
  res.send('Backend API is running...');
});

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/investments', require('./routes/investments'));
app.use('/api/logs', require('./routes/logs'));

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
