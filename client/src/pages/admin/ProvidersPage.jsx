import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Filter, Search, Users, X } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageHeading } from '../../components/shared/ProviderShared.jsx';
import { AdminError, AdminTableLoading } from '../../components/shared/AdminFeedback.jsx';
import { AdminProviderTable } from '../../components/admin/AdminWidgets.jsx';
import { categories } from '../../constants/provider.js';
import { errorMessage, statusLabel } from '../../utils/portal.js';

function AdminProvidersPage() {
  const { adminRefreshVersion } = useAuth(); const location = useLocation(); const navigate = useNavigate();
  const initialStatus = new URLSearchParams(location.search).get('status') || '';
  const [search, setSearch] = useState(''); const [query, setQuery] = useState(''); const [status, setStatus] = useState(initialStatus); const [category, setCategory] = useState(''); const [sort, setSort] = useState('desc'); const [page, setPage] = useState(1);
  const [providers, setProviders] = useState([]); const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 }); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { const timeout = window.setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => window.clearTimeout(timeout); }, [search]);
  useEffect(() => { const params = new URLSearchParams(location.search); if (params.get('status') && params.get('status') !== status) { setStatus(params.get('status')); setPage(1); } }, [location.search]);
  const load = async () => {
    setLoading(true); setError('');
    try {
      const params = { page, limit: 10, sort };
      if (query) params.search = query; if (status) params.status = status; if (category) params.category = category;
      const { data } = await api.get('/admin/providers', { params });
      setProviders(data.data.providers); setPagination(data.data.pagination);
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [query, status, category, sort, page, adminRefreshVersion]);
  const resetFilters = () => { setSearch(''); setQuery(''); setStatus(''); setCategory(''); setSort('desc'); setPage(1); navigate('/admin/providers', { replace: true }); };
  return <><PageHeading eyebrow="PROVIDER DIRECTORY" title="Provider management" description="Search, filter, and review provider applications." action={<span className="directory-total"><Users size={16} />{pagination.total.toLocaleString()} providers</span>} />
    <section className="admin-card providers-card"><div className="provider-toolbar"><label className="admin-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, service, or skill" aria-label="Search provider, service, or skill" /><kbd>⌕</kbd></label><div className="provider-filters"><label className="filter-select"><Filter size={14} /><select aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="draft">Draft</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label><label className="filter-select"><select aria-label="Filter by service category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label className="filter-select sort-select"><select aria-label="Sort by submission date" value={sort} onChange={(event) => setSort(event.target.value)}><option value="desc">Newest first</option><option value="asc">Oldest first</option></select></label></div></div>
      {(query || status || category) && <div className="active-filter-row"><span>Filtered results</span>{query && <button onClick={() => setSearch('')}>“{query}” <X size={12} /></button>}{status && <button onClick={() => setStatus('')}>{statusLabel(status)} <X size={12} /></button>}{category && <button onClick={() => setCategory('')}>{category} <X size={12} /></button>}<button className="clear-filters" onClick={resetFilters}>Clear all</button></div>}
      {error && <AdminError message={error} onRetry={load} />}
      {loading ? <AdminTableLoading /> : <AdminProviderTable providers={providers} onView={(id) => navigate(`/admin/providers/${id}`)} />}
      <div className="table-pagination"><span>Showing <strong>{pagination.total ? (pagination.page - 1) * pagination.limit + 1 : 0}–{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong>{pagination.total}</strong> providers</span><div><button className="pagination-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}><ArrowLeft size={14} />Previous</button><span className="pagination-count">Page {pagination.page || page} of {Math.max(1, pagination.pages || 1)}</span><button className="pagination-button" disabled={page >= pagination.pages || loading || !pagination.pages} onClick={() => setPage((value) => value + 1)}>Next<ArrowRight size={14} /></button></div></div>
    </section>
  </>;
}
export default AdminProvidersPage;
