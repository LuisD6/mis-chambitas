import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import api from '../services/api.js';
import styles from './WorkerProfilePage.module.css';

function Stars({ value = 0, size = 'md' }) {
  const sz = size === 'sm' ? '0.85rem' : '1rem';
  const numValue = Number(value) || 0;
  return (
    <span className="stars" style={{ fontSize: sz }}>
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ opacity: i <= Math.round(numValue) ? 1 : 0.25 }}>★</span>
      ))}
    </span>
  );
}

export default function WorkerProfilePage() {
  const { id } = useParams();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    api.get(`/workers/${id}`)
      .then(setWorker)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <><Navbar /><div className="spinner" /></>;
  if (error)   return <><Navbar /><p style={{padding:'2rem',color:'red'}}>{error}</p></>;
  if (!worker) return null;

  const {
    nombre, avatar_url, categoria, nivel_verificacion,
    municipio, colonia, disponible, calificacion_promedio,
    total_resenas, anios_experiencia, trabajos_completados,
    descripcion, especialidades, precio_visita, precio_hora,
    evidencias = [], resenas = []
  } = worker;

  const verificado = nivel_verificacion === 'verificado';

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.topBar}>
        <div className="container" style={{display:'flex',gap:'var(--space-4)'}}>
          <button className={styles.backBtn} onClick={() => history.back()}>← Buscar</button>
          <button className={styles.shareBtn}>Compartir</button>
        </div>
      </div>

      <div className="container">
        <div className={styles.layout}>
          {/* Columna principal */}
          <main className={styles.main}>

            {/* Header del perfil */}
            <div className={styles.profileHeader}>
              <div className={styles.avatarWrap}>
                {avatar_url
                  ? <img src={avatar_url} alt={nombre} className={`avatar avatar-2xl ${styles.avatar}`} />
                  : <div className={`avatar avatar-2xl ${styles.avatarFallback}`}>{nombre?.[0]}</div>
                }
              </div>
              <div className={styles.profileInfo}>
                <div className={styles.nameRow}>
                  <h1 className={styles.name}>{nombre} {verificado && '✅'}</h1>
                </div>
                <p className={styles.oficio}>{categoria}</p>
                {verificado && (
                  <span className="badge badge-success" style={{width:'fit-content'}}>🛡️ Identidad verificada</span>
                )}
                <p className={styles.location}>📍 Servicio en {municipio}{colonia ? `, ${colonia}` : ''}</p>
                <div className={styles.ratingRow}>
                  <Stars value={calificacion_promedio} />
                  <span className={styles.ratingNum}>{Number(calificacion_promedio||0).toFixed(1)}</span>
                  <span className={styles.ratingCount}>{total_resenas} opiniones</span>
                </div>
                <div className={styles.statsRow}>
                  <div className={styles.stat}>
                    <strong>{anios_experiencia}</strong><span>años de experiencia</span>
                  </div>
                  <div className={styles.stat}>
                    <strong>{trabajos_completados}</strong><span>trabajos realizados</span>
                  </div>
                  <div className={styles.stat}>
                    <strong>100%</strong><span>respuestas</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Galería */}
            {evidencias.length > 0 && (
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Galería de Evidencias</h2>
                  <a href="#" className={styles.seeAll}>Ver todas las fotos</a>
                </div>
                <div className={styles.gallery}>
                  {evidencias.slice(0, 5).map(ev => (
                    <div key={ev.id} className={styles.galleryItem}>
                      <img src={ev.imagen_url} alt={ev.titulo} />
                      <div className={styles.galleryOverlay}>
                        <span>{ev.categoria}</span>
                      </div>
                      <div className={styles.galleryCaption}>
                        <p>{ev.titulo}</p>
                        <small>{ev.colonia} • {ev.fecha}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Sobre mí */}
            <section className={styles.section}>
              <div className={styles.triCols}>
                <div>
                  <h2 className={styles.sectionTitle}>Sobre mí</h2>
                  <p className={styles.bioText}>{descripcion || 'Sin descripción aún.'}</p>
                  {especialidades?.length > 0 && (
                    <>
                      <h3 className={styles.subTitle}>Servicios que realizo</h3>
                      <ul className={styles.servicesList}>
                        {especialidades.map((s,i) => <li key={i}>✅ {s}</li>)}
                      </ul>
                    </>
                  )}
                </div>

                <div>
                  <h2 className={styles.sectionTitle}>Información de servicio</h2>
                  <ul className={styles.infoList}>
                    <li>🕐 <strong>Horarios:</strong> Lunes a Sábado 7:00 AM – 6:00 PM</li>
                    <li>🏠 <strong>Tipo:</strong> A domicilio en {municipio}</li>
                    <li>📍 <strong>Zona:</strong> {municipio}{colonia ? `, ${colonia}` : ''}</li>
                  </ul>
                  {(precio_visita || precio_hora) && (
                    <>
                      <h3 className={styles.subTitle}>Precios de referencia</h3>
                      <div className={styles.priceBox}>
                        {precio_visita && (
                          <div className={styles.priceRow}>
                            <span>Visita de diagnóstico</span>
                            <strong>${precio_visita} MXN</strong>
                          </div>
                        )}
                        {precio_hora && (
                          <div className={styles.priceRow}>
                            <span>Mano de obra / hora</span>
                            <strong>Desde ${precio_hora} MXN</strong>
                          </div>
                        )}
                        <p className={styles.priceNote}>Los precios pueden variar según el trabajo a realizar.</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Reseñas */}
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Reseñas de clientes</h2>
                <Stars value={calificacion_promedio} />
                <span className={styles.ratingNum}>{Number(calificacion_promedio||0).toFixed(1)}</span>
                <span>({total_resenas} opiniones)</span>
                <a href="#" className={styles.seeAll}>Ver todas las opiniones</a>
              </div>
              <div className={styles.reviewsGrid}>
                {resenas.map((r, i) => (
                  <div key={i} className={styles.reviewCard}>
                    <div className={styles.reviewHeader}>
                      <div className={`avatar avatar-md ${styles.reviewAvatar}`}>
                        {r.autor_nombre?.[0]}
                      </div>
                      <div>
                        <strong>{r.autor_nombre}</strong>
                        <span className={styles.reviewMeta}>
                          {r.autor_colonia} • {new Date(r.created_at).toLocaleDateString('es-MX')}
                        </span>
                      </div>
                      <Stars value={r.calificacion} size="sm" />
                    </div>
                    <p className={styles.reviewText}>{r.comentario}</p>
                    {r.respuesta && (
                      <div className={styles.reviewReply}>
                        <strong>Respuesta de {nombre}:</strong>
                        <p>{r.respuesta}</p>
                      </div>
                    )}
                  </div>
                ))}
                {resenas.length === 0 && (
                  <p className={styles.noReviews}>Aún no hay reseñas para este trabajador.</p>
                )}
              </div>
            </section>

            {/* Trust bar */}
            <section className={`${styles.section} ${styles.trustBar}`}>
              <h2 className={styles.sectionTitle}>Trabajamos con confianza y seguridad</h2>
              <div className={styles.trustGrid}>
                {[
                  {icon:'🛡️', t:'Identidad verificada por Chambita'},
                  {icon:'📋', t:'Sin antecedentes reportados'},
                  {icon:'🧰', t:'Herramienta propia y equipo completo'},
                  {icon:'⏰', t:'Puntualidad garantizada'},
                  {icon:'👍', t:'Compromiso con la calidad y limpieza'},
                ].map((item,i)=>(
                  <div key={i} className={styles.trustItem}>
                    <span>{item.icon}</span>
                    <span>{item.t}</span>
                  </div>
                ))}
              </div>
            </section>

          </main>

          {/* Sidebar contacto */}
          <aside className={styles.sidebar}>
            <div className={styles.contactCard}>
              <button className={`btn btn-primary btn-full btn-lg ${styles.contactBtn}`}>
                💬 Contactar por WhatsApp
              </button>
              <button className={`btn btn-outline btn-full ${styles.contactBtn}`}>
                📞 Llamar ahora
              </button>
              {disponible && (
                <p className={styles.onlineStatus}>🟢 Última conexión: Hoy</p>
              )}
            </div>

            {/* Formulario rápido */}
            <div className={styles.quickForm}>
              <h3>¿Tienes un trabajo en mente?</h3>
              <p>Déjame tus datos y cuéntame qué necesitas.</p>
              <div className="form-group">
                <input className="form-control" placeholder="Tu nombre" />
              </div>
              <div className="form-group">
                <input className="form-control" placeholder="Tu número de teléfono" />
              </div>
              <div className="form-group">
                <textarea className="form-control" rows={3}
                  placeholder="Cuéntame brevemente qué necesitas..." />
              </div>
              <Link to="/cliente/publicar" className="btn btn-primary btn-full">
                Enviar solicitud
              </Link>
              <p className={styles.privacyNote}>🔒 Tu información está segura y solo será compartida con {nombre}.</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
