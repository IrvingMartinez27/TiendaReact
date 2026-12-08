import { useEffect, useMemo, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { getNavItemsForRole } from '../../config/navigation.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchHealth } from '../../services/api.js';
import SidebarNav from './SidebarNav.jsx';
import Topbar from './Topbar.jsx';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState({ state: 'loading', label: 'Verificando API...' });

  const navItems = useMemo(() => getNavItemsForRole(user?.role), [user?.role]);

  useEffect(() => {
    let active = true;

    const loadHealth = async () => {
      try {
        const data = await fetchHealth();
        if (!active) return;
        const dbConnected = data?.database?.connected;
        setApiStatus({
          state: dbConnected ? 'online' : 'degraded',
          label: dbConnected ? 'API y MongoDB activos' : 'API activa (sin MongoDB)',
        });
      } catch {
        if (!active) return;
        setApiStatus({ state: 'offline', label: 'API sin conexión' });
      }
    };

    loadHealth();

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200">
        <SidebarNav items={navItems} user={user} onLogout={handleLogout} />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-64 max-w-[80vw] flex-col shadow-xl">
            <SidebarNav
              items={navItems}
              user={user}
              onNavigate={() => setSidebarOpen(false)}
              onClose={() => setSidebarOpen(false)}
              onLogout={handleLogout}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} apiStatus={apiStatus} onOpenMenu={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
