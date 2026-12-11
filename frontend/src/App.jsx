import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import MobileTabBar from './components/layout/MobileTabBar.jsx';
import InstallAppBanner from './components/layout/InstallAppBanner.jsx';
import AiChatWidget from './components/chat/AiChatWidget.jsx';

// Páginas
import HomePage            from './pages/HomePage.jsx';
import LoginPage           from './pages/LoginPage.jsx';
import RegisterPage        from './pages/RegisterPage.jsx';
import ForgotPasswordPage  from './pages/ForgotPasswordPage.jsx';
import RoleSelectPage      from './pages/RoleSelectPage.jsx';
import WorkerProfilePage   from './pages/WorkerProfilePage.jsx';
import ClientProfilePage   from './pages/ClientProfilePage.jsx';
import SearchWorkersPage   from './pages/SearchWorkersPage.jsx';
import SearchJobsPage      from './pages/SearchJobsPage.jsx';
import PublishJobPage      from './pages/PublishJobPage.jsx';
import ClientDashboardPage from './pages/ClientDashboardPage.jsx';
import WorkerMyProfilePage from './pages/WorkerMyProfilePage.jsx';
import JobDetailPage       from './pages/JobDetailPage.jsx';
import AdminDashboardPage  from './pages/AdminDashboardPage.jsx';

// Guards
function PrivateRoute({ children, requiredRole }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner" />;
  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.rol !== requiredRole) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
    <Routes>
      {/* Públicas */}
      <Route path="/"                  element={<HomePage />} />
      <Route path="/login"             element={<LoginPage />} />
      <Route path="/registro"          element={<RegisterPage />} />
      <Route path="/recuperar"         element={<ForgotPasswordPage />} />
      <Route path="/registro/rol"      element={<RoleSelectPage />} />
      <Route path="/trabajador/:id"    element={<WorkerProfilePage />} />
      <Route path="/buscar-trabajadores" element={<SearchWorkersPage />} />

      {/* Detalle / gestión de chamba (requiere sesión) */}
      <Route path="/trabajo/:id"       element={
        <PrivateRoute><JobDetailPage /></PrivateRoute>
      } />

      {/* Solo trabajadores */}
      <Route path="/buscar-trabajos"   element={
        <PrivateRoute requiredRole="trabajador"><SearchJobsPage /></PrivateRoute>
      } />
      <Route path="/trabajador/perfil" element={
        <PrivateRoute requiredRole="trabajador"><WorkerMyProfilePage /></PrivateRoute>
      } />

      {/* Solo clientes */}
      <Route path="/cliente/dashboard" element={
        <PrivateRoute requiredRole="cliente"><ClientDashboardPage /></PrivateRoute>
      } />
      <Route path="/cliente/publicar"  element={
        <PrivateRoute requiredRole="cliente"><PublishJobPage /></PrivateRoute>
      } />
      <Route path="/cliente/:id"       element={
        <PrivateRoute><ClientProfilePage /></PrivateRoute>
      } />

      {/* Solo administrador */}
      <Route path="/admin" element={
        <PrivateRoute requiredRole="admin"><AdminDashboardPage /></PrivateRoute>
      } />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <InstallAppBanner />
    <AiChatWidget />
    <MobileTabBar />
    </>
  );
}
