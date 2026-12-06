import { useEffect, useState } from 'react';
import API from '../services/api';

const EXPENSE_CATEGORIES = ['Food', 'Travel', 'Bills', 'Rent', 'Shopping', 'Healthcare', 'Other'];

export default function Budgets({ month }) {
  const [budgets, setBudgets] = useState([]);
  const [category, setCategory] = useState('Food');
  const [monthlyLimit, setMonthlyLimit] = useState('');

  const loadBudgets = async () => {
    const { data } = await API.get(`/budgets?month=${month}`);
    setBudgets(data);
  };

  useEffect(() => {
    loadBudgets();
  }, [month]);

  const handleSave = async (e) => {
    e.preventDefault();
    await API.post('/budgets', { category, monthlyLimit: Number(monthlyLimit), month });
    setMonthlyLimit('');
    loadBudgets();
  };

  const handleDelete = async (id) => {
    await API.delete(`/budgets/${id}`);
    loadBudgets();
  };

  return (
    <div className="container">
      <h2>Monthly Budgets & Threshold Alerts ({month})</h2>

      <form onSubmit={handleSave} className="card budget-form">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          type="number"
          min="1"
          placeholder="Monthly Limit (₹)"
          required
          value={monthlyLimit}
          onChange={(e) => setMonthlyLimit(e.target.value)}
        />
        <button type="submit" className="btn-primary">Set / Update Budget</button>
      </form>

      <div className="budget-grid">
        {budgets.map((b) => (
          <div key={b._id} className={`card budget-card ${b.alertStatus}`}>
            <div className="budget-top">
              <h4>{b.category}</h4>
              <button className="btn-sm danger" onClick={() => handleDelete(b._id)}>Remove</button>
            </div>
            <p>Spent: <strong>₹{b.spent}</strong> / ₹{b.monthlyLimit} ({b.percentage}%)</p>
            <div className="progress-track">
              <div
                className={`progress-fill ${b.alertStatus}`}
                style={{ width: `${Math.min(b.percentage, 100)}%` }}
              />
            </div>
            <small className="muted">
              {b.remaining >= 0 ? `₹${b.remaining} remaining` : `Exceeded by ₹${Math.abs(b.remaining)}`}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}