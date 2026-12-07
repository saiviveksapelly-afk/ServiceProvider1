import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { RequireAdmin, RequireApprovedProvider, RequireProvider, PublicOnly } from './components/RouteGuards.jsx';
import AuthPage from './pages/auth/AuthPage.jsx';
import RegistrationPage from './pages/auth/RegistrationPage.jsx';
import PortalLayout from './layouts/PortalLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import DashboardPage from './pages/provider/DashboardPage.jsx';
import ProfilePage from './pages/provider/ProfilePage.jsx';
import StatusPage from './pages/provider/StatusPage.jsx';
import AdminDashboardPage from './pages/admin/DashboardPage.jsx';
import AdminProvidersPage from './pages/admin/ProvidersPage.jsx';
import AdminProviderReviewPage from './pages/admin/ProviderReviewPage.jsx';

export default function App() {
 return <AuthProvider><Routes>
  <Route element={<PublicOnly />}><Route path="/login" element={<AuthPage mode="login" />} /><Route path="/register" element={<RegistrationPage />} /><Route path="/admin/login" element={<AuthPage mode="adminLogin" />} /></Route>
  <Route element={<RequireProvider />}><Route element={<PortalLayout />}>
   <Route element={<RequireApprovedProvider />}><Route path="/dashboard" element={<DashboardPage />} /></Route>
   <Route path="/profile/complete" element={<ProfilePage mode="complete" />} />
   <Route path="/profile/edit" element={<ProfilePage mode="edit" />} />
   <Route path="/application-status" element={<StatusPage />} />
  </Route></Route>
  <Route element={<RequireAdmin />}><Route element={<AdminLayout />}>
   <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
   <Route path="/admin/providers" element={<AdminProvidersPage />} />
   <Route path="/admin/providers/:id" element={<AdminProviderReviewPage />} />
  </Route></Route>
  <Route path="*" element={<Navigate to="/dashboard" replace />} />
 </Routes></AuthProvider>;
}
