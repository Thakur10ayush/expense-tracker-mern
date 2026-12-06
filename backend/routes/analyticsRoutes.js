const express = require('express');
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { protect, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/summary', async (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const uid = new mongoose.Types.ObjectId(req.user.id);

    const totals = await Transaction.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lt: end } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]);
    let totalIncome = 0, totalExpense = 0;
    totals.forEach((t) => {
      if (t._id === 'income') totalIncome = t.total;
      if (t._id === 'expense') totalExpense = t.total;
    });

    const categoryBreakdown = await Transaction.aggregate([
      { $match: { userId: uid, type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', value: { $sum: '$amount' } } },
      { $project: { _id: 0, category: '$_id', value: 1 } },
      { $sort: { value: -1 } },
    ]);

    const sixMonthsAgo = new Date(start);
    sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);
    const monthlyTrend = await Transaction.aggregate([
      { $match: { userId: uid, date: { $gte: sixMonthsAgo, $lt: end } } },
      { $group: { _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' }, total: { $sum: '$amount' } } },
      { $sort: { '_id.month': 1 } },
    ]);

    res.json({ month, totalIncome, totalExpense, netSavings: totalIncome - totalExpense, categoryBreakdown, monthlyTrend });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/admin', isAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalTransactions = await Transaction.countDocuments();
    const topCategories = await Transaction.aggregate([
      { $match: { type: 'expense' } },
      { $group: { _id: '$category', totalSpent: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { totalSpent: -1 } },
      { $limit: 5 },
    ]);
    res.json({ totalUsers, totalTransactions, topCategories });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;