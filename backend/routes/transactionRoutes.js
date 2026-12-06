const express = require('express');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

const buildFilter = (userId, q) => {
  const filter = { userId };
  if (q.type && ['income', 'expense'].includes(q.type)) filter.type = q.type;
  if (q.category) filter.category = q.category;
  if (q.recurring === 'true') filter.isRecurring = true;
  if (q.search) filter.title = { $regex: q.search, $options: 'i' };
  if (q.month && /^\d{4}-\d{2}$/.test(q.month)) {
    const start = new Date(`${q.month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    filter.date = { $gte: start, $lt: end };
  }
  return filter;
};

router.get('/', async (req, res) => {
  try {
    const list = await Transaction.find(buildFilter(req.user.id, req.query)).sort({ date: -1, createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/export/csv', async (req, res) => {
  try {
    const list = await Transaction.find(buildFilter(req.user.id, req.query)).sort({ date: -1 });
    const header = 'Date,Title,Type,Category,PaymentMethod,Amount,Recurring,Notes\n';
    const rows = list
      .map((t) => {
        const d = new Date(t.date).toISOString().split('T')[0];
        return [d, JSON.stringify(t.title || ''), t.type, t.category, t.paymentMethod, t.amount, t.isRecurring, JSON.stringify(t.notes || '')].join(',');
      })
      .join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="finance_statement.csv"');
    res.send(header + rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, amount, type, category, paymentMethod, date, isRecurring, nextDueDate, notes } = req.body;
    if (!title || !amount || !type || !category) return res.status(400).json({ message: 'Title, amount, type, and category are required' });

    const tx = await Transaction.create({
      userId: req.user.id,
      title,
      amount: Number(amount),
      type,
      category,
      paymentMethod: paymentMethod || 'UPI',
      date: date || Date.now(),
      isRecurring: Boolean(isRecurring),
      nextDueDate: isRecurring && nextDueDate ? nextDueDate : null,
      notes: notes || '',
    });
    res.status(201).json(tx);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });
    if (tx.userId.toString() !== req.user.id) return res.status(403).json({ message: 'Not authorized' });

    const updated = await Transaction.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });
    if (tx.userId.toString() !== req.user.id) return res.status(403).json({ message: 'Not authorized' });

    await tx.deleteOne();
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;