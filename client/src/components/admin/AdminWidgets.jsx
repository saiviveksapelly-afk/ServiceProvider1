import { ArrowRight, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { initials, formatDate } from '../../utils/portal.js';
import { StatusPill } from '../shared/ProviderShared.jsx';

function AdminStat({ label, value, icon: Icon, tone, detail, link }) {
  const content = <><div className="admin-stat-top"><span className={`admin-stat-icon admin-stat-${tone}`}><Icon size={19} /></span>{link && <ArrowRight className="admin-stat-arrow" size={15} />}</div><span className="admin-stat-label">{label}</span><strong className="admin-stat-value">{value ?? <span className="skeleton-value" />}</strong><span className="admin-stat-detail">{detail}</span></>;
  return link ? <Link className="admin-stat-card" to={link}>{content}</Link> : <article className="admin-stat-card">{content}</article>;
}
function AdminProviderTable({ providers, onView, compact = false, emptyTitle = 'No matching providers', emptyText = 'Try changing or clearing your filters.' }) {
  return <div className="admin-table-wrap"><table className={`admin-table ${compact ? 'admin-table-compact' : ''}`}><thead><tr><th>Provider</th><th>Service category</th><th>Submission date</th><th>Application status</th><th aria-label="Actions" /></tr></thead><tbody>
    {providers.map((provider) => <tr key={provider.id}><td><div className="provider-table-person"><span className="provider-table-avatar">{initials(provider.name)}</span><span><strong>{provider.name || 'Provider'}</strong><small>{provider.email}</small></span></div></td><td><div className="category-cell">{provider.serviceCategories?.length ? <><span>{provider.serviceCategories[0]}</span>{provider.serviceCategories.length > 1 && <small>+{provider.serviceCategories.length - 1}</small>}</> : <span className="table-muted">Not selected</span>}</div></td><td><span className="submission-date">{provider.submittedAt ? formatDate(provider.submittedAt) : <span className="table-muted">Not submitted</span>}</span></td><td><StatusPill status={provider.applicationStatus} /></td><td><button className="table-view-button" onClick={() => onView?.(provider.id)} aria-label={`View ${provider.name}`}>View<ArrowRight size={14} /></button></td></tr>)}
    {!providers.length && <tr><td colSpan="5"><div className="admin-empty"><span><Users size={20} /></span><strong>{emptyTitle}</strong><p>{emptyText}</p></div></td></tr>}
  </tbody></table></div>;
}
export { AdminStat, AdminProviderTable };
