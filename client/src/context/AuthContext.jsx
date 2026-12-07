import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import api from '../services/api.js';
import { errorMessage } from '../utils/portal.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [provider, setProvider] = useState(null);
  const [checking, setChecking] = useState(true);
  const [toast, setToast] = useState(null);

  const refreshProvider = async () => {
    const { data } = await api.get('/providers/me');
    setProvider(data.data.provider);
    return data.data.provider;
  };

  useEffect(() => {
    let active = true;
    api.get('/auth/me').then(async ({ data }) => {
      if (!['provider', 'admin'].includes(data.data.user.role)) throw new Error('This account cannot access the portal.');
      if (!active) return;
      setUser(data.data.user);
      if (data.data.user.role === 'provider') {
        const response = await api.get('/providers/me');
        if (active) setProvider(response.data.data.provider);
      }
    }).catch((error) => {
      if (active) {
        setUser(null); setProvider(null);
        if (error?.response?.status !== 401) notify(errorMessage(error), 'error');
      }
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (user?.role !== 'provider') return undefined;
    let active = true;
    const syncProvider = () => api.get('/providers/me').then(({ data }) => {
      if (active) setProvider(data.data.provider);
    }).catch(() => {});
    const timer = window.setInterval(syncProvider, 15000);
    window.addEventListener('focus', syncProvider);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', syncProvider); };
  }, [user?.role]);

  const authenticate = async (email, password, expectedRole = 'provider') => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.data.user.role !== expectedRole) {
      await api.post('/auth/logout');
      throw new Error(expectedRole === 'admin' ? 'This account does not have admin access.' : 'This portal is for service providers.');
    }
    setUser(data.data.user);
    if (expectedRole === 'provider') {
      const response = await api.get('/providers/me');
      const authenticatedProvider = response.data.data.provider;
      setProvider(authenticatedProvider);
      return authenticatedProvider;
    } else setProvider(null);
    return null;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } finally { setUser(null); setProvider(null); }
  };

  const notify = (message, type = 'success') => {
    const key = Date.now(); setToast({ message, type, key });
    window.setTimeout(() => setToast((current) => current?.key === key ? null : current), 4200);
  };

  const [adminRefreshVersion, setAdminRefreshVersion] = useState(0);
  const refreshAdminViews = () => setAdminRefreshVersion((version) => version + 1);
  const value = useMemo(() => ({ user, provider, checking, authenticate, logout, refreshProvider, notify, adminRefreshVersion, refreshAdminViews }), [user, provider, checking, adminRefreshVersion]);
  return <AuthContext.Provider value={value}>{children}{toast && <Toast toast={toast} onClose={() => setToast(null)} />}</AuthContext.Provider>;
}

function Toast({ toast, onClose }) {
  return <div className={`toast toast-${toast.type}`} role="status"><span className="toast-mark">{toast.type === 'error' ? <XCircle size={17} /> : <CheckCircle2 size={17} />}</span><span>{toast.message}</span><button onClick={onClose} aria-label="Dismiss notification"><X size={16} /></button></div>;
}
export { AuthProvider };
