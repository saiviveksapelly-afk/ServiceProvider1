import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LoaderCircle, LockKeyhole, ShieldCheck, UserRound, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Brand } from '../../components/shared/ProviderShared.jsx';
import { errorMessage } from '../../utils/portal.js';

function AuthPage({ mode }) {
  const isAdmin = mode === 'adminLogin';
  const { authenticate, notify } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const setField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError('Enter a valid email address.');
    if (!form.password) return setError('Enter your password.');
    setBusy(true);
    try {
      const authenticatedProvider = await authenticate(form.email.trim(), form.password, isAdmin ? 'admin' : 'provider');
      notify('Welcome back.');
      const destination = isAdmin
        ? '/admin/dashboard'
        : authenticatedProvider?.applicationStatus === 'rejected'
          ? '/application-status'
          : '/dashboard';
      navigate(location.state?.from?.pathname || destination, { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return <main className="auth-page">
    <section className="auth-story"><Brand /><div className="story-content"><span className="eyebrow eyebrow-light">{isAdmin ? 'SERVICE PROVIDER PORTAL · ADMIN' : 'THE SERVICE PROFESSIONAL NETWORK'}</span><h1>{isAdmin ? <>Better service,<br /><em>better supported.</em></> : <>Good work deserves<br /><em>better opportunities.</em></>}</h1><p>{isAdmin ? 'Review applications, verify professional details, and help great providers get started.' : 'Build a trusted profile, share your expertise, and connect with people who value great work.'}</p><div className="story-proof"><div className="proof-avatars"><span>JM</span><span>AR</span><span>SK</span></div><div><div className="proof-stars">?????</div><small>{isAdmin ? 'A clearer view of every application' : 'Built for independent professionals'}</small></div></div></div><div className="story-footer"><span>© 2025 Handy Pro Network</span><span>Secure {isAdmin ? 'admin' : 'provider'} access</span></div></section>
    <section className="auth-form-side"><div className="auth-mobile-brand"><Brand /></div><div className="auth-card"><div className="auth-heading"><div className="auth-symbol">{isAdmin ? <ShieldCheck size={21} /> : <UserRound size={21} />}</div><span className="eyebrow">{isAdmin ? 'ADMINISTRATION' : 'PROVIDER PORTAL'}</span><h2>{isAdmin ? 'Admin sign in' : 'Welcome back'}</h2><p>{isAdmin ? 'Sign in with an administrator account to review applications.' : 'Sign in to view your application and provider workspace.'}</p></div>{error && <div className="inline-alert" role="alert"><XCircle size={17} />{error}</div>}<form onSubmit={submit} className="auth-form" noValidate>
      <label className="field"><span>Email address</span><input type="email" autoComplete="email" value={form.email} onChange={setField('email')} placeholder="you@example.com" required /></label>
      <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={form.password} onChange={setField('password')} placeholder="Your password" required /></label>
      {!isAdmin && <p className="form-note"><LockKeyhole size={14} /> Pending applications can sign in after an administrator approves them.</p>}
      <button className="button button-primary button-wide" disabled={busy}>{busy && <LoaderCircle className="spin" size={18} />}Sign in<ArrowRight size={17} /></button>
    </form><div className="auth-switch">{isAdmin ? <>Provider? <Link to="/login">Provider sign in</Link></> : <>New to Handy Pro? <Link to="/register">Create a provider account</Link></>}</div></div><div className="auth-legal">By continuing, you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.</div></section>
  </main>;
}
export default AuthPage;
