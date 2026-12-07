import { LoaderCircle, Users, XCircle } from 'lucide-react';

function AdminError({ message, onRetry }) { return <div className="admin-error" role="alert"><span><XCircle size={18} /></span><div><strong>Couldn’t load this information</strong><p>{message}</p></div>{onRetry && <button className="button button-outline button-small" onClick={onRetry}>Try again</button>}</div>; }
function AdminTableLoading() { return <div className="admin-loading"><LoaderCircle className="spin" size={20} /><span>Loading provider data…</span></div>; }
function AdminReviewLoading() { return <div className="admin-card admin-review-loading"><AdminTableLoading /><div className="review-loading-grid"><span /><span /><span /></div></div>; }
function AdminEmptyState({ title, message }) { return <div className="admin-empty"><span><Users size={20} /></span><strong>{title}</strong><p>{message}</p></div>; }
export { AdminError, AdminTableLoading, AdminReviewLoading, AdminEmptyState };
