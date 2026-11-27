import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck,
  CalendarOff,
  Settings,
  UserCircle,
  Megaphone,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNavItems = () => {
    if (user?.role === 'admin') {
      return [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/employees', label: 'Employees', icon: Users },
        { to: '/departments', label: 'Departments', icon: Building2 },
        { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
        { to: '/leaves', label: 'Leave Requests', icon: CalendarOff },
        { to: '/announcements', label: 'Holidays & Notices', icon: Megaphone },
        { to: '/admin/settings', label: 'Settings', icon: Settings },
      ];
    }

    if (user?.role === 'hr') {
      return [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/employees', label: 'Employees', icon: Users },
        { to: '/departments', label: 'Departments', icon: Building2 },
        { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
        { to: '/leaves', label: 'Leave Requests', icon: CalendarOff },
        { to: '/announcements', label: 'Holidays & Notices', icon: Megaphone },
      ];
    }

    return [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/profile', label: 'My Profile', icon: UserCircle },
      { to: '/my-attendance', label: 'My Attendance', icon: CalendarCheck },
      { to: '/leaves', label: 'My Leave Requests', icon: CalendarOff },
      { to: '/announcements', label: 'Holidays & Notices', icon: Megaphone },
    ];
  };

  const navItems = getNavItems();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">W</div>
          <div className="brand-text">
            <h2>WorkSphere</h2>
            <span>HR Portal</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          WorkSphere Technologies
          <br />
          Employee & HR Portal
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle Menu"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <span className="topbar-title">WorkSphere HR Management</span>
          </div>

          <div className="topbar-right">
            <div className="user-chip">
              <div className="user-meta">
                <strong>{user?.name}</strong>
                <span>{user?.role === 'hr' ? 'HR Manager' : user?.role}</span>
              </div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
