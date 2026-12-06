import { useEffect, useState } from 'react';
import API from '../services/api';

const CATEGORIES = ['Food', 'Travel', 'Bills', 'Rent', 'Shopping', 'Healthcare', 'Salary', 'Freelance', 'Other'];

export default function Transactions({ month }) {
  const [list, setList] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '', amount: '', type: 'expense', category: 'Food',
    paymentMethod: 'UPI', date: new Date().toISOString().split('T')[0],
    isRecurring: false, nextDueDate: '', notes: '',
  });

  const fetchTransactions = async () => {
    const params = new URLSearchParams({ month });
    if (filterType) params.append('type', filterType);
    if (filterCat) params.append('category', filterCat);
    if (search) params.append('search', search);
    const { data } = await API.get(`/transactions?${params.toString()}`);
    setList(data);
  };

  useEffect(() => {
    fetchTransactions();
  }, [month, filterType, filterCat, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await API.put(`/transactions/${editingId}`, form);
      setEditingId(null);
    } else {
      await API.post('/transactions', form);
    }
    setForm({
      title: '', amount: '', type: 'expense', category: 'Food',
      paymentMethod: 'UPI', date: new Date().toISOString().split('T')[0],
      isRecurring: false, nextDueDate: '', notes: '',
    });
    fetchTransactions();
  };

  const handleEdit = (tx) => {
    setEditingId(tx._id);
    setForm({
      title: tx.title,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      paymentMethod: tx.paymentMethod,
      date: new Date(tx.date).toISOString().split('T')[0],
      isRecurring: tx.isRecurring,
      nextDueDate: tx.nextDueDate ? new Date(tx.nextDueDate).toISOString().split('T')[0] : '',
      notes: tx.notes || '',
    });
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    await API.delete(`/transactions/${id}`);
    fetchTransactions();
  };

  const handleExportCSV = async () => {
    const res = await API.get(`/transactions/export/csv?month=${month}`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `statement_${month}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="container">
      <div className="page-header">
        <h2>Transactions ({month})</h2>
        <button className="btn-secondary" onClick={handleExportCSV}>
          Download CSV Statement
        </button>
      </div>

      <form onSubmit={handleSubmit} className="card tx-form">
        <h4>{editingId ? 'Edit Transaction' : 'Add New Transaction'}</h4>
        <div className="form-grid">
          <input placeholder="Title (e.g., Grocery, Salary)" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input type="number" step="0.01" min="0.01" placeholder="Amount (₹)" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
            <option value="Cash">Cash</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </select>
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <input placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <label className="checkbox-label">
            <input type="checkbox" checked={form.isRecurring} onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })} />
            Recurring Bill
          </label>
          {form.isRecurring && (
            <input type="date" title="Next Due Date" value={form.nextDueDate} onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })} />
          )}
        </div>
        <div className="form-actions">
          <button type="submit" className="btn-primary">{editingId ? 'Update Transaction' : 'Save Transaction'}</button>
          {editingId && (
            <button type="button" className="btn-outline" onClick={() => setEditingId(null)}>Cancel</button>
          )}
        </div>
      </form>

      <div className="filter-bar">
        <input placeholder="Search title..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Title</th>
              <th>Category</th>
              <th>Mode</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan="6" className="muted">No transactions match your filters.</td></tr>
            ) : (
              list.map((tx) => (
                <tr key={tx._id}>
                  <td>{new Date(tx.date).toLocaleDateString()}</td>
                  <td>
                    {tx.title} {tx.isRecurring && <span className="tag">Recurring</span>}
                  </td>
                  <td>{tx.category}</td>
                  <td>{tx.paymentMethod}</td>
                  <td className={tx.type === 'income' ? 'text-green' : 'text-red'}>
                    {tx.type === 'income' ? '+' : '-'}₹{tx.amount}
                  </td>
                  <td>
                    <button className="btn-sm" onClick={() => handleEdit(tx)}>Edit</button>
                    <button className="btn-sm danger" onClick={() => handleDelete(tx._id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}