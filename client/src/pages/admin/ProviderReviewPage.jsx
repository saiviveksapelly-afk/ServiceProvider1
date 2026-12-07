import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDownToLine, ArrowLeft, ArrowRight, BriefcaseBusiness, CheckCircle2, FileText, LoaderCircle, LockKeyhole, MapPin, ShieldCheck, UserRound, X } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { StatusPill } from '../../components/shared/ProviderShared.jsx';
import { AdminError, AdminReviewLoading } from '../../components/shared/AdminFeedback.jsx';
import { formatDate } from '../../utils/portal.js';
import { errorMessage } from '../../utils/portal.js';

function AdminProviderReviewPage() {
  const { id } = useParams(); const navigate = useNavigate(); const { notify, refreshAdminViews } = useAuth();
  const [provider, setProvider] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [modal, setModal] = useState(''); const [remarks, setRemarks] = useState(''); const [busy, setBusy] = useState(false); const [downloadingDocument, setDownloadingDocument] = useState('');
  const load = async () => { setLoading(true); setError(''); try { const { data } = await api.get(`/admin/providers/${id}`); setProvider(data.data.provider); } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); } };
  useEffect(() => { load(); }, [id]);
  const approve = async () => {
    setBusy(true); try { await api.patch(`/admin/providers/${id}/approve`); setModal(''); refreshAdminViews(); notify('Provider application approved.'); navigate('/admin/providers'); } catch (requestError) { const message = errorMessage(requestError); setError(message); notify(message, 'error'); } finally { setBusy(false); }
  };
  const reject = async () => {
    if (!remarks.trim()) return;
    setBusy(true); try { await api.patch(`/admin/providers/${id}/reject`, { rejectionRemarks: remarks.trim() }); setModal(''); refreshAdminViews(); notify('Provider application rejected.'); navigate('/admin/providers'); } catch (requestError) { const message = errorMessage(requestError); setError(message); notify(message, 'error'); } finally { setBusy(false); }
  };
  const downloadDocument = async (item) => {
    setDownloadingDocument(item.id);
    try {
      const apiPath = item.accessUrl.replace(/^\/api(?=\/)/, '');
      const { data } = await api.get(apiPath, { responseType: 'blob' });
      const objectUrl = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = item.fileName || 'provider-document';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) { notify(errorMessage(requestError), 'error'); }
    finally { setDownloadingDocument(''); }
  };
  if (loading) return <><div className="admin-back-link"><Link to="/admin/providers"><ArrowLeft size={15} />Back to providers</Link></div><AdminReviewLoading /></>;
  if (error && !provider) return <><div className="admin-back-link"><Link to="/admin/providers"><ArrowLeft size={15} />Back to providers</Link></div><AdminError message={error} onRetry={load} /></>;
  if (!provider) return null;
  const pending = provider.applicationStatus === 'pending';
  return <><div className="admin-back-link"><Link to="/admin/providers"><ArrowLeft size={15} />Back to providers</Link><span>Provider review</span></div>{error && <AdminError message={error} onRetry={load} />}
    <section className="review-profile-header"><div className="review-provider-avatar">{provider.profilePhotoUrl ? <img src={provider.profilePhotoUrl} alt={`${provider.name} profile`} /> : <UserRound size={28} />}</div><div className="review-provider-title"><span className="eyebrow">PROVIDER APPLICATION</span><h1>{provider.name || 'Provider'}</h1><span className="review-provider-meta">{provider.email} <i>·</i> {provider.phone || 'No phone added'}</span></div><StatusPill status={provider.applicationStatus} /><div className="review-header-actions">{pending ? <><button className="button button-outline reject-button" onClick={() => { setRemarks(''); setModal('reject'); }}>Reject application</button><button className="button button-primary" onClick={() => setModal('approve')}><CheckCircle2 size={16} />Approve provider</button></> : <span className="reviewed-stamp"><ShieldCheck size={15} />Review complete</span>}</div></section>
    <div className="review-grid"><div className="review-main-column"><section className="admin-card review-section"><AdminSectionTitle icon={UserRound} eyebrow="PERSONAL INFORMATION" title="Contact details" /><div className="review-info-grid"><ReviewInfo label="Full name" value={provider.name} /><ReviewInfo label="Email address" value={provider.email} /><ReviewInfo label="Phone number" value={provider.phone} /><ReviewInfo label="Application submitted" value={formatDate(provider.submittedAt)} /></div></section>
      <section className="admin-card review-section"><AdminSectionTitle icon={BriefcaseBusiness} eyebrow="PROFESSIONAL PROFILE" title="Services and experience" /><div className="review-info-grid"><ReviewInfo label="Years of experience" value={provider.experience !== undefined ? `${provider.experience} ${Number(provider.experience) === 1 ? 'year' : 'years'}` : 'Not provided'} /><ReviewInfo label="Service categories" value={provider.serviceCategories?.length ? provider.serviceCategories.join(', ') : 'Not provided'} full /><div className="review-info full-width"><span>Skills</span><div className="review-skill-tags">{provider.skills?.length ? provider.skills.map((skill) => <span key={skill}>{skill}</span>) : <em>No skills provided</em>}</div></div><div className="review-info full-width"><span>Professional bio</span><p>{provider.bio || 'No bio provided.'}</p></div></div></section>
      <section className="admin-card review-section"><AdminSectionTitle icon={MapPin} eyebrow="SERVICE AREA" title="Location" /><div className="location-display"><span className="location-pin"><MapPin size={18} /></span><div><strong>{provider.serviceLocation?.city || 'City not provided'}{provider.serviceLocation?.state ? `, ${provider.serviceLocation.state}` : ''}</strong><p>{provider.serviceLocation?.address || 'Address not provided'}{provider.serviceLocation?.pincode ? ` · ${provider.serviceLocation.pincode}` : ''}</p></div></div></section>
      <section className="admin-card review-section"><AdminSectionTitle icon={ShieldCheck} eyebrow="PRIVATE VERIFICATION" title="Uploaded documents" description="Visible to authorized administrators only." /><div className="review-doc-list">{provider.documents?.length ? provider.documents.map((document) => <div className="review-document" key={document.id}><span className="review-doc-icon"><FileText size={18} /></span><div><strong>{documentTypeLabel(document.documentType)}</strong><span>{document.fileName} · Uploaded {formatDate(document.uploadedAt)}</span></div><button type="button" onClick={() => downloadDocument(document)} disabled={downloadingDocument === document.id} className="button button-outline button-small">{downloadingDocument === document.id ? <LoaderCircle className="spin" size={13} /> : <ArrowDownToLine size={13} />}Download original</button></div>) : <div className="admin-empty compact-empty"><span><FileText size={19} /></span><strong>No documents uploaded</strong><p>This provider has not submitted verification documents.</p></div>}</div></section>
    </div><aside className="review-side-column"><section className={`admin-card decision-card decision-${provider.applicationStatus}`}><span className="eyebrow">REVIEW SUMMARY</span><h2>Application status</h2><StatusPill status={provider.applicationStatus} /><div className="decision-line"><span>Submitted</span><strong>{formatDate(provider.submittedAt)}</strong></div><div className="decision-line"><span>Last reviewed</span><strong>{formatDate(provider.reviewedAt)}</strong></div>{provider.rejectionRemarks && <div className="decision-remarks"><strong>Rejection remarks</strong><p>{provider.rejectionRemarks}</p></div>}{pending && <div className="decision-actions"><button className="button button-primary button-wide" onClick={() => setModal('approve')}><CheckCircle2 size={16} />Approve provider</button><button className="button button-outline button-wide reject-button" onClick={() => { setRemarks(''); setModal('reject'); }}>Reject application</button></div>}</section><section className="admin-card admin-trust-card"><span><LockKeyhole size={16} /></span><div><strong>Confidential information</strong><p>Profile details and identity documents are private. Handle all application data securely.</p></div></section></aside></div>
    {modal === 'approve' && <ReviewModal title="Approve this provider?" subtitle={`This will approve ${provider.name || 'this provider'} and lock their profile from further edits.`} busy={busy} onClose={() => !busy && setModal('')} onConfirm={approve} confirmLabel="Approve provider" tone="approve" />}
    {modal === 'reject' && <ReviewModal title="Request changes" subtitle={`Let ${provider.name || 'the provider'} know what needs to be updated before their application can move forward.`} busy={busy} onClose={() => !busy && setModal('')} onConfirm={reject} confirmLabel="Reject application" tone="reject" disabled={!remarks.trim()}><label className="field reject-remarks-field"><span>Rejection remarks <i>Required</i></span><textarea rows="5" maxLength={2000} value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Explain the changes the provider needs to make…" /><small>{remarks.length}/2,000 characters</small></label></ReviewModal>}
  </>;
}

