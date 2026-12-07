import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Clock3, LoaderCircle, Users, XCircle } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageHeading } from '../../components/shared/ProviderShared.jsx';
import { AdminError, AdminTableLoading } from '../../components/shared/AdminFeedback.jsx';
import { AdminProviderTable, AdminStat } from '../../components/admin/AdminWidgets.jsx';
import { errorMessage } from '../../utils/portal.js';

function AdminDashboardPage() {
  const { adminRefreshVersion } = useAuth(); const navigate = useNavigate();
  const [stats, setStats] = useState(null); const [recent, setRecent] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try {
      const [dashboardResponse, providersResponse] = await Promise.all([api.get('/admin/dashboard'), api.get('/admin/providers', { params: { page: 1, limit: 6, sort: 'desc' } })]);
      setStats(dashboardResponse.data.data); setRecent(providersResponse.data.data.providers);
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [adminRefreshVersion]);
  return <><PageHeading eyebrow="ADMINISTRATION" title="Dashboard" description="A clear view of provider applications and review activity." action={<button className="button button-outline admin-refresh-button" onClick={load} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16} /> : <Clock3 size={15} />}Refresh data</button>} />
    {error && <AdminError message={error} onRetry={load} />}
    <div className="admin-stat-grid"><AdminStat label="Total providers" value={stats?.totalProviders} icon={Users} tone="violet" detail="All registered providers" /><AdminStat label="Pending applications" value={stats?.pendingApplications} icon={Clock3} tone="amber" detail="Waiting for review" link="/admin/providers?status=pending" /><AdminStat label="Approved providers" value={stats?.approvedApplications} icon={BadgeCheck} tone="green" detail="Ready to get started" link="/admin/providers?status=approved" /><AdminStat label="Rejected applications" value={stats?.rejectedApplications} icon={XCircle} tone="rose" detail="Review completed" link="/admin/providers?status=rejected" /></div>
    {loading && !stats ? <AdminTableLoading /> : <section className="admin-card admin-recent-card"><div className="admin-card-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent providers</h2><p>Recently submitted applications and profile updates.</p></div><Link className="button button-outline button-small" to="/admin/providers">All providers<ArrowRight size={14} /></Link></div><AdminProviderTable providers={recent} onView={(id) => navigate(`/admin/providers/${id}`)} emptyTitle="No providers yet" emptyText="Provider applications will appear here." compact /></section>}
  </>;
}
export default AdminDashboardPage;
