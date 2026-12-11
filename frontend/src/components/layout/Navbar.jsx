import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  // Oculta la barra al desplazarse hacia abajo y la revela al subir (solo afecta
  // visualmente en móvil; en escritorio el CSS ignora la clase). Más contenido visible.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 80 && y > lastY.current) setHidden(true);
      else if (y < lastY.current) setHidden(false);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <header className={`${styles.navbar} ${hidden ? styles.navHidden : ''}`}>
      <div className={styles.inner}>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoIcon}>🏠</span>
          <span className={styles.logoText}>
            <span className={styles.mis}>Mis</span>
            <span className={styles.chambitas}>Chambitas</span>
          </span>
        </Link>

        {/* Navegación de escritorio */}
        <nav className={styles.nav}>
          <Link to="/" className={styles.navLink}>Inicio</Link>
          <Link to="/buscar-trabajadores" className={styles.navLink}>Buscar trabajadores</Link>
          {user?.rol === 'trabajador' && (
            <Link to="/buscar-trabajos" className={styles.navLink}>Buscar trabajos</Link>
          )}
        </nav>

        {/* Acciones de escritorio */}
        <div className={styles.actions}>
          {user ? (
            <>
              {user.rol === 'cliente' && (
                <Link to="/cliente/dashboard" className="btn btn-ghost btn-sm">{user.nombre}</Link>
              )}
              {user.rol === 'trabajador' && (
                <Link to="/trabajador/perfil" className="btn btn-ghost btn-sm">{user.nombre}</Link>
              )}
              {user.rol === 'admin' && (
                <Link to="/admin" className="btn btn-ghost btn-sm">🛡️ Admin ({user.nombre.split(' ')[0]})</Link>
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

        {/* Acción compacta de celular (la navegación va en la barra inferior) */}
        <div className={styles.mobileAction}>
          {user ? (
            <button onClick={handleLogout} className="btn btn-outline btn-sm">Salir</button>
          ) : (
            <Link to="/registro/rol" className="btn btn-primary btn-sm">Registro</Link>
          )}
        </div>
      </div>
    </header>
  );
}