function AdminSectionTitle({ icon: Icon, eyebrow, title, description }) { return <div className="admin-section-title"><span className="admin-section-icon"><Icon size={17} /></span><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{description && <p>{description}</p>}</div></div>; }
function ReviewInfo({ label, value, full }) { return <div className={`review-info ${full ? 'full-width' : ''}`}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>; }
function documentTypeLabel(type) { return ({ identity_verification: 'Identity verification', address_proof: 'Address proof', other: 'Additional document' })[type] || 'Verification document'; }

function ReviewModal({ title, subtitle, children, busy, onClose, onConfirm, confirmLabel, tone, disabled }) {
  useEffect(() => { const onKeyDown = (event) => { if (event.key === 'Escape' && !busy) onClose(); }; window.addEventListener('keydown', onKeyDown); return () => window.removeEventListener('keydown', onKeyDown); }, [busy, onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}><section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-modal-title"><button className="modal-close" onClick={onClose} disabled={busy} aria-label="Close dialog"><X size={18} /></button><span className={`modal-symbol modal-symbol-${tone}`}>{tone === 'approve' ? <CheckCircle2 size={21} /> : <FileText size={21} />}</span><h2 id="review-modal-title">{title}</h2><p>{subtitle}</p>{children}<div className="modal-actions"><button className="button button-quiet" onClick={onClose} disabled={busy}>Cancel</button><button className={`button ${tone === 'approve' ? 'button-primary' : 'button-danger'}`} onClick={onConfirm} disabled={busy || disabled}>{busy && <LoaderCircle className="spin" size={16} />}{confirmLabel}</button></div></section></div>;
}

export default AdminProviderReviewPage;
