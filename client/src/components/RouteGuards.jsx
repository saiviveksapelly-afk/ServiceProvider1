import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LoadingScreen } from './shared/ProviderShared.jsx';

function RequireProvider() {
  const { user, checking } = useAuth(); const location = useLocation();
  if (checking) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (user.role !== 'provider') return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireAdmin() {
  const { user, checking } = useAuth(); const location = useLocation();
  if (checking) return <LoadingScreen />;
  if (!user) return <Navigate to="/admin/login" state={{ from: location }} replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function RequireApprovedProvider() {
  const { provider } = useAuth();
  if (['pending', 'rejected'].includes(provider?.applicationStatus)) return <Navigate to="/application-status" replace />;
  if (provider?.applicationStatus === 'draft') return <Navigate to="/profile/complete" replace />;
  return <Outlet />;
}

function PublicOnly() {
  const { user, provider, checking } = useAuth();
  if (checking) return <LoadingScreen />;
  const destination = user?.role === 'admin' ? '/admin/dashboard' : provider?.applicationStatus === 'rejected' ? '/application-status' : '/dashboard';
  return user ? <Navigate to={destination} replace /> : <Outlet />;
}
export { RequireProvider, RequireApprovedProvider, RequireAdmin, PublicOnly };
