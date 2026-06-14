import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <header className={styles.navbar}>
      <div className={styles.inner}>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoIcon}>🏠</span>
          <span className={styles.logoText}>
            <span className={styles.mis}>Mis</span>
            <span className={styles.chambitas}>Chambitas</span>
          </span>
        </Link>

        <nav className={styles.nav}>
          <Link to="/" className={styles.navLink}>Inicio</Link>
          <Link to="/buscar-trabajadores" className={styles.navLink}>Buscar trabajadores</Link>
          {user?.rol === 'trabajador' && (
            <Link to="/buscar-trabajos" className={styles.navLink}>Buscar trabajos</Link>
          )}
        </nav>

        <div className={styles.actions}>
          {user ? (
            <>
              {user.rol === 'cliente' && (
                <Link to="/cliente/dashboard" className="btn btn-ghost btn-sm">{user.nombre}</Link>
              )}
              {user.rol === 'trabajador' && (
                <Link to="/trabajador/perfil" className="btn btn-ghost btn-sm">{user.nombre}</Link>
              )}
              <button onClick={handleLogout} className="btn btn-outline btn-sm">Salir</button>
            </>
          ) : (
            <>
              <Link to="/login"    className="btn btn-ghost btn-sm">Iniciar Sesión</Link>
              <Link to="/registro/rol" className="btn btn-primary btn-sm">Registro</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
