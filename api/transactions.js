const jwt = require('jsonwebtoken');

// Mock transaction storage
const transactions = new Map();

// ══════════════════════════════════════════
// MIDDLEWARE: VERIFY TOKEN
// ══════════════════════════════════════════
function verifyAuthToken(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ══════════════════════════════════════════
// GET TRANSACTION HISTORY
// ══════════════════════════════════════════
exports.getHistory = verifyAuthToken, (req, res) => {
  try {
    const userPhone = req.user.phone;
    const userTransactions = Array.from(transactions.values())
      .filter(tx => tx.phone === userPhone)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const summary = {
      totalBoosts: userTransactions.reduce((sum, tx) => sum + tx.boostAmount, 0),
      totalFees: userTransactions.reduce((sum, tx) => sum + tx.fee, 0),
      completedCount: userTransactions.filter(tx => tx.status === 'completed').length,
      failedCount: userTransactions.filter(tx => tx.status === 'failed').length
    };

    res.json({
      success: true,
      summary,
      transactions: userTransactions
    });
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ error: error.message });
  }
};

// ══════════════════════════════════════════
// GET SINGLE TRANSACTION
// ══════════════════════════════════════════
exports.getTransaction = verifyAuthToken, (req, res) => {
  try {
    const { refNo } = req.params;
    const transaction = transactions.get(refNo);

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Verify ownership
    if (transaction.phone !== req.user.phone) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({
      success: true,
      transaction
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ══════════════════════════════════════════
// ADD TRANSACTION (INTERNAL)
// ══════════════════════════════════════════
exports.addTransaction = (refNo, data) => {
  transactions.set(refNo, {
    id: refNo,
    referenceNumber: refNo,
    ...data,
    createdAt: new Date().toISOString()
  });
};
