const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');

// Mock user storage (replace with DB in production)
const users = new Map();
const tokens = new Set();

// ══════════════════════════════════════════
// REGISTER
// ══════════════════════════════════════════
exports.register = [
  // Validation middleware
  body('firstName').notEmpty().withMessage('First name is required').trim(),
  body('lastName').notEmpty().withMessage('Last name is required').trim(),
  body('phone')
    .notEmpty().withMessage('Phone is required')
    .matches(/^(07|01|254)\d{8,9}$/).withMessage('Invalid phone number'),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      let { firstName, lastName, phone, password } = req.body;

      // Normalize phone
      phone = normalizePhone(phone);

      // Check if user exists
      if (users.has(phone)) {
        return res.status(409).json({ error: 'Phone number already registered' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = {
        id: `user_${Date.now()}`,
        firstName,
        lastName,
        phone,
        password: hashedPassword,
        role: 'user',
        createdAt: new Date().toISOString()
      };

      users.set(phone, user);

      console.log(`✅ User registered: ${phone}`);

      // Generate token
      const token = jwt.sign(
        { id: user.id, phone: user.phone },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      tokens.add(token);

      res.status(201).json({
        success: true,
        message: 'Account created successfully',
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone
        },
        token
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Registration failed' });
    }
  }
];

// ══════════════════════════════════════════
// LOGIN
// ══════════════════════════════════════════
exports.login = [
  body('phone')
    .notEmpty().withMessage('Phone is required')
    .matches(/^(07|01|254)\d{8,9}$/).withMessage('Invalid phone number'),
  body('password').notEmpty().withMessage('Password is required'),
  
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      let { phone, password } = req.body;
      phone = normalizePhone(phone);

      // Find user
      const user = users.get(phone);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Verify password
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      console.log(`✅ User logged in: ${phone}`);

      // Generate token
      const token = jwt.sign(
        { id: user.id, phone: user.phone },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      tokens.add(token);

      res.json({
        success: true,
        message: 'Login successful',
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone
        },
        token
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  }
];

// ══════════════════════════════════════════
// LOGOUT
// ══════════════════════════════════════════
exports.logout = (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      tokens.delete(token);
      console.log('✅ User logged out');
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Logout failed' });
  }
};

// ══════════════════════════════════════════
// VERIFY TOKEN
// ══════════════════════════════════════════
exports.verifyToken = (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = users.get(decoded.phone);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone
      }
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ══════════════════════════════════════════
// HELPER FUNCTIONS
// ══════════════════════════════════════════
function normalizePhone(phone) {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('254')) return cleaned;
  if (cleaned.startsWith('0')) return '254' + cleaned.slice(1);
  return '254' + cleaned;
}
