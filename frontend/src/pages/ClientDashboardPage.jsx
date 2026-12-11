import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import ReviewModal from '../components/ReviewModal.jsx';
import Modal from '../components/Modal.jsx';
import VerificationModal from '../components/VerificationModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { mediaUrl } from '../services/api.js';
import ImagePicker from '../components/ImagePicker.jsx';
import { waLink, COLONIAS, budgetLabel } from '../services/helpers.js';
import styles from './ClientDashboardPage.module.css';

function Stars({ value = 0 }) {
  const n = Number(value) || 0;
  return <span className="stars">{[1,2,3,4,5].map(i => <span key={i} style={{ opacity: i <= Math.round(n) ? 1 : 0.25 }}>★</span>)}</span>;
}

function Toast({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, [onDone]);
  return <div className={styles.toast}>✅ {msg}</div>;
}

const ESTADO_LABEL = {
  activa: { label: 'Abierta', cls: 'badge-success' },
  en_proceso: { label: 'En Proceso', cls: 'badge-warning' },
  finalizada: { label: 'Finalizada', cls: 'badge-gray' },
  cancelada: { label: 'Cancelada', cls: 'badge-danger' },
};

export default function ClientDashboardPage() {
  const { user, token, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const seccionParam = searchParams.get('seccion') || 'inicio';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState(seccionParam);

  useEffect(() => {
    setActiveMenu(seccionParam);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [seccionParam]);

  const selectMenu = (id) => {
    setActiveMenu(id);
    setSearchParams(id === 'inicio' ? {} : { seccion: id }, { replace: true });
  };
  const [busy, setBusy] = useState(false);
  const [reviewFor, setReviewFor] = useState(null);
  const [modal, setModal] = useState(null); // 'edit' | 'password' | 'verify'
  const [verifs, setVerifs] = useState([]);
  const [toast, setToast] = useState(null);
  const [formInfo, setFormInfo] = useState({ nombre: '', telefono: '', colonia: '', avatar_url: '' });
  const [formPwd, setFormPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const load = useCallback(() => {
    api.get('/users/client/dashboard', token).then(setData).catch(console.error).finally(() => setLoading(false));
    api.get('/verifications/me', token).then(setVerifs).catch(() => {});
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const handleApplication = async (appId, estado) => {
    setBusy(true);
    try { await api.patch(`/applications/${appId}`, { estado }, token); load(); setToast(estado === 'aceptada' ? 'Trabajador aceptado' : 'Postulación rechazada'); }
    catch (e) { alert(e.message); } finally { setBusy(false); }
  };

  const removeFavorite = async (workerId) => {
    setBusy(true);
    try { await api.delete(`/favorites/${workerId}`, token); load(); setToast('Eliminado de favoritos'); }
    catch (e) { alert(e.message); } finally { setBusy(false); }
  };

  const submitReview = async ({ calificacion, comentario }) => {
    try {
      await api.post('/reviews', { job_id: reviewFor.job_id, receptor_id: reviewFor.worker_id, calificacion, comentario }, token);
      load(); setToast('¡Reseña enviada!');
      return true;
    } catch (e) { alert(e.message); return false; }
  };

  const openEdit = () => {
    setFormInfo({
      nombre: perfil.nombre || '',
      telefono: perfil.telefono || '',
      colonia: perfil.colonia || '',
      avatar_url: perfil.avatar_url || '',
    });
    setModal('edit');
  };
  const saveInfo = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const res = await api.put('/users/client/me', formInfo, token);
      setData(prev => ({ ...prev, perfil: { ...prev.perfil, ...res.perfil } }));
      updateUser({ nombre: res.perfil.nombre, avatar_url: res.perfil.avatar_url });
      setModal(null); setToast('Información actualizada');
    } catch (err) { alert(err.message); } finally { setBusy(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (formPwd.newPassword !== formPwd.confirmPassword) return alert('Las contraseñas nuevas no coinciden');
    setBusy(true);
    try {
      await api.put('/auth/password', { currentPassword: formPwd.currentPassword, newPassword: formPwd.newPassword }, token);
      setModal(null); setFormPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setToast('Contraseña actualizada 🔐');
    } catch (err) { alert(err.message); } finally { setBusy(false); }
  };

  const menuItems = [
    { id: 'inicio', icon: '🏠', label: 'Inicio' },
    { id: 'solicitudes', icon: '📋', label: 'Mis Solicitudes' },
    { id: 'postulaciones', icon: '👷', label: 'Postulaciones' },
    { id: 'favoritos', icon: '❤️', label: 'Favoritos' },
    { id: 'historial', icon: '🕐', label: 'Historial' },
    { id: 'perfil', icon: '👤', label: 'Información Personal' },
    { id: 'verificacion', icon: '🛡️', label: 'Verificación' },
    { id: 'resenas', icon: '⭐', label: 'Reseñas' },
    { id: 'config', icon: '⚙️', label: 'Cuenta' },
  ];

  if (loading) return <><Navbar /><div className="spinner" /></>;

  const { perfil = {}, stats = {}, solicitudesRecientes = [], postulacionesRecientes = [], favoritos = [], resenasPendientes = [] } = data || {};
  const finalizadas = solicitudesRecientes.filter(s => s.estado === 'finalizada');

  /* ── Tarjetas reutilizables ── */
  const cardSolicitudes = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}>
        <h2>Mis Solicitudes</h2>
        <Link to="/cliente/publicar" className={styles.seeAll}>+ Nueva</Link>
      </div>
      <div className={styles.solicList}>
        {solicitudesRecientes.length > 0 ? solicitudesRecientes.map(s => {
          const estado = ESTADO_LABEL[s.estado] || { label: s.estado, cls: 'badge-gray' };
          return (
            <div key={s.id} className={styles.solicItem}>
              <div className={styles.solicInfo}>
                <strong>"{s.titulo}"</strong>
                <div className={styles.solicMeta}>
                  <span className={`badge ${estado.cls}`}>{estado.label}</span>
                  {s.postulaciones > 0 && <span className="badge badge-primary">✅ {s.postulaciones} postulaciones</span>}
                </div>
              </div>
              <div className={styles.solicRight}>
                <strong>{budgetLabel(s)}</strong>
                <Link to={`/trabajo/${s.id}`} className="btn btn-outline btn-sm">Gestionar →</Link>
              </div>
            </div>
          );
        }) : <p className={styles.empty}>No tienes solicitudes. <Link to="/cliente/publicar">Publica una chamba →</Link></p>}
      </div>
    </div>
  );

  const cardPostulaciones = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}><h2>Postulaciones Recientes</h2></div>
      {postulacionesRecientes.length > 0 ? (
        <div className={styles.postulList}>
          {postulacionesRecientes.map(p => (
            <div key={p.id} className={styles.postulItem}>
              <Link to={`/trabajador/${p.worker_id}`} className={`avatar avatar-md ${styles.postulAvatar}`}>
                {p.worker_avatar ? <img src={mediaUrl(p.worker_avatar)} alt={p.worker_nombre} className="avatar avatar-md" /> : p.worker_nombre?.[0]}
              </Link>
              <div className={styles.postulInfo}>
                <strong>{p.worker_nombre}</strong>
                <span>{p.categoria} • {p.trabajos_completados} trabajos · para "{p.job_titulo}"</span>
                <span><Stars value={p.calificacion_promedio} /> {Number(p.calificacion_promedio || 0).toFixed(1)}</span>
              </div>
              <div className={styles.postulActions}>
                <Link to={`/trabajador/${p.worker_id}`} className="btn btn-ghost btn-sm">Ver Perfil</Link>
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => handleApplication(p.id, 'aceptada')}>Aceptar</button>
                <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => handleApplication(p.id, 'rechazada')}>Rechazar</button>
              </div>
            </div>
          ))}
        </div>
      ) : <p className={styles.empty}>No hay postulaciones nuevas en tus chambas activas.</p>}
    </div>
  );

  const cardFavoritos = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}><h2>Mis Trabajadores Favoritos</h2></div>
      {favoritos.length > 0 ? favoritos.map(f => {
        const wa = waLink(f.telefono, `Hola ${f.nombre}, te contacto desde Mis Chambitas.`);
        return (
          <div key={f.id} className={styles.favItem}>
            <button className={styles.favRemove} title="Quitar de favoritos" disabled={busy} onClick={() => removeFavorite(f.id)}>❤️</button>
            <Link to={`/trabajador/${f.id}`} className={`avatar avatar-sm ${styles.favAvatar}`}>
              {f.avatar_url ? <img src={mediaUrl(f.avatar_url)} alt={f.nombre} className="avatar avatar-sm" /> : f.nombre?.[0]}
            </Link>
            <div className={styles.favInfo}>
              <strong>{f.nombre}</strong>
              <span>{f.categoria}</span>
              <span><Stars value={f.calificacion_promedio} /> {Number(f.calificacion_promedio || 0).toFixed(1)}</span>
            </div>
            {wa ? <a href={wa} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">Contactar</a>
                : <Link to={`/trabajador/${f.id}`} className="btn btn-primary btn-sm">Contactar</Link>}
          </div>
        );
      }) : <p className={styles.empty}>Guarda trabajadores de confianza desde <Link to="/buscar-trabajadores">Buscar trabajadores →</Link></p>}
    </div>
  );

  const cardResenas = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}><h2>Reseñas Pendientes</h2></div>
      {resenasPendientes.length > 0 ? resenasPendientes.map(r => (
        <div key={r.job_id} className={styles.resenaItem}>
          <div className={`avatar avatar-sm ${styles.favAvatar}`}>{r.worker_nombre?.[0]}</div>
          <div className={styles.favInfo}>
            <strong>{r.job_titulo}</strong>
            <span>Con {r.worker_nombre}</span>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => setReviewFor({ job_id: r.job_id, worker_id: r.worker_id, worker_nombre: r.worker_nombre })}>Calificar</button>
        </div>
      )) : <p className={styles.empty}>¡Al día! No tienes reseñas pendientes.</p>}
    </div>
  );

  const cardInfo = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}>
        <h2>Mi Información</h2>
        <button className={styles.seeAll} onClick={openEdit}>Editar</button>
      </div>
      <div className={styles.infoCard}>
        <div className={`avatar avatar-xl ${styles.infoAvatar}`} style={{ overflow: 'hidden' }}>
          {perfil.avatar_url
            ? <img src={mediaUrl(perfil.avatar_url)} alt={perfil.nombre || user?.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : (perfil.nombre?.[0] || user?.nombre?.[0])}
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={openEdit}>📷 Cambiar foto</button>
        <strong>{perfil.nombre || user?.nombre}</strong>
        <span className={styles.memberSince}>Cliente</span>
        <div className={styles.infoRow}><span>📞</span> <span>{perfil.telefono || 'Sin teléfono'}</span></div>
        {user?.email && <div className={styles.infoRow}><span>✉️</span> <span>{user.email}</span></div>}
        <div className={styles.infoRow}><span>📍</span> <span>{perfil.colonia || 'Sin colonia'}</span></div>
      </div>
    </div>
  );

  const cardHistorial = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}><h2>Historial de chambas finalizadas</h2></div>
      <div className={styles.solicList}>
        {finalizadas.length > 0 ? finalizadas.map(s => (
          <div key={s.id} className={styles.solicItem}>
            <div className={styles.solicInfo}>
              <strong>"{s.titulo}"</strong>
              <div className={styles.solicMeta}><span className="badge badge-gray">Finalizada</span></div>
            </div>
            <Link to={`/trabajo/${s.id}`} className="btn btn-outline btn-sm">Ver →</Link>
          </div>
        )) : <p className={styles.empty}>Aún no tienes chambas finalizadas.</p>}
      </div>
    </div>
  );

  const cardConfig = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}><h2>Cuenta y Seguridad</h2></div>
      <div className={styles.configList}>
        <button className="btn btn-outline" onClick={openEdit}>✏️ Editar información personal</button>
        <button className="btn btn-outline" onClick={() => setModal('password')}>🔐 Cambiar contraseña</button>
        <button className="btn btn-outline" onClick={() => setModal('verify')}>🛡️ Verificar identidad</button>
        <button className="btn btn-danger" onClick={() => { logout(); navigate('/'); }}>Cerrar sesión</button>
      </div>
    </div>
  );

  const cardVerificacion = (
    <div className={styles.gridCard}>
      <div className={styles.cardHeader}>
        <h2>Verificación de Identidad</h2>
        {!perfil.verificado && !verifs.some(v => v.estado === 'pendiente') && (
          <button className="btn btn-primary btn-sm" onClick={() => setModal('verify')}>+ Solicitar verificación</button>
        )}
      </div>
      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-4)' }}>
        {perfil.verificado
          ? 'Tu identidad está verificada. Esto genera mayor confianza en los trabajadores.'
          : 'Envía una identificación oficial para obtener la insignia de Cliente Verificado.'}
      </p>
      {verifs.length > 0 ? (
        <div className={styles.solicList}>
          {verifs.map(v => (
            <div key={v.id} className={styles.solicItem}>
              <div className={styles.solicInfo}>
                <strong>{v.tipo_documento}{v.numero_documento ? ` · ${v.numero_documento}` : ''}</strong>
                <small>{new Date(v.created_at).toLocaleDateString('es-MX')}{v.observaciones ? ` · ${v.observaciones}` : ''}</small>
              </div>
              <span className={`badge ${v.estado === 'aprobada' ? 'badge-success' : v.estado === 'rechazada' ? 'badge-danger' : 'badge-warning'}`}>
                {v.estado}
              </span>
            </div>
          ))}
        </div>
      ) : <p className={styles.empty}>Aún no has enviado documentos de verificación.</p>}
    </div>
  );

  return (
    <div className={styles.page}>
      <Navbar />
      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
      <div className={styles.layout}>

        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarMenu}>
            {menuItems.map(item => (
              <button key={item.id} className={`${styles.menuItem} ${activeMenu === item.id ? styles.menuItemActive : ''}`} onClick={() => selectMenu(item.id)}>
                <span>{item.icon}</span> {item.label}
              </button>
            ))}
          </div>
          <div className={styles.helpCard}>
            <p>¿Necesitas ayuda?</p>
            <small>Escríbenos y te apoyamos.</small>
            <a href="mailto:soporte@mischambitas.mx" className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-3)', width: '100%' }}>Contactar soporte</a>
          </div>
        </aside>

        {/* Contenido */}
        <main className={styles.main}>
          <div className={styles.pageHeader}>
            <div>
              <h1 className={styles.greeting}>¡Hola, {perfil.nombre?.split(' ')[0] || user?.nombre}! 👋</h1>
              <p className={styles.greetingSub}>{menuItems.find(m => m.id === activeMenu)?.label}</p>
            </div>
            <div className={styles.headerActions}>
              <div className={styles.userChip}>
                <div className={`avatar avatar-md ${styles.userAvatar}`} style={{ overflow: 'hidden' }}>
                  {perfil.avatar_url
                    ? <img src={mediaUrl(perfil.avatar_url)} alt={perfil.nombre || user?.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : (perfil.nombre?.[0] || user?.nombre?.[0])}
                </div>
                <div><strong>{perfil.nombre || user?.nombre}</strong><span>Cliente</span></div>
              </div>
              <Link to="/cliente/publicar" className="btn btn-primary btn-sm">+ Publicar Nueva Chamba</Link>
            </div>
          </div>

          {/* INICIO: resumen completo */}
          {activeMenu === 'inicio' && (
            <>
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <span className={styles.statIcon}>📋</span>
                  <div><strong className={styles.statNum}>{stats.activas || 0}</strong><span>Solicitudes Activas</span>
                    <button className={styles.statLink} onClick={() => selectMenu('solicitudes')}>Ver todas →</button></div>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statIcon}>⏳</span>
                  <div><strong className={styles.statNum}>{stats.enProceso || 0}</strong><span>En Proceso</span>
                    <button className={styles.statLink} onClick={() => selectMenu('solicitudes')}>Ver todas →</button></div>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statIcon}>✅</span>
                  <div><strong className={styles.statNum}>{stats.finalizadas || 0}</strong><span>Finalizadas</span>
                    <button className={styles.statLink} onClick={() => selectMenu('historial')}>Ver historial →</button></div>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statIcon}>⭐</span>
                  <div><strong className={styles.statNum}>{Number(perfil.calificacion_promedio || 0).toFixed(1)}</strong>
                    <Stars value={perfil.calificacion_promedio || 0} /><span>Calificación como Contratante</span></div>
                </div>
              </div>

              <div className={styles.mainGrid}>{cardSolicitudes}{cardPostulaciones}</div>
              <div className={styles.bottomGrid}>{cardFavoritos}{cardResenas}{cardInfo}</div>
            </>
          )}

          {activeMenu === 'solicitudes' && cardSolicitudes}
          {activeMenu === 'postulaciones' && cardPostulaciones}
          {activeMenu === 'favoritos' && cardFavoritos}
          {activeMenu === 'historial' && cardHistorial}
          {activeMenu === 'perfil' && cardInfo}
          {activeMenu === 'verificacion' && cardVerificacion}
          {activeMenu === 'resenas' && cardResenas}
          {activeMenu === 'config' && cardConfig}
        </main>
      </div>

      {reviewFor && <ReviewModal titulo={reviewFor.worker_nombre} onClose={() => setReviewFor(null)} onSubmit={submitReview} />}

      {modal === 'edit' && (
        <Modal title="Editar información" onClose={() => setModal(null)}>
          <form onSubmit={saveInfo} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <ImagePicker
              variant="avatar"
              label="Foto de perfil"
              value={formInfo.avatar_url || ''}
              onChange={url => setFormInfo(p => ({ ...p, avatar_url: url }))}
              token={token}
              hint="Sube una foto desde tu celular o pega una URL."
            />
            <div className="form-group"><label className="form-label">Nombre completo</label>
              <input className="form-control" value={formInfo.nombre} onChange={e => setFormInfo(p => ({ ...p, nombre: e.target.value }))} required /></div>
            <div className="form-group"><label className="form-label">Teléfono (WhatsApp)</label>
              <input className="form-control" type="tel" value={formInfo.telefono} onChange={e => setFormInfo(p => ({ ...p, telefono: e.target.value }))} placeholder="10 dígitos" /></div>
            <div className="form-group"><label className="form-label">Colonia</label>
              <select className="form-control" value={formInfo.colonia} onChange={e => setFormInfo(p => ({ ...p, colonia: e.target.value }))}>
                <option value="">Selecciona una colonia</option>
                {COLONIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'password' && (
        <Modal title="Cambiar contraseña" onClose={() => setModal(null)}>
          <form onSubmit={changePassword} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="form-group"><label className="form-label">Contraseña actual</label>
              <input className="form-control" type="password" value={formPwd.currentPassword} onChange={e => setFormPwd(p => ({ ...p, currentPassword: e.target.value }))} required /></div>
            <div className="form-group"><label className="form-label">Nueva contraseña</label>
              <input className="form-control" type="password" minLength={8} value={formPwd.newPassword} onChange={e => setFormPwd(p => ({ ...p, newPassword: e.target.value }))} required /></div>
            <div className="form-group"><label className="form-label">Confirmar nueva contraseña</label>
              <input className="form-control" type="password" value={formPwd.confirmPassword} onChange={e => setFormPwd(p => ({ ...p, confirmPassword: e.target.value }))} required /></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Guardando...' : 'Cambiar'}</button>
            </div>
          </form>
        </Modal>
      )}
      {modal === 'verify' && (
        <VerificationModal
          token={token}
          onClose={() => setModal(null)}
          onSuccess={() => { load(); setToast('Solicitud de verificación enviada 🛡️'); }}
        />
      )}
    </div>
  );
}
