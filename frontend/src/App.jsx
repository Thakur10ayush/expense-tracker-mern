import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Budgets from './pages/Budgets';
import AdminPanel from './pages/AdminPanel';

function MainContent() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  if (!user) return <AuthPage />;

  return (
    <div className="app-shell">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      {activeTab === 'dashboard' && <Dashboard month={month} setMonth={setMonth} />}
      {activeTab === 'transactions' && <Transactions month={month} />}
      {activeTab === 'budgets' && <Budgets month={month} />}
      {activeTab === 'admin' && user.role === 'admin' && <AdminPanel />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
}