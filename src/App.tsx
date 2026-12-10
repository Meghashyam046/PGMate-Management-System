import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { RoomsPage } from './pages/owner/RoomsPage';
import { TenantsPage } from './pages/owner/TenantsPage';
import { OwnerComplaintsPage } from './pages/owner/OwnerComplaintsPage';
import { OwnerNoticesPage } from './pages/owner/OwnerNoticesPage';
import { TenantDashboardPage } from './pages/tenant/TenantDashboardPage';
import { TenantRoomPage } from './pages/tenant/TenantRoomPage';
import { TenantComplaintsPage } from './pages/tenant/TenantComplaintsPage';
import { TenantNoticesPage } from './pages/tenant/TenantNoticesPage';
import { ProfilePage } from './pages/shared/ProfilePage';
import { GalleryPage } from './pages/shared/GalleryPage';
import { MenuPage } from './pages/shared/MenuPage';
import { PaymentsPage } from './pages/shared/PaymentsPage';
import { LocationPage } from './pages/shared/LocationPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['owner']} />}>
            <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
            <Route path="/owner/rooms" element={<RoomsPage />} />
            <Route path="/owner/tenants" element={<TenantsPage />} />
            <Route path="/owner/payments" element={<PaymentsPage />} />
            <Route path="/owner/complaints" element={<OwnerComplaintsPage />} />
            <Route path="/owner/notices" element={<OwnerNoticesPage />} />
            <Route path="/owner/menu" element={<MenuPage />} />
            <Route path="/owner/gallery" element={<GalleryPage />} />
            <Route path="/owner/location" element={<LocationPage />} />
            <Route path="/owner/profile" element={<ProfilePage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['tenant']} />}>
            <Route path="/tenant/dashboard" element={<TenantDashboardPage />} />
            <Route path="/tenant/room" element={<TenantRoomPage />} />
            <Route path="/tenant/payments" element={<PaymentsPage />} />
            <Route path="/tenant/complaints" element={<TenantComplaintsPage />} />
            <Route path="/tenant/notices" element={<TenantNoticesPage />} />
            <Route path="/tenant/menu" element={<MenuPage />} />
            <Route path="/tenant/gallery" element={<GalleryPage />} />
            <Route path="/tenant/location" element={<LocationPage />} />
            <Route path="/tenant/profile" element={<ProfilePage />} />
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
