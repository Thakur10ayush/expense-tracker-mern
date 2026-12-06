import { useEffect, useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts';
import API from '../services/api';

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function Dashboard({ month, setMonth }) {
  const [summary, setSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [recurring, setRecurring] = useState([]);

  useEffect(() => {
    Promise.all([
      API.get(`/analytics/summary?month=${month}`),
      API.get(`/budgets?month=${month}`),
      API.get('/transactions?recurring=true'),
    ]).then(([sumRes, budRes, recRes]) => {
      setSummary(sumRes.data);
      setBudgets(budRes.data);
      setRecurring(recRes.data);
    });
  }, [month]);

  if (!summary) return <div className="container">Loading dashboard analytics...</div>;

  const trendMap = {};
  summary.monthlyTrend.forEach((item) => {
    const m = item._id.month;
    if (!trendMap[m]) trendMap[m] = { month: m, income: 0, expense: 0 };
    trendMap[m][item._id.type] = item.total;
  });
  const trendData = Object.values(trendMap);

  const alerts = budgets.filter((b) => b.alertStatus !== 'safe');

  return (
    <div className="container">
      <div className="page-header">
        <h2>Financial Overview</h2>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="month-picker" />
      </div>

      {alerts.length > 0 && (
        <div className="alerts-box">
          <h4>Smart Budget Threshold Alerts</h4>
          {alerts.map((a) => (
            <div key={a._id} className={`alert-item ${a.alertStatus}`}>
              <strong>{a.category}:</strong> ₹{a.spent} spent of ₹{a.monthlyLimit} ({a.percentage}%) —{' '}
              {a.alertStatus === 'exceeded' ? 'Budget Exceeded!' : 'Approaching Limit (80%+)'}
            </div>
          ))}
        </div>
      )}

      <div className="kpi-grid">
        <div className="card kpi income">
          <span>Total Income</span>
          <h3>₹{summary.totalIncome.toLocaleString()}</h3>
        </div>
        <div className="card kpi expense">
          <span>Total Expenses</span>
          <h3>₹{summary.totalExpense.toLocaleString()}</h3>
        </div>
        <div className="card kpi savings">
          <span>Net Savings</span>
          <h3>₹{summary.netSavings.toLocaleString()}</h3>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h4>Expenses by Category ({month})</h4>
          {summary.categoryBreakdown.length === 0 ? (
            <p className="muted">No expenses logged for this month yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={summary.categoryBreakdown} dataKey="value" nameKey="category" outerRadius={90} label>
                  {summary.categoryBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => `₹${val}`} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h4>6-Month Income vs Expense Trend</h4>
          {trendData.length === 0 ? (
            <p className="muted">Add transactions to view multi-month trends.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(val) => `₹${val}`} />
                <Legend />
                <Bar dataKey="income" fill="#10b981" name="Income" />
                <Bar dataKey="expense" fill="#ef4444" name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card">
        <h4>Active Recurring Bills & Subscriptions ({recurring.length})</h4>
        {recurring.length === 0 ? (
          <p className="muted">Mark any transaction as "Recurring" when adding it to track subscriptions here.</p>
        ) : (
          <div className="recurring-list">
            {recurring.map((r) => (
              <div key={r._id} className="recurring-pill">
                <span><strong>{r.title}</strong> ({r.category})</span>
                <span>₹{r.amount} • {r.nextDueDate ? `Next Due: ${new Date(r.nextDueDate).toLocaleDateString()}` : 'Monthly'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}