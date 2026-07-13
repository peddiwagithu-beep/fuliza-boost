require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ══════════════════════════════════════════
// MIDDLEWARE
// ══════════════════════════════════════════
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// ══════════════════════════════════════════
// STATIC FILES
// ══════════════════════════════════════════
app.use(express.static('public'));

// ══════════════════════════════════════════
// ROUTES
// ══════════════════════════════════════════

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// Payment endpoints
app.post('/payment/stk-push', require('./api/payment').stkPush);
app.post('/payment/callback', require('./api/payment').handleCallback);
app.get('/payment/status/:refNo', require('./api/payment').getPaymentStatus);

// Auth endpoints
app.post('/auth/register', require('./api/auth').register);
app.post('/auth/login', require('./api/auth').login);
app.post('/auth/logout', require('./api/auth').logout);
app.post('/auth/verify-token', require('./api/auth').verifyToken);

// Transaction endpoints
app.get('/transactions/history', require('./api/transactions').getHistory);
app.get('/transactions/:refNo', require('./api/transactions').getTransaction);

// Serve index.html for all other routes (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ══════════════════════════════════════════
// ERROR HANDLING
// ══════════════════════════════════════════
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ══════════════════════════════════════════
// START SERVER
// ══════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`\n🚀 FulizaBoost Server Running`);
  console.log(`📍 Port: ${PORT}`);
  console.log(`🌍 URL: http://localhost:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV}`);
  console.log(`\n✅ Ready to process Fuliza boosts!\n`);
});

module.exports = app;
