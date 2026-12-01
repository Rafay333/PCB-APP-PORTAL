import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { mainNav, settingsNav } from '../config/navigation';

function roleLabel(role: string): string {
  if (role === 'ADMIN') return 'Super Admin';
  if (role === 'REGION_ADMIN') return 'Regional Admin';
  return role;
}

export function AppShell() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const isSuper = user?.role === 'ADMIN';
  const seesRegions = isSuper || user?.role === 'REGION_ADMIN';
  const navItems = mainNav.filter((item) => {
    if (item.adminOnly) return isSuper;
    if (item.superOnly) return seesRegions;
    return true;
  });

  return (
    <div className={`pcb-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className="pcb-sidebar" aria-label="Main navigation">
        <div className="pcb-brand">
          <img src="/pcb-logo.png" alt="PCB" />
          <div className="pcb-brand-text">
            <strong>PCB Smart Employee</strong>
            <small className="pcb-nav-label">{roleLabel(user?.role ?? '')} portal</small>
          </div>
        </div>

        <nav className="pcb-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `pcb-nav-link${isActive ? ' active' : ''}`}
              title={item.label}
            >
              <i className={`bi ${item.icon}`} aria-hidden />
              <span className="pcb-nav-label">{item.label}</span>
            </NavLink>
          ))}

          <p className="pcb-nav-section pcb-nav-label">Settings</p>
          {settingsNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `pcb-nav-link${isActive ? ' active' : ''}`}
            >
              <i className={`bi ${item.icon}`} aria-hidden />
              <span className="pcb-nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pcb-sidebar-foot">
          <small className="pcb-nav-label">Signed in as</small>
          <strong className="pcb-nav-label">{user?.fullName}</strong>
          <span className="pcb-nav-label">{user?.email}</span>
        </div>
      </aside>

      <div className="pcb-main">
        <header className="pcb-topbar">
          <div className="pcb-topbar-left">
            <button
              type="button"
              className="pcb-menu-toggle"
              aria-label="Toggle navigation"
              onClick={() => setCollapsed((c) => !c)}
            >
              <span />
              <span />
              <span />
            </button>
            <div className="pcb-topbar-brand">
              <img src="/pcb-logo-light.png" alt="" />
              <strong>PCB Smart Employee</strong>
            </div>
          </div>
          <div className="pcb-user-chip">
            <div className="pcb-user-meta">
              <strong>{user?.fullName}</strong>
              <small>{roleLabel(user?.role ?? '')}</small>
            </div>
            <button type="button" className="btn btn-sm pcb-signout" onClick={() => void logout()}>
              Sign out
            </button>
          </div>
        </header>

        <main className="pcb-content">
          <Outlet />
        </main>

        <footer className="pcb-footer">
          © {new Date().getFullYear()} Pakistan Cricket Board · Powered By{' '}
          <a href="https://www.aimatix.com" target="_blank" rel="noopener noreferrer">
            Aimatix
          </a>
        </footer>
      </div>
    </div>
  );
}
