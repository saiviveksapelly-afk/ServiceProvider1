import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, CircleHelp, Clock3, FileText, MapPin } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ContentLoader, PageHeading, StatusPill } from '../../components/shared/ProviderShared.jsx';
import { emptyProvider, statusMeta } from '../../constants/provider.js';
import { errorMessage, formatDate } from '../../utils/portal.js';

function StatusPage() {
  const { provider: current, refreshProvider, notify } = useAuth(); const [provider, setProvider] = useState(current || emptyProvider); const [loading, setLoading] = useState(!current);
  useEffect(() => {
    Promise.all([api.get('/providers/me'), api.get('/providers/me/status')])
      .then(([profileResponse, statusResponse]) => {
        const next = { ...profileResponse.data.data.provider, ...statusResponse.data.data };
        setProvider(next);
      })
      .catch((error) => notify(errorMessage(error), 'error'))
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <ContentLoader />;
  const status = provider.applicationStatus || 'draft'; const meta = statusMeta[status]; const Icon = meta.icon;
  const timeline = [
    { title: 'Profile started', note: 'Your provider profile has been created.', done: true },
    { title: 'Application submitted', note: status === 'draft' ? 'Complete your profile and submit it for review.' : 'Your application was sent to our review team.', done: status !== 'draft', date: provider.submittedAt },
    { title: status === 'rejected' ? 'Updates requested' : status === 'approved' ? 'Application approved' : 'Application review', note: status === 'approved' ? 'You’re cleared to get started.' : status === 'rejected' ? 'Please make the requested changes and submit again.' : status === 'pending' ? 'Our team is reviewing your details.' : 'We’ll review your application once submitted.', done: ['approved', 'rejected'].includes(status), current: status !== 'draft', date: provider.reviewedAt },
  ];
  return <><PageHeading eyebrow="APPLICATION" title="Application status" description="Stay up to date on your provider application and what comes next." action={<StatusPill status={status} />} />
    <section className={`status-hero status-hero-${meta.tone}`}><div className="status-hero-icon"><Icon size={25} /></div><div className="status-hero-copy"><span className="eyebrow">CURRENT STATUS</span><h2>{meta.label}</h2><p>{meta.description}</p></div>{status === 'draft' && <Link className="button button-primary" to="/profile/complete">Complete your profile<ArrowRight size={16} /></Link>}{status === 'rejected' && <Link className="button button-primary" to="/profile/edit">Update and resubmit<ArrowRight size={16} /></Link>}{status === 'pending' && <div className="reviewing-tag"><Clock3 size={16} />Under review</div>}{status === 'approved' && <span className="approved-tag"><CheckCircle2 size={17} />You’re all set</span>}</section>
    {status === 'rejected' && <section className="remarks-card"><div className="remarks-icon"><FileText size={18} /></div><div><span className="eyebrow">REVIEW FEEDBACK</span><h3>Changes requested by our team</h3><p>{provider.rejectionRemarks || 'Please review your profile and verification documents before submitting again.'}</p></div></section>}
    <div className="status-content-grid"><section className="panel timeline-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR JOURNEY</span><h2>Application timeline</h2></div></div><div className="timeline">{timeline.map((item, index) => <div className={`timeline-item ${item.done ? 'timeline-done' : ''} ${item.current ? 'timeline-current' : ''}`} key={item.title}><div className="timeline-marker">{item.done ? <Check size={14} /> : <span />}</div>{index < timeline.length - 1 && <span className={`timeline-line ${item.done ? 'timeline-line-done' : ''}`} />}<div className="timeline-copy"><div className="timeline-title"><strong>{item.title}</strong>{item.date && <span>{formatDate(item.date)}</span>}</div><p>{item.note}</p></div></div>)}</div></section>
    <aside className="panel status-info-panel"><span className="info-icon"><CircleHelp size={18} /></span><span className="eyebrow">WHAT HAPPENS NEXT</span><h3>{status === 'pending' ? 'We’re reviewing your profile' : status === 'approved' ? 'Start getting discovered' : status === 'rejected' ? 'Make updates and try again' : 'Finish your application'}</h3><p>{status === 'pending' ? 'Our verification team will review your details and documents. We’ll update your status here when the review is complete.' : status === 'approved' ? 'Your profile is approved. Keep your details current so customers know exactly how you can help.' : status === 'rejected' ? 'Review the feedback above, update your profile or documents, then submit your application again.' : 'Complete your profile and add the required documents. You can save your progress at any time.'}</p>{status !== 'pending' && <Link to={status === 'draft' ? '/profile/complete' : '/profile/edit'}>{status === 'approved' ? 'View profile' : status === 'rejected' ? 'Edit your profile' : 'Complete profile'}<ArrowRight size={15} /></Link>}</aside></div>
    <div className="submission-detail-row"><span><Clock3 size={16} />Submitted</span><strong>{provider.submittedAt ? formatDate(provider.submittedAt) : 'Not submitted'}</strong><span><MapPin size={16} />Service area</span><strong>{provider.serviceLocation?.city ? `${provider.serviceLocation.city}, ${provider.serviceLocation.state || ''}` : 'Not added yet'}</strong></div>
  </>;
}
export default StatusPage;
