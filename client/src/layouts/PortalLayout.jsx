import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, CircleHelp, ClipboardCheck, LayoutDashboard, LogOut, Menu, ShieldCheck, UserRound, UserRoundCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Brand } from '../components/shared/ProviderShared.jsx';
import { initials, pageTitle } from '../utils/portal.js';

const navItems = [{ to: '/dashboard', label: 'Overview', icon: LayoutDashboard }, { to: '/profile/complete', label: 'Complete profile', icon: UserRoundCheck }, { to: '/profile/edit', label: 'Edit profile', icon: UserRound }, { to: '/application-status', label: 'Application status', icon: ClipboardCheck }];
function PortalLayout() {
  const { user, logout, provider } = useAuth(); const [menuOpen, setMenuOpen] = useState(false); const navigate = useNavigate(); const location = useLocation();
  useEffect(() => setMenuOpen(false), [location.pathname]);
  const onLogout = async () => { await logout(); navigate('/login'); };
  return <div className="portal-frame"><header className="mobile-topbar"><button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button><Brand /><button className="avatar avatar-small" onClick={onLogout} title="Sign out">{initials(user?.name)}</button></header>
    {menuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}><Brand /><div className="workspace-label">WORKSPACE</div><nav className="side-nav">{navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `side-link ${isActive ? 'side-link-active' : ''}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{to === '/profile/complete' && ['draft', 'rejected'].includes(provider?.applicationStatus) && <span className="nav-dot" />}</NavLink>)}</nav>
    <div className="sidebar-bottom"><div className="sidebar-help"><span className="help-icon"><CircleHelp size={18} /></span><div><strong>Need a hand?</strong><small>We’re here to help you get started.</small></div><ArrowRight size={15} /></div><button className="side-link signout-link" onClick={onLogout}><LogOut size={17} /><span>Sign out</span></button><div className="sidebar-user"><span className="avatar">{initials(user?.name)}</span><span className="sidebar-user-text"><strong>{user?.name}</strong><small>Service provider</small></span><ChevronDown size={15} /></div></div></aside>
    <div className="portal-main"><header className="topbar"><div><span className="breadcrumb-muted">Provider portal</span><span className="breadcrumb-slash">/</span><span className="breadcrumb-current">{pageTitle(location.pathname)}</span></div><div className="topbar-right"><span className="secure-label"><ShieldCheck size={15} /> Secure workspace</span><span className="topbar-divider" /><span className="topbar-name">{user?.name}</span><span className="avatar avatar-top">{initials(user?.name)}</span></div></header><main className="page-content"><Outlet /></main><footer className="page-footer"><span>© 2025 Handy Pro Network</span><span>Need help? <a href="mailto:support@handypro.example">Contact support</a></span></footer></div></div>;
}
export default PortalLayout;
