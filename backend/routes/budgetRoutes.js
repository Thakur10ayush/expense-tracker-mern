const express = require('express');
const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const budgets = await Budget.find({ userId: req.user.id, month });
    const spending = await Transaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user.id), type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } },
    ]);

    const spentMap = {};
    spending.forEach((s) => { spentMap[s._id] = s.spent; });

    const enriched = budgets.map((b) => {
      const spent = spentMap[b.category] || 0;
      const percentage = Math.round((spent / b.monthlyLimit) * 100);
      const alertStatus = percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'safe';
      return {
        _id: b._id,
        category: b.category,
        month: b.month,
        monthlyLimit: b.monthlyLimit,
        spent,
        remaining: b.monthlyLimit - spent,
        percentage,
        alertStatus,
      };
    });
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { category, monthlyLimit, month } = req.body;
    if (!category || !monthlyLimit || !month) return res.status(400).json({ message: 'Category, monthlyLimit, and month required' });

    const budget = await Budget.findOneAndUpdate(
      { userId: req.user.id, category: category.trim(), month },
      { monthlyLimit: Number(monthlyLimit) },
      { new: true, upsert: true, runValidators: true }
    );
    res.status(201).json(budget);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!budget) return res.status(404).json({ message: 'Budget not found' });
    res.json({ message: 'Budget deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;