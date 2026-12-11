import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import ReportModal from '../components/ReportModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { mediaUrl } from '../services/api.js';
import styles from './ClientProfilePage.module.css';

function Stars({ value=0 }) {
  const numValue = Number(value) || 0;
  return <span className="stars">{[1,2,3,4,5].map(i=><span key={i} style={{opacity:i<=Math.round(numValue)?1:0.25}}>★</span>)}</span>;
}

export default function ClientProfilePage() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    api.get(`/users/client/${id}`, token)
      .then(setClient)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, token]);

  if (loading) return <><Navbar /><div className="spinner" /></>;
  if (error)   return <><Navbar /><p style={{padding:'2rem',color:'red'}}>{error}</p></>;
  if (!client) return null;

  const {
    nombre, avatar_url, verificado, created_at,
    colonia, trabajos_publicados=0, tasa_finalizacion=0,
    trabajadores_contratados=0, calificacion_promedio=0, total_resenas=0,
    resenas=[]
  } = client;

  const memberYear = created_at ? new Date(created_at).toLocaleDateString('es-MX',{month:'long',year:'numeric'}) : '';

  return (
    <div className={styles.page}>
      <Navbar />
      <div className="container" style={{padding:'var(--space-8) var(--space-6)'}}>
        <div className={styles.topBar} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
          <button className={styles.backBtn} onClick={() => history.back()}>← Volver a resultados</button>
          {user && user.id !== id && ['cliente', 'trabajador'].includes(user.rol) && (
            <button className="btn btn-outline btn-sm" style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }} onClick={() => setShowReport(true)}>
              🚩 Reportar usuario
            </button>
          )}
        </div>

        {/* Header del perfil */}
        <div className={styles.profileCard}>
          <div className={styles.profileLeft}>
            <div className={`avatar avatar-2xl ${styles.avatar}`} style={{ overflow: 'hidden' }}>
              {avatar_url
                ? <img src={mediaUrl(avatar_url)} alt={nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : nombre?.[0]}
            </div>
            <div className={styles.profileInfo}>
              <h1 className={styles.name}>{nombre}</h1>
              {verificado && <span className="badge badge-success">✓ Cliente verificado</span>}
              {created_at && <p className={styles.memberSince}>📅 Miembro desde {memberYear}</p>}
              {colonia && <p className={styles.location}>📍 {colonia} <span className={styles.locationNote}>Zona de servicio habitual</span></p>}
            </div>
          </div>
          <div className={styles.verifBox}>
            <div className={styles.verifHeader}>
              <span className={styles.verifShield}>{verificado ? '🛡️' : '⏳'}</span>
              <div>
                <strong>{verificado ? 'Identidad verificada' : 'Verificación pendiente'}</strong>
                <p>
                  {verificado
                    ? 'Este cliente ha validado su identidad con el equipo de Chambita.'
                    : 'Este cliente aún no completa su proceso de verificación de identidad.'}
                </p>
              </div>
            </div>
            <div className={styles.ratingBox}>
              <strong className={styles.ratingNum}>{Number(calificacion_promedio||0).toFixed(1)}</strong>
              <Stars value={calificacion_promedio} />
              <p>Excelente como contratante</p>
              <small>Basado en {total_resenas} opiniones de trabajadores</small>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <span className={styles.statIcon}>📋</span>
            <strong>{trabajos_publicados}</strong>
            <span>Trabajos publicados</span>
            <small>Trabajos solicitados en total</small>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statIcon}>✅</span>
            <strong>{tasa_finalizacion}%</strong>
            <span>Tasa de finalización</span>
            <small>Trabajos que fueron completados</small>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statIcon}>👷</span>
            <strong>{trabajadores_contratados}</strong>
            <span>Trabajadores contratados</span>
            <small>Trabajadores diferentes contratados</small>
          </div>
        </div>

        {/* Reseñas */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2>⭐ Lo que dicen los trabajadores</h2>
            <small>Comentarios y calificaciones de trabajadores que han realizado servicios para este cliente.</small>
          </div>
          <div className={styles.reviewsGrid}>
            {resenas.map((r,i) => (
              <div key={i} className={styles.reviewCard}>
                <div className={styles.reviewHeader}>
                  <div className={`avatar avatar-md ${styles.reviewAvatar}`}>{r.autor_nombre?.[0]}</div>
                  <div>
                    <strong>{r.autor_nombre}</strong>
                    <span>{r.autor_oficio}</span>
                    <small>{new Date(r.created_at).toLocaleDateString('es-MX')}</small>
                  </div>
                  <Stars value={r.calificacion} />
                </div>
                <p>{r.comentario}</p>
                {r.respuesta && (
                  <div className={styles.reply}>
                    <strong>Respuesta de {nombre}:</strong> {r.respuesta}
                  </div>
                )}
              </div>
            ))}
            {resenas.length === 0 && <p style={{color:'var(--text-muted)',fontSize:'var(--font-size-sm)'}}>Aún no hay reseñas.</p>}
          </div>
        </div>

        {/* Info visible / no visible */}
        <div className={styles.infoGrid}>
          <div className={styles.infoSection}>
            <h3>👁️ Información visible para ti</h3>
            <p>Esta información es pública para todos los trabajadores.</p>
            <div className={styles.infoList}>
              <div className={styles.infoItem}>
                <span>📍</span>
                <div><strong>Zona / Colonia</strong><p>{colonia || 'Tlapa Centro'}</p><small>No se muestra la dirección exacta por privacidad.</small></div>
              </div>
              <div className={styles.infoItem}>
                <span>🕐</span>
                <div><strong>Horarios de contacto</strong><p>Lunes a Viernes: 8:00 AM – 6:00 PM</p><p>Sábados: 9:00 AM – 2:00 PM</p></div>
              </div>
              <div className={styles.infoItem}>
                <span>💬</span>
                <div><strong>Preferencia de contacto</strong><p>Prefiere mensajes en la plataforma antes de compartir su número.</p></div>
              </div>
            </div>
          </div>

          <div className={`${styles.infoSection} ${styles.infoSectionPrivate}`}>
            <h3>🔒 Información no visible</h3>
            <p>Estos datos están protegidos por seguridad y privacidad.</p>
            <div className={styles.privateList}>
              {[
                { icon:'🏠', t:'Dirección exacta', d:'Solo se comparte después de aceptar el trabajo.' },
                { icon:'📞', t:'Teléfono personal', d:'Se libera únicamente cuando hay aceptación mutua del trabajo.' },
                { icon:'🪪', t:'Documentos de identidad', d:'INE y comprobantes solo son visibles para el administrador de la plataforma.' },
              ].map((item,i) => (
                <div key={i} className={styles.privateItem}>
                  <div className={styles.privateDot}>✕</div>
                  <div><strong>{item.icon} {item.t}</strong><p>{item.d}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Trust */}
        <div className={styles.trustGrid}>
          <div className={styles.trustCard}>
            <h3>¿Por qué confiar en este cliente?</h3>
            <ul className={styles.trustList}>
              {[
                `Ha completado ${tasa_finalizacion}% de los trabajos que publica`,
                'Tiene buenas calificaciones de otros trabajadores',
                'Miembro activo desde hace más de 1 año',
                'Comunicación clara y respetuosa',
              ].map((t,i) => <li key={i}>✅ {t}</li>)}
            </ul>
          </div>
          <div className={styles.trustCard}>
            <h3>🛡️ Consejos de seguridad</h3>
            <ul className={styles.trustList}>
              <li>Comunícate siempre dentro de la plataforma primero</li>
              <li>No compartas datos personales fuera del sistema</li>
              <li>Reúnete en lugares públicos para el primer contacto</li>
              <li>Si algo no se siente bien, repórtalo a Chambita</li>
            </ul>
          </div>
        </div>

        <div className={styles.footer}>
          <span>🛡️ En Chambita promovemos la confianza y el respeto mutuo.</span>
          <span>Califica tu experiencia al finalizar cada trabajo para ayudar a otros trabajadores.</span>
        </div>
      </div>
      {showReport && (
        <ReportModal
          reportadoId={id}
          reportadoNombre={nombre}
          token={token}
          onClose={() => setShowReport(false)}
          onSuccess={(msg) => alert(msg)}
        />
      )}
    </div>
  );
}
