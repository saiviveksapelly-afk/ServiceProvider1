import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LayoutDashboard, Menu, ShieldCheck, Sparkles, Users, X, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../utils/portal.js';
import api from '../services/api.js';

const adminNav = [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }, { to: '/admin/providers?status=pending', label: 'New applications', icon: Bell, applications: true }, { to: '/admin/providers', label: 'Provider data', icon: Users }];
function AdminBrand() { return <Link to="/admin/dashboard" className="brand"><span className="brand-icon"><Sparkles size={18} /></span><span>Handy<span className="brand-dot">.</span>Pro</span><span className="admin-brand-label">ADMIN</span></Link>; }

function AdminLayout() {
  const { user, logout, adminRefreshVersion } = useAuth(); const [menuOpen, setMenuOpen] = useState(false); const [pendingCount, setPendingCount] = useState(0); const navigate = useNavigate(); const location = useLocation();
  useEffect(() => {
    let active = true;
    const loadCount = () => api.get('/admin/dashboard').then(({ data }) => { if (active) setPendingCount(data.data.pendingApplications || 0); }).catch(() => {});
    loadCount();
    const timer = window.setInterval(loadCount, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [adminRefreshVersion]);
  useEffect(() => setMenuOpen(false), [location.pathname]);
  const signOut = async () => { await logout(); navigate('/admin/login'); };
  const title = location.pathname.startsWith('/admin/providers/') ? 'Provider review' : location.pathname === '/admin/providers' ? 'Provider management' : 'Dashboard';
  return <div className="admin-frame"><header className="mobile-topbar admin-mobile-topbar"><button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button><AdminBrand /><button className="avatar avatar-small" onClick={signOut} title="Sign out">{initials(user?.name)}</button></header>
    {menuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar admin-sidebar ${menuOpen ? 'sidebar-open' : ''}`}><AdminBrand /><div className="workspace-label">ADMIN WORKSPACE</div><nav className="side-nav">{adminNav.map(({ to, label, icon: Icon, applications }) => <NavLink key={to} to={to} end className={({ isActive }) => `side-link ${isActive ? 'side-link-active' : ''}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{applications && pendingCount > 0 && <span className="nav-dot" aria-label={`${pendingCount} pending applications`}>{pendingCount}</span>}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="admin-secure-note"><span><ShieldCheck size={16} /></span><div><strong>Administrator access</strong><small>Provider information is confidential.</small></div></div><button className="side-link signout-link" onClick={signOut}><LogOut size={17} /><span>Sign out</span></button><div className="sidebar-user"><span className="avatar">{initials(user?.name)}</span><span className="sidebar-user-text"><strong>{user?.name}</strong><small>Administrator</small></span><ShieldCheck size={15} className="admin-user-check" /></div></div>
    </aside><div className="portal-main admin-main"><header className="topbar"><div><span className="breadcrumb-muted">Administration</span><span className="breadcrumb-slash">/</span><span className="breadcrumb-current">{title}</span></div><div className="topbar-right"><span className="secure-label"><ShieldCheck size={15} /> Admin workspace</span><span className="topbar-divider" /><span className="topbar-name">{user?.name}</span><span className="avatar avatar-top">{initials(user?.name)}</span></div></header><main className="page-content admin-page-content"><Outlet /></main><footer className="page-footer admin-page-footer"><span>© 2025 Handy Pro Network</span><span>Restricted administration workspace</span></footer></div></div>;
}
export default AdminLayout;
