import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';

// Páginas
import HomePage            from './pages/HomePage.jsx';
import LoginPage           from './pages/LoginPage.jsx';
import RegisterPage        from './pages/RegisterPage.jsx';
import RoleSelectPage      from './pages/RoleSelectPage.jsx';
import WorkerProfilePage   from './pages/WorkerProfilePage.jsx';
import ClientProfilePage   from './pages/ClientProfilePage.jsx';
import SearchWorkersPage   from './pages/SearchWorkersPage.jsx';
import SearchJobsPage      from './pages/SearchJobsPage.jsx';
import PublishJobPage      from './pages/PublishJobPage.jsx';
import ClientDashboardPage from './pages/ClientDashboardPage.jsx';
import WorkerMyProfilePage from './pages/WorkerMyProfilePage.jsx';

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
    <Routes>
      {/* Públicas */}
      <Route path="/"                  element={<HomePage />} />
      <Route path="/login"             element={<LoginPage />} />
      <Route path="/registro"          element={<RegisterPage />} />
      <Route path="/registro/rol"      element={<RoleSelectPage />} />
      <Route path="/trabajador/:id"    element={<WorkerProfilePage />} />
      <Route path="/buscar-trabajadores" element={<SearchWorkersPage />} />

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

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
