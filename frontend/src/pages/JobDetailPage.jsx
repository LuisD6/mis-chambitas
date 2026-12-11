import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import ReviewModal from '../components/ReviewModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { mediaUrl } from '../services/api.js';
import { waLink, budgetLabel, timeSince } from '../services/helpers.js';
import styles from './JobDetailPage.module.css';

function Stars({ value = 0 }) {
  const n = Number(value) || 0;
  return <span className="stars">{[1, 2, 3, 4, 5].map(i => (
    <span key={i} style={{ opacity: i <= Math.round(n) ? 1 : 0.25 }}>★</span>
  ))}</span>;
}

const ESTADO = {
  activa:     { label: 'Activa',      cls: 'badge-success' },
  en_proceso: { label: 'En proceso',  cls: 'badge-warning' },
  finalizada: { label: 'Finalizada',  cls: 'badge-gray' },
  cancelada:  { label: 'Cancelada',   cls: 'badge-danger' },
};

export default function JobDetailPage() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewFor, setReviewFor] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/jobs/${id}`, token)
      .then(setJob)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, token]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <><Navbar /><div className="spinner" /></>;
  if (error) return <><Navbar /><p style={{ padding: '2rem', color: 'var(--color-danger)' }}>{error}</p></>;
  if (!job) return null;

  const esDueno = user && user.id === job.cliente_id;
  const aplicaciones = job.aplicaciones || [];
  const aceptada = aplicaciones.find(a => a.estado === 'aceptada');
  const est = ESTADO[job.estado] || { label: job.estado, cls: 'badge-gray' };

  const handleApplication = async (appId, estado) => {
    setBusy(true);
    try { await api.patch(`/applications/${appId}`, { estado }, token); load(); }
    catch (e) { alert(e.message); }
    finally { setBusy(false); }
  };

  const handleEstado = async (estado) => {
    const labels = { en_proceso: 'marcar en proceso', finalizada: 'finalizar', cancelada: 'cancelar' };
    if (estado === 'cancelada' && !confirm('¿Seguro que deseas cancelar esta chamba?')) return;
    setBusy(true);
    try { await api.patch(`/jobs/${id}/estado`, { estado }, token); load(); }
    catch (e) { alert(e.message); }
    finally { setBusy(false); }
  };

  const submitReview = async ({ calificacion, comentario }) => {
    try {
      await api.post('/reviews', {
        job_id: id, receptor_id: reviewFor.worker_id, calificacion, comentario,
      }, token);
      alert('¡Reseña enviada!');
      load();
      return true;
    } catch (e) { alert(e.message); return false; }
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6)' }}>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>← Volver</button>

        {/* Cabecera de la chamba */}
        <div className={styles.header}>
          <div className={styles.headerMain}>
            <div className={styles.badgeRow}>
              <span className={`badge ${est.cls}`}>{est.label}</span>
              <span className="badge badge-primary">{job.categoria}</span>
              {job.urgencia === 'urgente' && <span className="badge badge-danger">⚡ Urgente</span>}
            </div>
            <h1 className={styles.title}>{job.titulo}</h1>
            <p className={styles.meta}>
              {job.colonia && <>📍 {job.colonia} · </>}
              Publicado hace {timeSince(job.created_at)} · {job.postulaciones || aplicaciones.length} postulaciones
            </p>
            <p className={styles.desc}>{job.descripcion}</p>
            {Array.isArray(job.imagenes) && job.imagenes.length > 0 && (
              <div className={styles.jobPhotos}>
                {job.imagenes.map((img, idx) => (
                  <a
                    key={`${img}-${idx}`}
                    href={mediaUrl(img)}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.jobPhotoLink}
                  >
                    <img src={mediaUrl(img)} alt={`${job.titulo} foto ${idx + 1}`} className={styles.jobPhoto} />
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className={styles.budgetBox}>
            <span className={styles.budgetLabel}>Presupuesto</span>
            <strong className={styles.budgetVal}>{budgetLabel(job)}</strong>
            {!esDueno && (
              <Link to={`/cliente/${job.cliente_id}`} className={styles.clientLink}>
                Cliente: {job.cliente_nombre}
              </Link>
            )}
          </div>
        </div>

        {/* Acciones del dueño según estado */}
        {esDueno && job.estado !== 'cancelada' && (
          <div className={styles.ownerActions}>
            {job.estado === 'en_proceso' && (
              <button className="btn btn-primary" disabled={busy} onClick={() => handleEstado('finalizada')}>
                ✅ Marcar como finalizada
              </button>
            )}
            {job.estado !== 'finalizada' && (
              <button className="btn btn-outline" disabled={busy} onClick={() => handleEstado('cancelada')}>
                Cancelar chamba
              </button>
            )}
            {job.estado === 'finalizada' && aceptada && (
              job.ya_resene
                ? <span className="badge badge-success">✓ Ya calificaste a {aceptada.worker_nombre}</span>
                : <button className="btn btn-accent" onClick={() => setReviewFor(aceptada)}>
                    ⭐ Calificar a {aceptada.worker_nombre}
                  </button>
            )}
          </div>
        )}

        {/* Vista del trabajador: su postulación */}
        {!esDueno && user?.rol === 'trabajador' && (
          <div className={styles.myApp}>
            {job.mi_postulacion ? (
              <p>Tu postulación está <strong>{job.mi_postulacion.estado}</strong>
                {job.mi_postulacion.precio && <> · propusiste ${job.mi_postulacion.precio}</>}.</p>
            ) : job.estado === 'activa' ? (
              <Link to="/buscar-trabajos" className="btn btn-primary btn-sm">Ir a postularme</Link>
            ) : (
              <p>Esta chamba ya no recibe postulaciones.</p>
            )}
          </div>
        )}

        {/* Postulantes (solo dueño) */}
        {esDueno && (
          <section className={styles.applicants}>
            <h2 className={styles.sectionTitle}>Postulantes ({aplicaciones.length})</h2>
            {aplicaciones.length === 0 && (
              <p className={styles.empty}>Aún no hay postulaciones. Compártela para recibir propuestas.</p>
            )}
            {aplicaciones.map(a => (
              <div key={a.id} className={`${styles.applicant} ${a.estado === 'aceptada' ? styles.applicantAccepted : ''} ${a.estado === 'rechazada' ? styles.applicantRejected : ''}`}>
                <div className={`avatar avatar-md ${styles.appAvatar}`}>
                  {a.worker_avatar ? <img src={mediaUrl(a.worker_avatar)} alt={a.worker_nombre} className="avatar avatar-md" /> : a.worker_nombre?.[0]}
                </div>
                <div className={styles.appInfo}>
                  <div className={styles.appNameRow}>
                    <strong>{a.worker_nombre}</strong>
                    {a.worker_verificado && <span className="badge badge-success">✓</span>}
                    <span className={`badge ${a.estado === 'aceptada' ? 'badge-success' : a.estado === 'rechazada' ? 'badge-danger' : 'badge-gray'}`}>{a.estado}</span>
                  </div>
                  <span className={styles.appCat}>{a.categoria} · {a.trabajos_completados || 0} trabajos</span>
                  <div className={styles.appRating}>
                    <Stars value={a.calificacion_promedio} />
                    <span>{Number(a.calificacion_promedio || 0).toFixed(1)} ({a.total_resenas || 0})</span>
                  </div>
                  {a.mensaje && <p className={styles.appMsg}>“{a.mensaje}”</p>}
                  <div className={styles.appOffer}>
                    {a.precio && <span>💰 ${a.precio}</span>}
                    {a.tiempo_est && <span>⏱️ {a.tiempo_est}</span>}
                  </div>
                </div>
                <div className={styles.appActions}>
                  <Link to={`/trabajador/${a.worker_id}`} className="btn btn-ghost btn-sm">Ver perfil</Link>
                  {waLink(a.worker_telefono) && (
                    <a href={waLink(a.worker_telefono, `Hola ${a.worker_nombre}, sobre la chamba "${job.titulo}"`)}
                      target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">💬 WhatsApp</a>
                  )}
                  {job.estado === 'activa' && a.estado === 'pendiente' && (
                    <>
                      <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => handleApplication(a.id, 'aceptada')}>Aceptar</button>
                      <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => handleApplication(a.id, 'rechazada')}>Rechazar</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}
      </div>

      {reviewFor && (
        <ReviewModal titulo={reviewFor.worker_nombre} onClose={() => setReviewFor(null)} onSubmit={submitReview} />
      )}
    </div>
  );
}
