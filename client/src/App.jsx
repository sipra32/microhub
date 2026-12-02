import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DiscoverPage from './pages/DiscoverPage.jsx';
import WarehouseDetailPage from './pages/WarehouseDetailPage.jsx';
import OwnerDashboardPage from './pages/OwnerDashboardPage.jsx';
import WarehouseFormPage from './pages/WarehouseFormPage.jsx';
import BusinessDashboardPage from './pages/BusinessDashboardPage.jsx';
import BookingsPage from './pages/BookingsPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/login" element={<Navigate to="/auth" replace />} />
            <Route path="/register" element={<Navigate to="/auth?mode=register" replace />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/warehouses/:id" element={<WarehouseDetailPage />} />

            <Route
              path="/owner/dashboard"
              element={
                <ProtectedRoute roles={['store_owner', 'admin']}>
                  <OwnerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/listings/new"
              element={
                <ProtectedRoute roles={['store_owner', 'admin']}>
                  <WarehouseFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/listings/:id/edit"
              element={
                <ProtectedRoute roles={['store_owner', 'admin']}>
                  <WarehouseFormPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/business/dashboard"
              element={
                <ProtectedRoute roles={['business', 'admin']}>
                  <BusinessDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/bookings"
              element={
                <ProtectedRoute roles={['store_owner', 'business', 'admin']}>
                  <BookingsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </BrowserRouter>
    </AuthProvider>
  );
}
