import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownToLine, ArrowRight, BriefcaseBusiness, Check, FileText, ImagePlus, LoaderCircle, LockKeyhole, MapPin, Plus, ShieldCheck, Sparkles, UserRound, X, XCircle } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ChecklistItem, ContentLoader, DocumentUpload, PageHeading, SectionHeading } from '../../components/shared/ProviderShared.jsx';
import { categories, emptyProvider } from '../../constants/provider.js';
import { errorMessage, getCompletion } from '../../utils/portal.js';

function ProfilePage({ mode }) {
  const { user, provider: savedProvider, refreshProvider, notify } = useAuth(); const navigate = useNavigate();
  const [loading, setLoading] = useState(!savedProvider); const [saving, setSaving] = useState(false); const [uploadingType, setUploadingType] = useState('');
  const [provider, setProvider] = useState(savedProvider || emptyProvider); const [skills, setSkills] = useState(savedProvider?.skills || []); const [skillDraft, setSkillDraft] = useState('');
  const [photoFile, setPhotoFile] = useState(null); const [photoPreview, setPhotoPreview] = useState(''); const [errors, setErrors] = useState({}); const [bannerError, setBannerError] = useState('');
  const editable = provider.applicationStatus !== 'pending';

  useEffect(() => { if (!savedProvider) refreshProvider().then(setProvider).catch((error) => setBannerError(errorMessage(error))).finally(() => setLoading(false)); }, []);
  useEffect(() => {
    if (savedProvider && savedProvider.applicationStatus !== provider.applicationStatus) {
      setProvider((current) => ({ ...current, applicationStatus: savedProvider.applicationStatus }));
    }
  }, [savedProvider?.applicationStatus]);
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  const setValue = (field, value) => setProvider((current) => ({ ...current, [field]: value }));
  const setLocation = (field, value) => setProvider((current) => ({ ...current, serviceLocation: { ...(current.serviceLocation || {}), [field]: value } }));
  const toggleCategory = (category) => setProvider((current) => ({ ...current, serviceCategories: current.serviceCategories.includes(category) ? current.serviceCategories.filter((item) => item !== category) : [...current.serviceCategories, category] }));
  const addSkill = (event) => { event.preventDefault(); const value = skillDraft.trim(); if (value && !skills.some((item) => item.toLowerCase() === value.toLowerCase())) setSkills((current) => [...current, value]); setSkillDraft(''); };
  const removeSkill = (skill) => setSkills((current) => current.filter((item) => item !== skill));
  const choosePhoto = (event) => { const file = event.target.files?.[0]; if (!file) return; if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setBannerError('Choose a JPG, PNG, or WEBP photo.'); return; } if (file.size > 5 * 1024 * 1024) { setBannerError('Photo must be 5 MB or smaller.'); return; } if (photoPreview) URL.revokeObjectURL(photoPreview); setPhotoFile(file); setPhotoPreview(URL.createObjectURL(file)); setBannerError(''); };
  const validate = () => {
    const next = {};
    if (provider.phone && provider.phone.trim().length > 30) next.phone = 'Phone must be 30 characters or fewer.';
    if (provider.experience !== '' && (!Number.isFinite(Number(provider.experience)) || Number(provider.experience) < 0)) next.experience = 'Enter a valid number of years.';
    if ((provider.bio || '').length > 2000) next.bio = 'Bio must be 2,000 characters or fewer.';
    const maxLength = { address: 300, city: 100, state: 100, pincode: 20 };
    for (const [field, value] of Object.entries(provider.serviceLocation || {})) if (value?.length > (maxLength[field] || 300)) next[field] = 'This field is too long.';
    setErrors(next); return Object.keys(next).length === 0;
  };
  const persistProfile = async () => {
    if (!validate()) throw new Error('Please fix the highlighted fields.');
    const body = new FormData(); body.set('phone', provider.phone || ''); body.set('serviceCategories', JSON.stringify(provider.serviceCategories || [])); body.set('skills', JSON.stringify(skills));
    body.set('experience', provider.experience === '' || provider.experience === null || provider.experience === undefined ? '' : String(provider.experience));
    body.set('bio', provider.bio || ''); body.set('serviceLocation', JSON.stringify(provider.serviceLocation || {})); if (photoFile) body.set('profilePhoto', photoFile);
    await api.put('/providers/me', body); const refreshed = await refreshProvider(); setProvider(refreshed); setSkills(refreshed.skills || []); setPhotoFile(null); setPhotoPreview(''); return refreshed;
  };
  const save = async (event) => { event?.preventDefault(); setBannerError(''); setSaving(true); try { await persistProfile(); notify('Profile changes saved.'); if (mode === 'complete' && provider.applicationStatus === 'draft') navigate('/dashboard'); } catch (error) { const message = errorMessage(error); setBannerError(message); notify(message, 'error'); } finally { setSaving(false); } };
  const submitApplication = async () => {
    const location = provider.serviceLocation || {};
    const firstMissing = !(provider.profilePhotoUrl || photoFile) ? 'Upload your profile photo.'
      : !provider.serviceCategories?.length ? 'Choose at least one service category.'
      : !(provider.documents || []).some((document) => document.documentType === 'identity_verification') ? 'Upload your identity verification document.'
      : !(provider.documents || []).some((document) => document.documentType === 'address_proof') ? 'Upload your address proof document.' : '';
    if (firstMissing) { notify(firstMissing, 'error'); return; }
    setBannerError(''); setSaving(true);
    try { await persistProfile(); await api.post('/providers/me/submit'); await refreshProvider(); notify('Your application was submitted and is now under review.'); navigate('/application-status'); }
    catch (error) { const message = errorMessage(error); setBannerError(message); notify(message, 'error'); }
    finally { setSaving(false); }
  };
  const uploadDocument = async (type, file) => {
    if (!file) return; setBannerError(''); if (file.size > 5 * 1024 * 1024) { setBannerError('Files must be 5 MB or smaller.'); return; }
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) { setBannerError('Choose a JPG, PNG, WEBP, or PDF file.'); return; }
    setUploadingType(type); try { const body = new FormData(); body.set('documentType', type); body.set('file', file); await api.post('/providers/me/documents', body); const refreshed = await refreshProvider(); setProvider((current) => ({ ...current, documents: refreshed.documents, profilePhotoUrl: refreshed.profilePhotoUrl, applicationStatus: refreshed.applicationStatus })); notify('Document uploaded successfully.'); } catch (error) { const message = errorMessage(error); setBannerError(message); notify(message, 'error'); } finally { setUploadingType(''); }
  };
  const deleteDocument = async (id) => { try { await api.delete(`/providers/me/documents/${id}`); const refreshed = await refreshProvider(); setProvider((current) => ({ ...current, documents: refreshed.documents })); notify('Document removed.'); } catch (error) { notify(errorMessage(error), 'error'); } };
  if (loading) return <ContentLoader />;
  const progress = getCompletion({ ...provider, skills });
  return <><PageHeading eyebrow={mode === 'complete' ? 'GET STARTED' : 'YOUR DETAILS'} title={mode === 'complete' ? 'Complete your profile' : 'Edit your profile'} description="Tell customers what you do best. Save your progress and come back any time." action={<div className="heading-progress"><span>Profile strength</span><strong>{progress}%</strong><div className="mini-progress"><span style={{ width: `${progress}%` }} /></div></div>} />
    {provider.applicationStatus === 'rejected' && <div className="rejection-banner"><span><XCircle size={19} /></span><div><strong>Updates requested</strong><p>{provider.rejectionRemarks || 'Please review your details and documents before resubmitting.'}</p></div><span className="rejection-action">Make changes below</span></div>}
    {!editable && <div className="locked-banner"><LockKeyhole size={17} /><span>Your application is pending review, so profile changes are temporarily locked.</span><Link to="/application-status">View status<ArrowRight size={15} /></Link></div>}
    {bannerError && <div className="inline-alert profile-alert" role="alert"><XCircle size={17} />{bannerError}<button onClick={() => setBannerError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
    <form className="profile-layout" onSubmit={save}><div className="profile-sections">
      <section className="form-section"><SectionHeading number="01" icon={UserRound} title="Personal details" description="How customers and our team can reach you." />
        <div className="photo-row"><div className="photo-avatar">{photoPreview || provider.profilePhotoUrl ? <img src={photoPreview || provider.profilePhotoUrl} alt="Your profile" /> : <UserRound size={30} />}</div><div className="photo-copy"><strong>Profile photo</strong><span>A clear, friendly photo helps build trust.</span><label className={`upload-photo-link ${!editable ? 'is-disabled' : ''}`}><ImagePlus size={15} />{photoFile ? 'Choose a different photo' : provider.profilePhotoUrl ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} disabled={!editable} /></label></div><span className="photo-file-note">JPG, PNG or WEBP · 5 MB max</span></div>
        <div className="form-grid"><label className="field"><span>Full name</span><input value={user?.name || ''} disabled /><small className="field-hint">Managed from your account</small></label><label className="field"><span>Email address</span><input type="email" value={user?.email || ''} disabled /><small className="field-hint">Managed from your account</small></label><label className="field"><span>Phone number</span><input value={provider.phone || ''} onChange={(event) => setValue('phone', event.target.value)} disabled={!editable} placeholder="+1 (555) 000-0000" />{errors.phone && <small className="field-error">{errors.phone}</small>}</label></div>
      </section>
      <section className="form-section"><SectionHeading number="02" icon={BriefcaseBusiness} title="Professional details" description="Help customers understand your skills and experience." />
        <div className="field"><span className="field-label">Service categories <i>Choose all that apply</i></span><div className="category-grid">{categories.map((category) => <button type="button" key={category} disabled={!editable} onClick={() => toggleCategory(category)} className={`category-option ${provider.serviceCategories?.includes(category) ? 'category-selected' : ''}`}><span className="category-check">{provider.serviceCategories?.includes(category) && <Check size={13} />}</span>{category}</button>)}</div></div>
        <div className="field skills-field"><span className="field-label">Skills <i>Optional</i></span><div className="skill-tags">{skills.map((skill) => <span className="skill-tag" key={skill}>{skill}{editable && <button type="button" onClick={() => removeSkill(skill)} aria-label={`Remove ${skill}`}><X size={13} /></button>}</span>)}</div>{editable && <div className="skill-entry"><input value={skillDraft} onChange={(event) => setSkillDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') addSkill(event); }} placeholder="e.g. Faucet installation" maxLength={100} /><button className="button button-outline button-small" type="button" onClick={addSkill} disabled={!skillDraft.trim()}><Plus size={15} />Add skill</button></div>}</div>
        <div className="form-grid form-grid-single"><label className="field"><span>Years of experience</span><div className="input-suffix"><input type="number" min="0" step="1" value={provider.experience ?? ''} onChange={(event) => setValue('experience', event.target.value)} disabled={!editable} placeholder="e.g. 5" /><span>years</span></div>{errors.experience && <small className="field-error">{errors.experience}</small>}</label></div>
        <label className="field"><span>Professional bio</span><textarea rows="4" value={provider.bio || ''} onChange={(event) => setValue('bio', event.target.value)} disabled={!editable} maxLength={2000} placeholder="Tell customers about your experience, the work you enjoy, and what makes your service special." /><small className={`char-count ${(provider.bio || '').length > 1900 ? 'char-count-near' : ''}`}>{(provider.bio || '').length}/2,000</small>{errors.bio && <small className="field-error">{errors.bio}</small>}</label>
      </section>
      <section className="form-section"><SectionHeading number="03" icon={MapPin} title="Service location" description="Where you’re available to take on work." /><label className="field"><span>Street address</span><input value={provider.serviceLocation?.address || ''} onChange={(event) => setLocation('address', event.target.value)} disabled={!editable} placeholder="Street and number" maxLength={300} />{errors.address && <small className="field-error">{errors.address}</small>}</label><div className="form-grid form-grid-three">{[['city', 'City', 'City', 100], ['state', 'State / region', 'State', 100], ['pincode', 'Postal code', 'Postal code', 20]].map(([field, label, placeholder, max]) => <label className="field" key={field}><span>{label}</span><input value={provider.serviceLocation?.[field] || ''} onChange={(event) => setLocation(field, event.target.value)} disabled={!editable} placeholder={placeholder} maxLength={max} />{errors[field] && <small className="field-error">{errors[field]}</small>}</label>)}</div></section>
      <section className="form-section" id="verification"><SectionHeading number="04" icon={ShieldCheck} title="Verification documents" description="Your documents stay private and are only used to review your application." /><div className="document-list">{[['identity_verification', 'Identity verification', 'Government-issued photo ID'], ['address_proof', 'Address proof', 'A recent bill, statement, or lease'], ['other', 'Additional documents', 'Certifications or supporting documents']].map(([type, title, hint]) => <DocumentUpload key={type} type={type} title={title} hint={hint} documents={provider.documents || []} disabled={!editable} busy={uploadingType === type} onUpload={uploadDocument} onDelete={deleteDocument} />)}</div><div className="privacy-note"><LockKeyhole size={15} /><span>Documents are encrypted in transit and visible only to you and our verification team.</span></div></section>
      {editable && <div className="form-actions"><Link className="button button-quiet" to="/dashboard">Cancel</Link><button className="button button-outline" type="submit" disabled={saving}>{saving && <LoaderCircle className="spin" size={17} />}Save changes</button>{provider.applicationStatus !== 'approved' && <button className="button button-primary" type="button" onClick={submitApplication} disabled={saving}>{saving && <LoaderCircle className="spin" size={17} />}Submit for review<ArrowRight size={16} /></button>}</div>}
    </div><aside className="profile-aside"><div className="aside-card aside-summary"><div className="aside-heading"><Sparkles size={17} /><strong>Profile strength</strong></div><div className="strength-ring" style={{ '--progress': `${progress}%` }}><div><strong>{progress}%</strong><span>complete</span></div></div><p>{progress >= 100 ? 'Your profile details are complete.' : provider.applicationStatus === 'approved' ? 'Add optional details to build out your provider profile.' : 'Profile strength reflects the details you add. Required items are checked when you submit.'}</p><div className="aside-divider" /><div className="aside-next-title">APPLICATION CHECKLIST</div><ChecklistItem done={Boolean(provider.phone)} label="Contact details" /><ChecklistItem done={Boolean(provider.profilePhotoUrl || photoFile)} label="Profile photo" /><ChecklistItem done={provider.serviceCategories?.length > 0 && skills.length > 0 && provider.experience !== ''} label="Professional details" /><ChecklistItem done={Boolean(provider.serviceLocation?.address && provider.serviceLocation?.city && provider.serviceLocation?.state && provider.serviceLocation?.pincode)} label="Service location" /><ChecklistItem done={provider.documents?.some((doc) => doc.documentType === 'identity_verification') && provider.documents?.some((doc) => doc.documentType === 'address_proof')} label="Verification documents" /></div><div className="aside-card aside-secure"><span className="secure-shield"><ShieldCheck size={18} /></span><strong>Your information is safe</strong><p>Personal details and identity documents are protected and only shared with the review team.</p></div></aside></form>
  </>;
}
export default ProfilePage;
