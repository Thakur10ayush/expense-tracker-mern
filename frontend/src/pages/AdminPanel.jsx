import { useEffect, useState } from 'react';
import API from '../services/api';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    API.get('/analytics/admin').then((res) => setStats(res.data));
  }, []);

  if (!stats) return <div className="container">Loading admin metrics...</div>;

  return (
    <div className="container">
      <h2>System Admin Overview</h2>
      <div className="kpi-grid">
        <div className="card kpi">
          <span>Registered Users</span>
          <h3>{stats.totalUsers}</h3>
        </div>
        <div className="card kpi">
          <span>Total Platform Transactions</span>
          <h3>{stats.totalTransactions}</h3>
        </div>
      </div>
      <div className="card">
        <h4>Top Global Spending Categories</h4>
        <ul>
          {stats.topCategories.map((c) => (
            <li key={c._id}>
              <strong>{c._id}:</strong> ₹{c.totalSpent} across {c.count} transactions
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}