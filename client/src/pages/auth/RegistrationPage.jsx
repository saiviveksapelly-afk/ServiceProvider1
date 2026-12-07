import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, Check, CheckCircle2, FileText, ImagePlus, LoaderCircle, LockKeyhole, MapPin, Plus, ShieldCheck, Upload, UserRound, XCircle } from 'lucide-react';
import api from '../../services/api.js';
import { Brand } from '../../components/shared/ProviderShared.jsx';
import { categories } from '../../constants/provider.js';
import { errorMessage } from '../../utils/portal.js';
import { useAuth } from '../../context/AuthContext.jsx';

const emptyForm = {
  name: '', email: '', password: '', phone: '', serviceCategories: [], skills: [], experience: '', bio: '',
  serviceLocation: { address: '', city: '', state: '', pincode: '' },
};
const fileLabels = {
  profilePhoto: ['Profile photo', 'A clear JPG, PNG, or WEBP image.'],
  identityDocument: ['Identity verification', 'Government issued photo ID. Required.'],
  addressProof: ['Address proof', 'A recent bill, statement, or lease. Required.'],
  additionalDocuments: ['Additional documents', 'Certifications or other supporting documents.'],
};

function RegistrationPage() {
  const { notify } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState({ profilePhoto: null, identityDocument: null, addressProof: null, additionalDocuments: [] });
  const [skillDraft, setSkillDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  const setField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const setLocation = (field) => (event) => setForm((current) => ({ ...current, serviceLocation: { ...current.serviceLocation, [field]: event.target.value } }));
  const toggleCategory = (category) => setForm((current) => ({
    ...current,
    serviceCategories: current.serviceCategories.includes(category)
      ? current.serviceCategories.filter((item) => item !== category)
      : [...current.serviceCategories, category],
  }));
  const addSkill = (event) => {
    event?.preventDefault();
    const skill = skillDraft.trim();
    if (skill && !form.skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setForm((current) => ({ ...current, skills: [...current.skills, skill] }));
    }
    setSkillDraft('');
  };
  const selectFile = (field, list) => (event) => {
    const selected = field === 'additionalDocuments' ? Array.from(event.target.files || []) : event.target.files?.[0] || null;
    const filesToCheck = Array.isArray(selected) ? selected : selected ? [selected] : [];
    const isPhoto = field === 'profilePhoto';
    const validTypes = isPhoto ? ['image/jpeg', 'image/png', 'image/webp'] : ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (filesToCheck.some((file) => file.size > 5 * 1024 * 1024 || !validTypes.includes(file.type))) {
      setError(isPhoto ? 'Profile photos must be JPG, PNG, or WEBP files under 5 MB.' : 'Documents must be JPG, PNG, WEBP, or PDF files under 5 MB.');
      event.target.value = '';
      return;
    }
    if (field === 'additionalDocuments' && filesToCheck.length > 5) {
      setError('You can add up to five additional documents.');
      event.target.value = '';
      return;
    }
    setError('');
    if (field === 'profilePhoto') {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoPreview(selected ? URL.createObjectURL(selected) : '');
    }
    setFiles((current) => ({ ...current, [field]: selected }));
  };
  const validate = () => {
    if (form.name.trim().length < 2) return 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Enter a valid email address.';
    if (form.password.length < 8) return 'Password must be at least 8 characters.';
    if (!files.profilePhoto) return 'Upload a profile photo.';
    if (!form.serviceCategories.length) return 'Choose at least one service category.';
    if (!files.identityDocument) return 'Upload your identity verification document.';
    if (!files.addressProof) return 'Upload your address proof document.';
    return '';
  };
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const validationError = validate();
    if (validationError) { setError(validationError); notify(validationError, 'error'); return; }
    setBusy(true);
    try {
      const body = new FormData();
      for (const field of ['name', 'email', 'password']) body.set(field, String(form[field]).trim());
      for (const field of ['phone', 'experience', 'bio']) if (String(form[field]).trim()) body.set(field, String(form[field]).trim());
      body.set('serviceCategories', JSON.stringify(form.serviceCategories));
      body.set('skills', JSON.stringify(form.skills));
      body.set('serviceLocation', JSON.stringify(form.serviceLocation));
      body.set('profilePhoto', files.profilePhoto);
      body.set('identityDocument', files.identityDocument);
      body.set('addressProof', files.addressProof);
      files.additionalDocuments.forEach((file) => body.append('additionalDocuments', file));
      await api.post('/auth/register', body);
      notify('Your application was submitted and is now under review.');
      setSubmittedEmail(form.email.trim());
    } catch (requestError) {
      const message = errorMessage(requestError); setError(message); notify(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (submittedEmail) return <main className="registration-success-page"><section className="registration-success-card"><span className="registration-success-icon"><CheckCircle2 size={30} /></span><span className="eyebrow">APPLICATION SUBMITTED</span><h1>Your profile is under review</h1><p>We’ve received your details and verification documents for <strong>{submittedEmail}</strong>. An administrator will review your application. We’ll notify you when a decision is made, and you can sign in after approval.</p><div className="registration-review-note"><ShieldCheck size={18} /><span>Your identity and address documents are private and visible only to authorized reviewers.</span></div><Link to="/login" className="button button-primary">Back to provider sign in<ArrowRight size={16} /></Link></section></main>;

  return <main className="registration-page">
    <section className="auth-story registration-story"><Brand /><div className="story-content"><span className="eyebrow eyebrow-light">THE SERVICE PROFESSIONAL NETWORK</span><h1>Get verified.<br /><em>Get discovered.</em></h1><p>Complete your provider application in one step. Our team will verify your profile before you can access the provider workspace.</p><div className="registration-trust"><span><ShieldCheck size={17} /></span><div><strong>Private, secure review</strong><small>Your verification documents are only shared with authorized reviewers.</small></div></div></div><div className="story-footer"><span>© 2025 Handy Pro Network</span><span>Provider application</span></div></section>
    <section className="registration-main"><div className="registration-topbar"><Brand /><span>Already applied? <Link to="/login">Sign in</Link></span></div><div className="registration-content"><header className="registration-heading"><span className="eyebrow">PROVIDER APPLICATION</span><h1>Create your provider account</h1><p>Complete your profile and upload your documents. Your application will be reviewed before you can sign in.</p></header>
      {error && <div className="inline-alert registration-alert" role="alert"><XCircle size={17} />{error}</div>}
      <form className="registration-form" onSubmit={submit} noValidate>
        <section className="registration-section"><div className="registration-section-heading"><span><UserRound size={17} /></span><div><h2>Personal information</h2><p>Your account and contact details</p></div></div><div className="registration-grid"><label className="field"><span>Full name <i>Required</i></span><input autoComplete="name" value={form.name} onChange={setField('name')} placeholder="e.g. Jordan Lee" required /></label><label className="field"><span>Email address <i>Required</i></span><input type="email" autoComplete="email" value={form.email} onChange={setField('email')} placeholder="you@example.com" required /></label><label className="field"><span>Password <i>Required</i></span><input type="password" autoComplete="new-password" minLength={8} value={form.password} onChange={setField('password')} placeholder="At least 8 characters" required /></label><label className="field"><span>Phone number</span><input type="tel" autoComplete="tel" value={form.phone} onChange={setField('phone')} placeholder="Your contact number" /></label><div className="registration-photo"><div className="registration-photo-preview">{photoPreview ? <img src={photoPreview} alt="Profile preview" /> : <UserRound size={28} />}</div><div><strong>{fileLabels.profilePhoto[0]} <i>Required</i></strong><small>{files.profilePhoto?.name || fileLabels.profilePhoto[1]}</small><label className="registration-file-button"><ImagePlus size={15} />{files.profilePhoto ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectFile('profilePhoto')} /></label></div></div></div></section>
        <section className="registration-section"><div className="registration-section-heading"><span><BriefcaseBusiness size={17} /></span><div><h2>Professional profile</h2><p>What services you offer and what you know</p></div></div><div className="field"><span className="field-label">Service categories <i>At least one required</i></span><div className="category-grid">{categories.map((category) => <button type="button" key={category} onClick={() => toggleCategory(category)} className={`category-option ${form.serviceCategories.includes(category) ? 'category-selected' : ''}`}><span className="category-check">{form.serviceCategories.includes(category) && <Check size={13} />}</span>{category}</button>)}</div></div><div className="field registration-skills"><span className="field-label">Skills <i>Optional</i></span><div className="registration-skill-entry"><input value={skillDraft} onChange={(event) => setSkillDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') addSkill(event); }} placeholder="e.g. faucet installation" /><button type="button" onClick={addSkill} aria-label="Add skill"><Plus size={16} />Add skill</button></div><div className="skill-tags">{form.skills.map((skill) => <span className="skill-tag" key={skill}>{skill}<button type="button" aria-label={`Remove ${skill}`} onClick={() => setForm((current) => ({ ...current, skills: current.skills.filter((item) => item !== skill) }))}>×</button></span>)}</div></div><div className="registration-grid"><label className="field"><span>Years of experience</span><input type="number" min="0" step="1" value={form.experience} onChange={setField('experience')} placeholder="e.g. 5" /></label><label className="field registration-bio"><span>Professional bio</span><textarea rows="4" maxLength={2000} value={form.bio} onChange={setField('bio')} placeholder="Describe your experience and the work you do." /></label></div></section>
        <section className="registration-section"><div className="registration-section-heading"><span><MapPin size={17} /></span><div><h2>Service location</h2><p>Where customers can request your services</p></div></div><div className="registration-grid"><label className="field registration-wide"><span>Street address</span><input autoComplete="street-address" value={form.serviceLocation.address} onChange={setLocation('address')} placeholder="Street and unit number" /></label><label className="field"><span>City</span><input autoComplete="address-level2" value={form.serviceLocation.city} onChange={setLocation('city')} /></label><label className="field"><span>State / region</span><input autoComplete="address-level1" value={form.serviceLocation.state} onChange={setLocation('state')} /></label><label className="field"><span>Postal code</span><input autoComplete="postal-code" value={form.serviceLocation.pincode} onChange={setLocation('pincode')} /></label></div></section>
        <section className="registration-section"><div className="registration-section-heading"><span><ShieldCheck size={17} /></span><div><h2>Verification documents</h2><p>Required to review your provider application</p></div></div><div className="registration-documents">{['identityDocument', 'addressProof', 'additionalDocuments'].map((field) => { const [title, description] = fileLabels[field]; const selectedFiles = Array.isArray(files[field]) ? files[field] : files[field] ? [files[field]] : []; return <div className="registration-document-row" key={field}><span className="registration-document-icon"><FileText size={18} /></span><div className="registration-document-info"><strong>{title}{field !== 'additionalDocuments' && <i>Required</i>}</strong><small>{description}</small>{selectedFiles.map((file) => <span className="registration-file-name" key={`${file.name}-${file.lastModified}`}>{file.name}</span>)}</div><label className="registration-file-button"><Upload size={15} />{selectedFiles.length ? 'Change file' : 'Choose file'}<input type="file" multiple={field === 'additionalDocuments'} accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={selectFile(field)} /></label></div>; })}</div><p className="registration-privacy"><LockKeyhole size={14} />Files must be JPG, PNG, WEBP, or PDF, up to 5 MB each. Documents are private to the review team.</p></section>
        <div className="registration-submit"><button type="submit" className="button button-primary button-wide" disabled={busy}>{busy ? <LoaderCircle className="spin" size={18} /> : <ShieldCheck size={17} />}Submit application for review<ArrowRight size={17} /></button><p>By submitting, you confirm the information is accurate and consent to verification.</p></div>
      </form>
    </div></section>
  </main>;
}
export default RegistrationPage;
