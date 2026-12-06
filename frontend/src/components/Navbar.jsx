import { useAuth } from '../context/AuthContext';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, logout } = useAuth();

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'transactions', label: 'Transactions' },
    { id: 'budgets', label: 'Budgets & Alerts' },
  ];
  if (user?.role === 'admin') {
    tabs.push({ id: 'admin', label: 'Admin Panel' });
  }

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <span className="logo-dot">₹</span> FinTrack MERN
      </div>
      <div className="nav-links">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`nav-btn ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="nav-user">
        <span className="badge">{user?.role?.toUpperCase()}</span>
        <span>{user?.name}</span>
        <button className="btn-outline" onClick={logout}>
          Logout
        </button>
      </div>
    </nav>
  );
}