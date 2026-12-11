import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import styles from './MobileTabBar.module.css';

// Rutas de pantalla completa donde la barra inferior estorba.
const HIDDEN_PATHS = ['/login', '/registro', '/registro/rol', '/recuperar'];

export default function MobileTabBar() {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  if (HIDDEN_PATHS.includes(pathname)) return null;

  let tabs;
  if (!user) {
    tabs = [
      { icon: '🏠', label: 'Inicio', to: '/' },
      { icon: '👥', label: 'Trabajadores', to: '/buscar-trabajadores' },
      { icon: '🔑', label: 'Entrar', to: '/login' },
    ];
  } else if (user.rol === 'cliente') {
    tabs = [
      { icon: '🏠', label: 'Inicio', to: '/' },
      { icon: '🔍', label: 'Buscar', to: '/buscar-trabajadores' },
      { icon: '➕', label: 'Publicar', to: '/cliente/publicar', fab: true },
      { icon: '❤️', label: 'Favoritos', to: '/cliente/dashboard?seccion=favoritos' },
      { icon: '📊', label: 'Panel', to: '/cliente/dashboard' },
    ];
  } else if (user.rol === 'admin') {
    tabs = [
      { icon: '🏠', label: 'Inicio', to: '/' },
      { icon: '👥', label: 'Trabajadores', to: '/buscar-trabajadores' },
      { icon: '🛡️', label: 'Admin', to: '/admin' },
    ];
  } else {
    tabs = [
      { icon: '🏠', label: 'Inicio', to: '/' },
      { icon: '🔍', label: 'Chambas', to: '/buscar-trabajos' },
      { icon: '📨', label: 'Postulaciones', to: '/trabajador/perfil?seccion=postulaciones' },
      { icon: '👤', label: 'Perfil', to: '/trabajador/perfil' },
    ];
  }

  const isActive = (to) => {
    const [path, qs] = to.split('?');
    if (pathname !== path) return false;
    const currentSec = new URLSearchParams(search).get('seccion');
    const targetSec = new URLSearchParams(qs || '').get('seccion');
    if (path === '/trabajador/perfil') {
      return (targetSec === 'postulaciones') === (currentSec === 'postulaciones');
    }
    if (path === '/cliente/dashboard') {
      return (targetSec === 'favoritos') === (currentSec === 'favoritos');
    }
    return true;
  };

  return (
    <nav className={styles.tabbar} aria-label="Navegación principal">
      {tabs.map(t => {
        const active = isActive(t.to);

        if (t.fab) {
          return (
            <button
              type="button"
              key={t.label}
              className={styles.fabTab}
              aria-label={t.label}
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(t.to)}
            >
              <span className={`${styles.fab} ${active ? styles.fabActive : ''}`} aria-hidden="true">{t.icon}</span>
              <span className={styles.fabLabel}>{t.label}</span>
            </button>
          );
        }

        return (
          <button
            type="button"
            key={t.label}
            className={`${styles.tab} ${active ? styles.active : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => navigate(t.to)}
          >
            <span className={styles.iconPill}>
              <span className={styles.icon} aria-hidden="true">{t.icon}</span>
            </span>
            <span className={styles.label}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
