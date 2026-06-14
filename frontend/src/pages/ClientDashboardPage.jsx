import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import styles from './ClientDashboardPage.module.css';

function Stars({ value=0 }) {
  const numValue = Number(value) || 0;
  return <span className="stars">{[1,2,3,4,5].map(i=><span key={i} style={{opacity:i<=Math.round(numValue)?1:0.25}}>★</span>)}</span>;
}

const ESTADO_LABEL = {
  activa: { label:'Abierta', cls:'badge-success' },
  en_proceso: { label:'En Proceso', cls:'badge-warning' },
  finalizada: { label:'Finalizada', cls:'badge-gray' },
  cancelada:  { label:'Cancelada', cls:'badge-danger' },
};

export default function ClientDashboardPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState('inicio');

  useEffect(() => {
    api.get('/users/client/dashboard', token)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  const menuItems = [
    { id:'inicio',        icon:'🏠', label:'Inicio' },
    { id:'solicitudes',   icon:'📋', label:'Mis Solicitudes' },
    { id:'postulaciones', icon:'👷', label:'Postulaciones' },
    { id:'favoritos',     icon:'❤️', label:'Favoritos' },
    { id:'historial',     icon:'🕐', label:'Historial' },
    { id:'perfil',        icon:'👤', label:'Información Personal' },
    { id:'resenas',       icon:'⭐', label:'Reseñas' },
    { id:'verificacion',  icon:'🛡️', label:'Verificación' },
    { id:'config',        icon:'⚙️', label:'Configuración' },
  ];

  if (loading) return <><Navbar /><div className="spinner" /></>;

  const { perfil={}, stats={}, solicitudesRecientes=[], postulacionesRecientes=[], favoritos=[], resenasPendientes=[] } = data || {};

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.layout}>

        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarMenu}>
            {menuItems.map(item => (
              <button key={item.id}
                className={`${styles.menuItem} ${activeMenu===item.id?styles.menuItemActive:''}`}
                onClick={() => setActiveMenu(item.id)}>
                <span>{item.icon}</span> {item.label}
              </button>
            ))}
          </div>
          <div className={styles.helpCard}>
            <p>¿Necesitas ayuda?</p>
            <small>Visita nuestro Centro de Ayuda</small>
            <button className="btn btn-primary btn-sm" style={{marginTop:'var(--space-3)',width:'100%'}}>
              Ir al Centro de Ayuda
            </button>
          </div>
        </aside>

        {/* Contenido */}
        <main className={styles.main}>
          {/* Header */}
          <div className={styles.pageHeader}>
            <div>
              <h1 className={styles.greeting}>¡Hola, {perfil.nombre?.split(' ')[0] || user?.nombre}! 👋</h1>
              <p className={styles.greetingSub}>Aquí tienes un resumen de tu actividad en Chambita.</p>
            </div>
            <div className={styles.headerActions}>
              <button className={styles.notifBtn}>🔔 <span className={styles.notifBadge}>3</span></button>
              <div className={styles.userChip}>
                <div className={`avatar avatar-md ${styles.userAvatar}`}>
                  {perfil.nombre?.[0] || user?.nombre?.[0]}
                </div>
                <div>
                  <strong>{perfil.nombre || user?.nombre}</strong>
                  <span>Cliente</span>
                </div>
              </div>
              <Link to="/cliente/publicar" className="btn btn-primary btn-sm">+ Publicar Nueva Chamba</Link>
            </div>
          </div>

          {/* Stats */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>📋</span>
              <div>
                <strong className={styles.statNum}>{stats.activas || 0}</strong>
                <span>Solicitudes Activas</span>
                <Link to="#" className={styles.statLink}>Ver todas →</Link>
              </div>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>⏳</span>
              <div>
                <strong className={styles.statNum}>{stats.enProceso || 0}</strong>
                <span>En Proceso</span>
                <Link to="#" className={styles.statLink}>Ver todas →</Link>
              </div>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>✅</span>
              <div>
                <strong className={styles.statNum}>{stats.finalizadas || 0}</strong>
                <span>Finalizadas</span>
                <Link to="#" className={styles.statLink}>Ver historial →</Link>
              </div>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>⭐</span>
              <div>
                <strong className={styles.statNum}>{Number(perfil.calificacion_promedio||0).toFixed(1)}</strong>
                <Stars value={perfil.calificacion_promedio||0} />
                <span>Calificación como Contratante</span>
              </div>
            </div>
            <div className={`${styles.statCard} ${styles.statVerif}`}>
              <span className={styles.statIcon}>🛡️</span>
              <div>
                <span className="badge badge-success">Verificado</span>
                <span>Cliente Confiable</span>
              </div>
            </div>
          </div>

          {/* Grid principal */}
          <div className={styles.mainGrid}>

            {/* Solicitudes recientes */}
            <div className={styles.gridCard}>
              <div className={styles.cardHeader}>
                <h2>Mis Solicitudes Recientes</h2>
                <Link to="#" className={styles.seeAll}>Ver todas</Link>
              </div>
              <div className={styles.solicList}>
                {solicitudesRecientes.length > 0 ? solicitudesRecientes.map(s => {
                  const estado = ESTADO_LABEL[s.estado] || { label: s.estado, cls:'badge-gray' };
                  return (
                    <div key={s.id} className={styles.solicItem}>
                      <div className={styles.solicInfo}>
                        <strong>"{s.titulo}"</strong>
                        <div className={styles.solicMeta}>
                          <span className={`badge ${estado.cls}`}>{estado.label}</span>
                          {s.postulaciones > 0 && (
                            <span className="badge badge-primary">✅ {s.postulaciones} postulaciones</span>
                          )}
                        </div>
                      </div>
                      <div className={styles.solicRight}>
                        {s.presupuesto_min && <strong>${s.presupuesto_min.toLocaleString()}</strong>}
                        <button className="btn btn-outline btn-sm">Gestionar →</button>
                      </div>
                    </div>
                  );
                }) : (
                  <p className={styles.empty}>No tienes solicitudes activas. <Link to="/cliente/publicar">Publica una chamba →</Link></p>
                )}
              </div>
            </div>

            {/* Postulaciones recientes */}
            <div className={styles.gridCard}>
              <div className={styles.cardHeader}>
                <h2>Postulaciones Recientes</h2>
                <Link to="#" className={styles.seeAll}>Ver todas las postulaciones (8) →</Link>
              </div>
              {postulacionesRecientes.length > 0 ? (
                <>
                  <p className={styles.postulJob}><span className="badge badge-success">Activa</span> {postulacionesRecientes[0]?.job_titulo}</p>
                  <div className={styles.postulList}>
                    {postulacionesRecientes.slice(0,3).map(p => (
                      <div key={p.id} className={styles.postulItem}>
                        <div className={`avatar avatar-md ${styles.postulAvatar}`}>{p.worker_nombre?.[0]}</div>
                        <div className={styles.postulInfo}>
                          <strong>{p.worker_nombre}</strong>
                          <span>{p.categoria} • {p.trabajos_completados} trabajos</span>
                          <Stars value={p.calificacion_promedio} />
                          <span>{Number(p.calificacion_promedio||0).toFixed(1)}</span>
                        </div>
                        <div className={styles.postulActions}>
                          <button className="btn btn-ghost btn-sm">Ver Perfil</button>
                          <button className="btn btn-primary btn-sm">Aceptar</button>
                          <button className="btn btn-danger btn-sm">Rechazar</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className={styles.empty}>No hay postulaciones recientes.</p>
              )}
            </div>

          </div>

          {/* Segunda fila */}
          <div className={styles.bottomGrid}>

            {/* Favoritos */}
            <div className={styles.gridCard}>
              <div className={styles.cardHeader}>
                <h2>Mis Trabajadores Favoritos</h2>
                <Link to="#" className={styles.seeAll}>Ver todos</Link>
              </div>
              {favoritos.length > 0 ? favoritos.map(f => (
                <div key={f.id} className={styles.favItem}>
                  <span>❤️</span>
                  <div className={`avatar avatar-sm ${styles.favAvatar}`}>{f.nombre?.[0]}</div>
                  <div className={styles.favInfo}>
                    <strong>{f.nombre}</strong>
                    <span>{f.categoria}</span>
                    <Stars value={f.calificacion_promedio} />
                    <span>{Number(f.calificacion_promedio||0).toFixed(1)}</span>
                  </div>
                  <button className="btn btn-primary btn-sm">Contactar</button>
                </div>
              )) : (
                <p className={styles.empty}>Guarda trabajadores de confianza aquí.</p>
              )}
            </div>

            {/* Reseñas pendientes */}
            <div className={styles.gridCard}>
              <div className={styles.cardHeader}>
                <h2>Reseñas Pendientes</h2>
                <Link to="#" className={styles.seeAll}>Ver todas</Link>
              </div>
              {resenasPendientes.length > 0 ? resenasPendientes.map(r => (
                <div key={r.job_id} className={styles.resenaItem}>
                  <div className={`avatar avatar-sm ${styles.favAvatar}`}>{r.worker_nombre?.[0]}</div>
                  <div className={styles.favInfo}>
                    <strong>{r.job_titulo}</strong>
                    <span>Con {r.worker_nombre}</span>
                    <span className={styles.resenaDate}>Finalizado recientemente</span>
                  </div>
                  <div className={styles.starsPlaceholder}>
                    {[1,2,3,4,5].map(i => <span key={i} style={{color:'var(--color-gray-300)',fontSize:'1.1rem'}}>★</span>)}
                  </div>
                  <button className="btn btn-outline btn-sm">Calificar</button>
                </div>
              )) : (
                <p className={styles.empty}>¡Al día! No tienes reseñas pendientes.</p>
              )}
            </div>

            {/* Mi información */}
            <div className={styles.gridCard}>
              <div className={styles.cardHeader}>
                <h2>Mi Información</h2>
                <button className={styles.seeAll}>Editar</button>
              </div>
              <div className={styles.infoCard}>
                <div className={`avatar avatar-xl ${styles.infoAvatar}`}>{perfil.nombre?.[0] || user?.nombre?.[0]}</div>
                <strong>{perfil.nombre || user?.nombre}</strong>
                <span className={styles.memberSince}>Cliente desde Ene 2024</span>
                {perfil.telefono && (
                  <div className={styles.infoRow}><span>📞</span> <span>{perfil.telefono}</span> <span className="badge badge-success">Verificado</span></div>
                )}
                {user?.email && (
                  <div className={styles.infoRow}><span>✉️</span> <span>{user.email}</span></div>
                )}
                {perfil.colonia && (
                  <div className={styles.infoRow}><span>📍</span> <span>{perfil.colonia}</span></div>
                )}
                <button className={styles.changePwd}>✏️ Cambiar Contraseña</button>
              </div>
            </div>

          </div>

          {/* Verificación */}
          <div className={`${styles.gridCard} ${styles.verifCard}`}>
            <div className={styles.verifLeft}>
              <span className={styles.verifIcon}>📷</span>
              <div>
                <strong>Verificación de Identidad</strong>
                <p>Sube tu INE para obtener el sello de Cliente Confiable y generar más confianza.</p>
                <span className="badge badge-success">Verificado</span>
                <span className={styles.verifDate}>INE Subida: 15 Ene 2024</span>
              </div>
            </div>
            <div className={styles.verifRight}>
              <button className="btn btn-outline btn-sm">Ver Documento</button>
              <div className={styles.verifSafe}>
                <span>🛡️</span>
                <span><strong>Tu información está segura</strong><br />Solo el equipo de Chambita puede ver tus documentos.</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
