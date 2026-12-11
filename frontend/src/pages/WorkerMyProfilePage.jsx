import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import ReviewModal from '../components/ReviewModal.jsx';
import VerificationModal from '../components/VerificationModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { mediaUrl } from '../services/api.js';
import ImagePicker from '../components/ImagePicker.jsx';
import { budgetLabel, CATEGORIAS as CATEGORIAS_DEFAULT } from '../services/helpers.js';
import styles from './WorkerMyProfilePage.module.css';

/* ── Estrellas ── */
function Stars({ value = 0 }) {
  const n = Number(value) || 0;
  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} style={{ opacity: i <= Math.round(n) ? 1 : 0.25 }}>★</span>
      ))}
    </span>
  );
}

/* ── Modal ── */
function Modal({ title, onClose, children }) {
  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>{title}</h2>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── Toast ── */
function Toast({ msg, type, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className={`${styles.toast} ${type === 'error' ? styles.toastError : styles.toastSuccess}`}>
      {type === 'error' ? '❌' : '✅'} {msg}
    </div>
  );
}

export default function WorkerMyProfilePage() {
  const { user, token, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const seccionParam = searchParams.get('seccion') || 'perfil';
  const [categorias, setCategorias] = useState(CATEGORIAS_DEFAULT);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeMenu, setActiveMenu] = useState(seccionParam);

  useEffect(() => {
    setActiveMenu(seccionParam);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [seccionParam]);

  const selectMenu = (id) => {
    setActiveMenu(id);
    setSearchParams(id === 'perfil' ? {} : { seccion: id }, { replace: true });
  };
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [formPersonal, setFormPersonal] = useState({});
  const [formOficio, setFormOficio] = useState({});
  const [formPassword, setFormPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [formDelete, setFormDelete] = useState({ password: '' });
  const [newEspecialidad, setNewEspecialidad] = useState('');
  const [misPostulaciones, setMisPostulaciones] = useState(null);
  const [formEvidence, setFormEvidence] = useState({ titulo: '', descripcion: '', imagen_url: '', categoria: '' });
  const [reviewClient, setReviewClient] = useState(null);

  useEffect(() => {
    api.get('/search/categories')
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) setCategorias(rows.map((r) => r.nombre));
      })
      .catch(() => {});
  }, []);

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  const loadProfile = useCallback(() => {
    setLoading(true);
    api.get('/workers/me/profile', token)
      .then(d => {
        setData(d);
        setFormPersonal({
          nombre: d.nombre,
          telefono: d.telefono,
          colonia: d.colonia,
          municipio: d.municipio,
          avatar_url: d.avatar_url ?? '',
        });
        setFormOficio({
          categoria: d.categoria ?? '',
          especialidades: d.especialidades ?? [],
          descripcion: d.descripcion ?? '',
          precio_visita: d.precio_visita ?? '',
          precio_hora: d.precio_hora ?? '',
          anios_experiencia: d.anios_experiencia ?? '',
          radio_km: d.radio_km ?? 30,
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  /* ── Toggle disponibilidad ── */
  const handleToggleDisponibilidad = async () => {
    const nuevo = !data?.disponible;
    try {
      await api.patch('/workers/me/disponibilidad', { disponible: nuevo }, token);
      setData(prev => ({ ...prev, disponible: nuevo }));
      showToast(nuevo ? 'Ahora estás disponible 🟢' : 'Cambiaste a no disponible 🔴');
    } catch (e) { showToast(e.message, 'error'); }
  };

  /* ── Guardar información personal ── */
  const handleSavePersonal = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const result = await api.put('/workers/me/profile', formPersonal, token);
      setData(prev => ({ ...prev, ...result.perfil }));
      updateUser({ nombre: result.perfil.nombre, avatar_url: result.perfil.avatar_url });
      setModal(null);
      showToast('Información personal actualizada');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  /* ── Guardar oficio y tarifas ── */
  const handleSaveOficio = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const result = await api.put('/workers/me/profile', formOficio, token);
      setData(prev => ({ ...prev, ...result.perfil }));
      setModal(null);
      showToast('Oficio y tarifas actualizados');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleAddEspecialidad = () => {
    const t = newEspecialidad.trim();
    if (!t || (formOficio.especialidades || []).includes(t)) return;
    setFormOficio(p => ({ ...p, especialidades: [...(p.especialidades || []), t] }));
    setNewEspecialidad('');
  };
  const handleRemoveEspecialidad = (esp) => {
    setFormOficio(p => ({ ...p, especialidades: p.especialidades.filter(e => e !== esp) }));
  };

  /* ── Cambiar contraseña ── */
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (formPassword.newPassword !== formPassword.confirmPassword)
      return showToast('Las contraseñas nuevas no coinciden', 'error');
    setSaving(true);
    try {
      await api.put('/workers/me/password', { currentPassword: formPassword.currentPassword, newPassword: formPassword.newPassword }, token);
      setModal(null);
      setFormPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Contraseña cambiada correctamente 🔐');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  /* ── Eliminar cuenta ── */
  const handleDeleteAccount = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.delete('/workers/me', token, { password: formDelete.password });
      logout(); navigate('/');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  /* ── Cargar mis postulaciones (al abrir la sección) ── */
  useEffect(() => {
    if (activeMenu !== 'postulaciones' || misPostulaciones !== null) return;
    api.get('/workers/me/applications', token)
      .then(setMisPostulaciones)
      .catch(() => setMisPostulaciones([]));
  }, [activeMenu, misPostulaciones, token]);

  /* ── Evidencias: agregar (por URL) y eliminar ── */
  const handleAddEvidence = async (e) => {
    e.preventDefault();
    if (!formEvidence.imagen_url) return showToast('Sube una foto o pega la URL de la imagen', 'error');
    setSaving(true);
    try {
      const ev = await api.post('/workers/me/evidences', formEvidence, token);
      setData(prev => ({ ...prev, evidencias: [ev, ...(prev.evidencias || [])] }));
      setFormEvidence({ titulo: '', descripcion: '', imagen_url: '', categoria: '' });
      setModal(null);
      showToast('Evidencia agregada 📷');
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDeleteEvidence = async (id) => {
    if (!confirm('¿Eliminar esta evidencia?')) return;
    try {
      await api.delete(`/workers/me/evidences/${id}`, token);
      setData(prev => ({ ...prev, evidencias: prev.evidencias.filter(ev => ev.id !== id) }));
      showToast('Evidencia eliminada');
    } catch (e) { showToast(e.message, 'error'); }
  };

  /* ── Reseñar al cliente (chambas finalizadas) ── */
  const submitClientReview = async ({ calificacion, comentario }) => {
    try {
      await api.post('/reviews', {
        job_id: reviewClient.job_id, receptor_id: reviewClient.cliente_id, calificacion, comentario,
      }, token);
      setMisPostulaciones(null); // recarga la lista (ahora marcará ya_resene)
      showToast('¡Reseña enviada! ⭐');
      return true;
    } catch (e) { showToast(e.message, 'error'); return false; }
  };

  const menuItems = [
    { id: 'perfil',        icon: '👤', label: 'Mi Perfil' },
    { id: 'disponib',      icon: '🟢', label: 'Disponibilidad' },
    { id: 'tarifas',       icon: '💲', label: 'Oficios y Tarifas' },
    { id: 'evidencias',    icon: '📷', label: 'Evidencias (Portafolio)' },
    { id: 'postulaciones', icon: '📨', label: 'Mis Postulaciones' },
    { id: 'resenas',       icon: '⭐', label: 'Reseñas' },
    { id: 'solicitudes',   icon: '📋', label: 'Solicitudes' },
    { id: 'cuenta',        icon: '⚙️', label: 'Cuenta y Seguridad' },
  ];

  if (loading) return <><Navbar /><div className="spinner" /></>;

  /* ── Datos seguros ── */
  const rd                  = data || {};
  const nombre              = rd.nombre;
  const email               = rd.email;
  const telefono            = rd.telefono;
  const verificado          = rd.verificado;
  const municipio           = rd.municipio;
  const colonia             = rd.colonia;
  const disponible          = rd.disponible;
  const categoria           = rd.categoria;
  const descripcion         = rd.descripcion;
  const precio_visita       = rd.precio_visita;
  const precio_hora         = rd.precio_hora;
  const nivel_verificacion  = rd.nivel_verificacion;
  const trabajos_completados  = rd.trabajos_completados  ?? 0;
  const calificacion_promedio = rd.calificacion_promedio ?? 0;
  const total_resenas         = rd.total_resenas         ?? 0;
  const especialidades        = rd.especialidades        ?? [];
  const evidencias            = rd.evidencias            ?? [];
  const solicitudesRecientes  = rd.solicitudesRecientes  ?? [];
  const resenas               = rd.resenas               ?? [];

  const verifLabel = {
    verificado: { label: 'Verificado', cls: 'badge-success' },
    en_proceso:  { label: 'En proceso', cls: 'badge-warning' },
    pendiente:   { label: 'Pendiente',  cls: 'badge-gray' },
  };

  /* ═══════════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════════ */
  return (
    <div className={styles.page}>
      <Navbar />
      {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}

      <div className={styles.layout}>

        {/* ── Sidebar ── */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarMenu}>
            {menuItems.map(item => (
              <button
                key={item.id}
                className={`${styles.menuItem} ${activeMenu === item.id ? styles.menuItemActive : ''}`}
                onClick={() => selectMenu(item.id)}
              >
                <span>{item.icon}</span> {item.label}
              </button>
            ))}
          </div>
          <div className={styles.helpCard}>
            <p>¿Necesitas ayuda?</p>
            <small>Escríbenos y te apoyamos.</small>
            <a href="mailto:soporte@mischambitas.mx" className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-3)', width: '100%' }}>
              Contactar soporte
            </a>
          </div>
        </aside>

        {/* ── Contenido principal ── */}
        <main className={styles.main}>

          {/* Cabecera */}
          <div className={styles.pageHeader}>
            <div>
              <h1 className={styles.pageTitle}>
                {menuItems.find(m => m.id === activeMenu)?.icon}{' '}
                {menuItems.find(m => m.id === activeMenu)?.label}
              </h1>
              <p className={styles.pageSub}>Gestiona tu información y mejora tu presencia en Chambita.</p>
            </div>
            <div className={styles.headerRight}>
              <div className={styles.userChip}>
                <div className={`avatar avatar-md ${styles.userAvatar}`} style={{ overflow: 'hidden' }}>
                  {rd.avatar_url
                    ? <img src={mediaUrl(rd.avatar_url)} alt={nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : (nombre?.[0] || user?.nombre?.[0])}
                </div>
                <div>
                  <strong>{nombre || user?.nombre}</strong>
                  <span>{categoria || 'Trabajador'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats siempre visibles */}
          <div className={styles.topCards}>
            <div className={styles.topCard}>
              <h3>Disponibilidad</h3>
              <div className={styles.toggleRow}>
                <button
                  className={`${styles.toggleSwitch} ${disponible ? styles.toggleOn : ''}`}
                  onClick={handleToggleDisponibilidad}
                  title="Clic para cambiar"
                >
                  <div className={styles.toggleThumb} />
                </button>
                <div>
                  <strong style={{ color: disponible ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                    {disponible ? 'Disponible' : 'No disponible'}
                  </strong>
                  <p>{disponible ? 'Los clientes pueden contactarte.' : 'No recibirás solicitudes.'}</p>
                </div>
              </div>
            </div>

            <div className={styles.topCard}>
              <h3>Verificación</h3>
              <span className={`badge ${verifLabel[nivel_verificacion]?.cls || 'badge-gray'}`}>
                🛡️ {verifLabel[nivel_verificacion]?.label || 'Pendiente'}
              </span>
              <div className={styles.verifBar}>
                <div
                  className={styles.verifFill}
                  style={{ width: nivel_verificacion === 'verificado' ? '100%' : nivel_verificacion === 'en_proceso' ? '60%' : '20%' }}
                />
              </div>
              {nivel_verificacion === 'pendiente' && (
                <button
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 'var(--space-2)' }}
                  onClick={() => setModal('verify')}
                >
                  🛡️ Verificar identidad
                </button>
              )}
            </div>

            <div className={styles.topCard}>
              <strong className={styles.bigNum}>{trabajos_completados}</strong>
              <span className={styles.bigLabel}>Trabajos completados</span>
            </div>

            <div className={styles.topCard}>
              <strong className={styles.bigNum}>{Number(calificacion_promedio).toFixed(1)}</strong>
              <Stars value={calificacion_promedio} />
              <span className={styles.bigLabel}>Calificación promedio</span>
              <small style={{ color: 'var(--text-muted)' }}>{total_resenas} reseñas</small>
            </div>
          </div>

          {/* ══════════════ SECCIÓN: MI PERFIL ══════════════ */}
          {activeMenu === 'perfil' && (
            <div className={styles.mainGrid}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2>Información Personal y de Contacto</h2>
                  <button className={styles.editBtn} onClick={() => setModal('personal')}>✏️ Editar</button>
                </div>
                <div className={styles.infoForm}>
                  <div className={`avatar avatar-xl ${styles.profileAvatar}`} style={{ overflow: 'hidden' }}>
                    {rd.avatar_url
                      ? <img src={mediaUrl(rd.avatar_url)} alt={nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : (nombre?.[0] || user?.nombre?.[0])}
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setModal('personal')}>
                      📷 Cambiar foto
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setModal('evidence')}>
                      ⭐ + Subir trabajo destacado
                    </button>
                  </div>
                  <div className={styles.infoFields}>
                    <div className={styles.infoField}>
                      <label>Nombre completo</label>
                      <div className={styles.infoValue}>{nombre || '—'}</div>
                    </div>
                    <div className={styles.infoGrid2}>
                      <div className={styles.infoField}>
                        <label>Municipio</label>
                        <div className={styles.infoValue}>{municipio || '—'}</div>
                      </div>
                      <div className={styles.infoField}>
                        <label>Colonia</label>
                        <div className={styles.infoValue}>{colonia || '—'}</div>
                      </div>
                    </div>
                    <div className={styles.infoField}>
                      <label>Teléfono</label>
                      <div className={styles.infoValue}>
                        {telefono || '—'}
                        {verificado && (
                          <span className="badge badge-success" style={{ marginLeft: 'var(--space-2)' }}>Verificado</span>
                        )}
                      </div>
                    </div>
                    <div className={styles.infoField}>
                      <label>Correo electrónico</label>
                      <div className={styles.infoValue}>{email || '—'}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHeader}><h2>Resumen de tu Cuenta</h2></div>
                <div className={styles.infoFields}>
                  <div className={styles.infoField}>
                    <label>Rol en la plataforma</label>
                    <div className={styles.infoValue}>🔨 Trabajador</div>
                  </div>
                  <div className={styles.infoField}>
                    <label>Nivel de verificación</label>
                    <span className={`badge ${verifLabel[nivel_verificacion]?.cls || 'badge-gray'}`}>
                      🛡️ {verifLabel[nivel_verificacion]?.label || 'Pendiente'}
                    </span>
                  </div>
                  <div className={styles.infoField}>
                    <label>Trabajos completados</label>
                    <div className={styles.infoValue}><strong>{trabajos_completados}</strong></div>
                  </div>
                  <div className={styles.infoField}>
                    <label>Calificación promedio</label>
                    <div className={styles.infoValue} style={{ gap: 'var(--space-2)' }}>
                      <strong>{Number(calificacion_promedio).toFixed(1)}</strong>
                      <Stars value={calificacion_promedio} />
                      <small style={{ color: 'var(--text-muted)' }}>({total_resenas} reseñas)</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════ SECCIÓN: DISPONIBILIDAD ══════════════ */}
          {activeMenu === 'disponib' && (
            <div className={styles.card} style={{ maxWidth: 620 }}>
              <div className={styles.cardHeader}><h2>Estado de Disponibilidad</h2></div>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-5)' }}>
                Controla si los clientes pueden encontrarte y enviarte solicitudes de trabajo.
                Puedes cambiar esto en cualquier momento.
              </p>
              <div
                className={styles.toggleRow}
                style={{ gap: 'var(--space-5)', padding: 'var(--space-5)', background: 'var(--color-gray-50)', borderRadius: 'var(--border-radius-lg)' }}
              >
                <button
                  className={`${styles.toggleSwitch} ${disponible ? styles.toggleOn : ''}`}
                  onClick={handleToggleDisponibilidad}
                  style={{ width: 56, height: 30, flexShrink: 0 }}
                >
                  <div className={styles.toggleThumb} />
                </button>
                <div>
                  <strong style={{ fontSize: 'var(--font-size-xl)', color: disponible ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                    {disponible ? '🟢 Disponible para trabajar' : '🔴 No disponible'}
                  </strong>
                  <p style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                    {disponible
                      ? 'Tu perfil es visible en búsquedas y los clientes pueden contactarte.'
                      : 'Tu perfil está oculto en búsquedas. No recibirás nuevas solicitudes.'}
                  </p>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginTop: 'var(--space-5)' }}>
                <div className={styles.priceItem}>
                  <span>Radio de trabajo</span>
                  <strong>{rd.radio_km ?? '—'} km</strong>
                </div>
                <div className={styles.priceItem}>
                  <span>Municipio base</span>
                  <strong>{municipio || '—'}</strong>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════ SECCIÓN: OFICIOS Y TARIFAS ══════════════ */}
          {activeMenu === 'tarifas' && (
            <div className={styles.card} style={{ maxWidth: 720 }}>
              <div className={styles.cardHeader}>
                <h2>Oficio y Tarifas</h2>
                <button className={styles.editBtn} onClick={() => setModal('oficio')}>✏️ Editar</button>
              </div>
              <div className={styles.infoFields}>
                <div className={styles.infoField}>
                  <label>Categoría principal</label>
                  <div className={`${styles.infoValue} ${styles.categoryChip}`}>🔧 {categoria || 'Sin definir'}</div>
                </div>
                {especialidades.length > 0 && (
                  <div className={styles.infoField}>
                    <label>Especialidades</label>
                    <div className={styles.specialTags}>
                      {especialidades.map(e => <span key={e} className="badge badge-primary">{e}</span>)}
                    </div>
                  </div>
                )}
                <div className={styles.infoField}>
                  <label>Descripción / Bio</label>
                  <p className={styles.bioText}>{descripcion || 'Sin descripción aún. Haz clic en Editar para agregar una.'}</p>
                </div>
                <div className={styles.infoField}>
                  <label>Años de experiencia</label>
                  <div className={styles.infoValue}>{rd.anios_experiencia ?? '—'} años</div>
                </div>
                {(precio_visita || precio_hora) ? (
                  <div className={styles.infoField}>
                    <label>Esquema de precios</label>
                    <div className={styles.priceGrid}>
                      {precio_visita && (
                        <div className={styles.priceItem}>
                          <span>Visita / Diagnóstico</span>
                          <strong>${precio_visita} MXN</strong>
                        </div>
                      )}
                      {precio_hora && (
                        <div className={styles.priceItem}>
                          <span>Precio por hora</span>
                          <strong>${precio_hora} MXN</strong>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className={styles.empty} style={{ textAlign: 'left' }}>
                    Aún no has configurado tus tarifas. Haz clic en ✏️ Editar para agregarlas.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ══════════════ SECCIÓN: EVIDENCIAS / TRABAJOS DESTACADOS ══════════════ */}
          {activeMenu === 'evidencias' && (
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>Trabajos Destacados y Evidencias</h2>
                <button className="btn btn-primary btn-sm" onClick={() => setModal('evidence')}>+ Subir trabajo</button>
              </div>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-5)' }}>
                Sube fotos desde tu galería o por URL de tus mejores trabajos para mostrarlos en tu perfil público.
              </p>
              {evidencias.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
                  {evidencias.map(ev => (
                    <div key={ev.id} style={{ position: 'relative', borderRadius: 'var(--border-radius-lg)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                      <img src={mediaUrl(ev.imagen_url)} alt={ev.titulo} style={{ width: '100%', height: '150px', objectFit: 'cover' }} />
                      <button
                        onClick={() => handleDeleteEvidence(ev.id)}
                        title="Eliminar evidencia"
                        style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(220,38,38,0.9)', color: '#fff', borderRadius: '50%', width: 28, height: 28, fontSize: '0.9rem', lineHeight: 1 }}
                      >✕</button>
                      <div style={{ padding: 'var(--space-3)' }}>
                        <strong style={{ fontSize: 'var(--font-size-sm)', display: 'block' }}>{ev.titulo}</strong>
                        {ev.descripcion && <small style={{ color: 'var(--text-muted)' }}>{ev.descripcion}</small>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 'var(--space-12) var(--space-6)', background: 'var(--color-gray-50)', borderRadius: 'var(--border-radius-lg)' }}>
                  <div style={{ fontSize: '3rem', marginBottom: 'var(--space-3)' }}>📷</div>
                  <h3 style={{ marginBottom: 'var(--space-2)' }}>Aún no tienes evidencias</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>
                    Sube fotos de tus trabajos anteriores para demostrar tu experiencia.
                  </p>
                  <button className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }} onClick={() => setModal('evidence')}>+ Subir primera evidencia</button>
                </div>
              )}
            </div>
          )}

          {/* ══════════════ SECCIÓN: MIS POSTULACIONES ══════════════ */}
          {activeMenu === 'postulaciones' && (
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>Mis Postulaciones</h2>
                <Link to="/buscar-trabajos" className="btn btn-primary btn-sm">Buscar más chambas</Link>
              </div>
              {misPostulaciones === null ? (
                <div className="spinner" />
              ) : misPostulaciones.length > 0 ? (
                <div className={styles.solicList}>
                  {misPostulaciones.map(p => {
                    const estadoCls = p.estado === 'aceptada' ? 'badge-success'
                      : p.estado === 'rechazada' ? 'badge-danger' : 'badge-gray';
                    return (
                      <div key={p.id} className={styles.solicItem}
                        style={{ padding: 'var(--space-4)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-lg)' }}>
                        <div className={styles.solicInfo}>
                          <strong>{p.titulo}</strong>
                          <span>{p.cliente_nombre} · {p.categoria}{p.colonia ? ` · 📍 ${p.colonia}` : ''}</span>
                          <small>
                            {p.precio ? `Propuesta: $${p.precio}` : ''} {p.tiempo_est ? `· ${p.tiempo_est}` : ''}
                            {' · '}Presupuesto: {budgetLabel(p)}
                          </small>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', alignItems: 'flex-end' }}>
                          <span className={`badge ${estadoCls}`}>{p.estado}</span>
                          <small style={{ color: 'var(--text-muted)' }}>chamba: {p.job_estado}</small>
                          {p.estado === 'aceptada' && p.job_estado === 'finalizada' && !p.ya_resene && (
                            <button className="btn btn-accent btn-sm"
                              onClick={() => setReviewClient({ job_id: p.job_id, cliente_id: p.cliente_id, cliente_nombre: p.cliente_nombre })}>
                              ⭐ Calificar cliente
                            </button>
                          )}
                          {p.ya_resene && <small style={{ color: 'var(--color-success)' }}>✓ Ya calificaste</small>}
                          <Link to={`/trabajo/${p.job_id}`} className="btn btn-outline btn-sm">Ver chamba</Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 'var(--space-12)', background: 'var(--color-gray-50)', borderRadius: 'var(--border-radius-lg)' }}>
                  <div style={{ fontSize: '3rem', marginBottom: 'var(--space-3)' }}>📨</div>
                  <h3>Aún no te has postulado</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-2)' }}>
                    Explora las chambas disponibles y envía tu primera propuesta.
                  </p>
                  <Link to="/buscar-trabajos" className="btn btn-primary" style={{ marginTop: 'var(--space-4)', display: 'inline-block' }}>
                    Buscar chambas
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* ══════════════ SECCIÓN: RESEÑAS ══════════════ */}
          {activeMenu === 'resenas' && (
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>Reseñas Recibidas</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Stars value={calificacion_promedio} />
                  <strong>{Number(calificacion_promedio).toFixed(1)}</strong>
                  <small style={{ color: 'var(--text-muted)' }}>({total_resenas} reseñas)</small>
                </div>
              </div>
              <div className={styles.reviewList}>
                {resenas.length > 0 ? resenas.map((r, i) => (
                  <div key={i} className={styles.reviewItem}>
                    <div className={styles.reviewHeader}>
                      <div className={`avatar avatar-sm ${styles.revAvatar}`}>{r.autor_nombre?.[0]}</div>
                      <div>
                        <strong>{r.autor_nombre}</strong>
                        <Stars value={r.calificacion} />
                        <small>{new Date(r.created_at).toLocaleDateString('es-MX')}</small>
                      </div>
                    </div>
                    <p className={styles.reviewText}>{r.comentario}</p>
                    {r.respuesta && (
                      <div className={styles.replyBox}><strong>Tu respuesta:</strong> {r.respuesta}</div>
                    )}
                  </div>
                )) : (
                  <div style={{ textAlign: 'center', padding: 'var(--space-12)', background: 'var(--color-gray-50)', borderRadius: 'var(--border-radius-lg)' }}>
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--space-3)' }}>⭐</div>
                    <h3>Aún no tienes reseñas</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-2)' }}>
                      Completa trabajos para que tus clientes puedan calificarte.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════════ SECCIÓN: SOLICITUDES ══════════════ */}
          {activeMenu === 'solicitudes' && (
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>Solicitudes y Chambas</h2>
                <Link to="/buscar-trabajos" className="btn btn-primary btn-sm">Ver todas las chambas</Link>
              </div>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-5)' }}>
                Trabajos activos en tu categoría (<strong>{categoria || '—'}</strong>) que puedes tomar.
              </p>
              {solicitudesRecientes.length > 0 ? (
                <div className={styles.solicList}>
                  {solicitudesRecientes.map(s => (
                    <div
                      key={s.id}
                      className={styles.solicItem}
                      style={{ padding: 'var(--space-4)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-lg)' }}
                    >
                      <div className={`avatar avatar-md ${styles.revAvatar}`}>{s.cliente_nombre?.[0]}</div>
                      <div className={styles.solicInfo}>
                        <strong>{s.titulo}</strong>
                        <span>{s.cliente_nombre}</span>
                        <small>📍 {s.colonia} · 💰 {budgetLabel(s)}</small>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', alignItems: 'flex-end' }}>
                        <span className="badge badge-success">Activa</span>
                        <Link to={`/trabajo/${s.id}`} className="btn btn-outline btn-sm">Ver detalle</Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 'var(--space-12)', background: 'var(--color-gray-50)', borderRadius: 'var(--border-radius-lg)' }}>
                  <div style={{ fontSize: '3rem', marginBottom: 'var(--space-3)' }}>📋</div>
                  <h3>No hay solicitudes nuevas</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-2)' }}>
                    {!categoria
                      ? 'Configura tu categoría en "Oficios y Tarifas" para ver chambas disponibles.'
                      : 'No hay chambas activas en tu categoría por ahora.'}
                  </p>
                  <Link to="/buscar-trabajos" className="btn btn-primary" style={{ marginTop: 'var(--space-4)', display: 'inline-block' }}>
                    Explorar todas las chambas
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* ══════════════ SECCIÓN: CUENTA Y SEGURIDAD ══════════════ */}
          {activeMenu === 'cuenta' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
              <div className={styles.card}>
                <div className={styles.cardHeader}><h2>⚙️ Configuración de Cuenta</h2></div>
                <div className={styles.configGrid}>
                  <div className={styles.configItem}>
                    <h3>🔐 Cambiar contraseña</h3>
                    <p>Actualiza tu contraseña para mantener tu cuenta segura. Recomendamos cambiarla periódicamente.</p>
                    <button className="btn btn-outline btn-sm" onClick={() => setModal('password')}>
                      Cambiar contraseña
                    </button>
                  </div>
                  <div className={styles.configItem}>
                    <h3>🔔 Notificaciones</h3>
                    <p>Configura cómo y cuándo recibir notificaciones de nuevas chambas.</p>
                    <label className={styles.checkLabel}>
                      <input type="checkbox" defaultChecked /> Notificaciones dentro de la app
                    </label>
                    <label className={styles.checkLabel}>
                      <input type="checkbox" /> Notificaciones por correo electrónico
                    </label>
                  </div>
                </div>
              </div>

              <div className={styles.card} style={{ border: '2px solid #FCA5A5', background: '#FFF5F5' }}>
                <div className={styles.cardHeader}>
                  <h2 style={{ color: '#DC2626' }}>⚠️ Zona de Peligro</h2>
                </div>
                <div className={styles.configItem}>
                  <h3 style={{ color: '#DC2626' }}>Eliminar cuenta permanentemente</h3>
                  <p>Esta acción desactivará tu perfil. Tus trabajos e historial se conservarán pero no podrás iniciar sesión.</p>
                  <button
                    className="btn btn-sm"
                    style={{ background: '#DC2626', color: '#fff', marginTop: 'var(--space-2)' }}
                    onClick={() => setModal('delete')}
                  >
                    🗑️ Eliminar mi cuenta
                  </button>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ══════════════════════ MODALES ══════════════════════ */}

      {/* Modal: Editar información personal */}
      {modal === 'personal' && (
        <Modal title="Editar Información Personal" onClose={() => setModal(null)}>
          <form onSubmit={handleSavePersonal} className={styles.modalForm}>
            <ImagePicker
              variant="avatar"
              label="Foto de perfil"
              value={formPersonal.avatar_url || ''}
              onChange={url => setFormPersonal(p => ({ ...p, avatar_url: url }))}
              token={token}
              hint="Elige una foto de tu galería o pega una URL."
            />
            <div className={styles.formGroup}>
              <label>Nombre completo *</label>
              <input
                type="text" className="input" required
                value={formPersonal.nombre || ''}
                onChange={e => setFormPersonal(p => ({ ...p, nombre: e.target.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Municipio</label>
                <input
                  type="text" className="input"
                  value={formPersonal.municipio || ''}
                  onChange={e => setFormPersonal(p => ({ ...p, municipio: e.target.value }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Colonia</label>
                <input
                  type="text" className="input"
                  value={formPersonal.colonia || ''}
                  onChange={e => setFormPersonal(p => ({ ...p, colonia: e.target.value }))}
                />
              </div>
            </div>
            <div className={styles.formGroup}>
              <label>Teléfono</label>
              <input
                type="tel" className="input"
                value={formPersonal.telefono || ''}
                onChange={e => setFormPersonal(p => ({ ...p, telefono: e.target.value }))}
              />
            </div>
            <div className={styles.modalActions}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : '💾 Guardar cambios'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Editar oficio y tarifas */}
      {modal === 'oficio' && (
        <Modal title="Editar Oficio y Tarifas" onClose={() => setModal(null)}>
          <form onSubmit={handleSaveOficio} className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Categoría principal *</label>
              <select
                className="input" required
                value={formOficio.categoria || ''}
                onChange={e => setFormOficio(p => ({ ...p, categoria: e.target.value }))}
              >
                <option value="">Selecciona una categoría</option>
                {categorias.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className={styles.formGroup}>
              <label>Especialidades</label>
              <div className={styles.specialTags} style={{ marginBottom: 'var(--space-2)' }}>
                {(formOficio.especialidades || []).map(esp => (
                  <span
                    key={esp} className="badge badge-primary"
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleRemoveEspecialidad(esp)}
                    title="Clic para eliminar"
                  >
                    {esp} ✕
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <input
                  type="text" className="input" placeholder="Nueva especialidad..."
                  value={newEspecialidad}
                  onChange={e => setNewEspecialidad(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddEspecialidad(); } }}
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={handleAddEspecialidad}>+ Agregar</button>
              </div>
            </div>
            <div className={styles.formGroup}>
              <label>Descripción / Bio</label>
              <textarea
                className="input" rows="4" style={{ resize: 'vertical' }}
                value={formOficio.descripcion || ''}
                onChange={e => setFormOficio(p => ({ ...p, descripcion: e.target.value }))}
              />
            </div>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Precio visita (MXN)</label>
                <input
                  type="number" className="input" min="0"
                  value={formOficio.precio_visita || ''}
                  onChange={e => setFormOficio(p => ({ ...p, precio_visita: e.target.value }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Precio por hora (MXN)</label>
                <input
                  type="number" className="input" min="0"
                  value={formOficio.precio_hora || ''}
                  onChange={e => setFormOficio(p => ({ ...p, precio_hora: e.target.value }))}
                />
              </div>
            </div>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Años de experiencia</label>
                <input
                  type="number" className="input" min="0"
                  value={formOficio.anios_experiencia || ''}
                  onChange={e => setFormOficio(p => ({ ...p, anios_experiencia: e.target.value }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Radio de trabajo (km)</label>
                <input
                  type="number" className="input" min="1"
                  value={formOficio.radio_km || ''}
                  onChange={e => setFormOficio(p => ({ ...p, radio_km: e.target.value }))}
                />
              </div>
            </div>
            <div className={styles.modalActions}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : '💾 Guardar cambios'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Cambiar contraseña */}
      {modal === 'password' && (
        <Modal title="Cambiar Contraseña" onClose={() => setModal(null)}>
          <form onSubmit={handleChangePassword} className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Contraseña actual *</label>
              <input
                type="password" className="input" required
                value={formPassword.currentPassword}
                onChange={e => setFormPassword(p => ({ ...p, currentPassword: e.target.value }))}
              />
            </div>
            <div className={styles.formGroup}>
              <label>Nueva contraseña *</label>
              <input
                type="password" className="input" required minLength={8}
                value={formPassword.newPassword}
                onChange={e => setFormPassword(p => ({ ...p, newPassword: e.target.value }))}
              />
            </div>
            <div className={styles.formGroup}>
              <label>Confirmar nueva contraseña *</label>
              <input
                type="password" className="input" required
                value={formPassword.confirmPassword}
                onChange={e => setFormPassword(p => ({ ...p, confirmPassword: e.target.value }))}
              />
            </div>
            <div className={styles.modalActions}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : '🔐 Cambiar contraseña'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Subir trabajo destacado / evidencia (galería o URL) */}
      {modal === 'evidence' && (
        <Modal title="Subir Trabajo Destacado / Evidencia" onClose={() => setModal(null)}>
          <form onSubmit={handleAddEvidence} className={styles.modalForm}>
            <ImagePicker
              variant="photo"
              label="Foto del trabajo *"
              value={formEvidence.imagen_url}
              onChange={url => setFormEvidence(p => ({ ...p, imagen_url: url }))}
              token={token}
              hint="Elige una foto desde tu dispositivo (estilo Facebook) o pega un enlace."
            />
            <div className={styles.formGroup}>
              <label>Título del trabajo</label>
              <input
                type="text" className="input" placeholder="Ej. Instalación de centro de carga"
                value={formEvidence.titulo}
                onChange={e => setFormEvidence(p => ({ ...p, titulo: e.target.value }))}
              />
            </div>
            <div className={styles.formGroup}>
              <label>Categoría (opcional)</label>
              <select
                className="input"
                value={formEvidence.categoria}
                onChange={e => setFormEvidence(p => ({ ...p, categoria: e.target.value }))}
              >
                <option value="">Usar mi categoría principal ({categoria || 'General'})</option>
                {categorias.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className={styles.formGroup}>
              <label>Descripción</label>
              <textarea
                className="input" rows="3" style={{ resize: 'vertical' }}
                placeholder="Cuenta brevemente qué realizaste..."
                value={formEvidence.descripcion}
                onChange={e => setFormEvidence(p => ({ ...p, descripcion: e.target.value }))}
              />
            </div>
            <div className={styles.modalActions}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Subiendo...' : '📷 Publicar trabajo destacado'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Eliminar cuenta */}
      {modal === 'delete' && (
        <Modal title="⚠️ Eliminar Cuenta" onClose={() => setModal(null)}>
          <form onSubmit={handleDeleteAccount} className={styles.modalForm}>
            <p style={{ color: '#DC2626', fontWeight: 600, marginBottom: 'var(--space-3)' }}>
              Esta acción es irreversible. Tu perfil será desactivado y no podrás iniciar sesión.
            </p>
            <div className={styles.formGroup}>
              <label>Escribe tu contraseña para confirmar *</label>
              <input
                type="password" className="input" required
                value={formDelete.password}
                onChange={e => setFormDelete({ password: e.target.value })}
              />
            </div>
            <div className={styles.modalActions}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button
                type="submit" disabled={saving}
                className="btn btn-sm"
                style={{ background: '#DC2626', color: '#fff' }}
              >
                {saving ? 'Eliminando...' : '🗑️ Sí, eliminar mi cuenta'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: reseña al cliente */}
      {reviewClient && (
        <ReviewModal
          titulo={reviewClient.cliente_nombre}
          onClose={() => setReviewClient(null)}
          onSubmit={submitClientReview}
        />
      )}

      {/* Modal: verificación de identidad */}
      {modal === 'verify' && (
        <VerificationModal
          token={token}
          onClose={() => setModal(null)}
          onSuccess={() => {
            setData(prev => ({ ...prev, nivel_verificacion: 'en_proceso' }));
            showToast('Solicitud de verificación enviada 🛡️');
          }}
        />
      )}

    </div>
  );
}
