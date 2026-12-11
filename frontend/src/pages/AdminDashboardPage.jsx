import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import Modal from '../components/Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { mediaUrl } from '../services/api.js';
import styles from './AdminDashboardPage.module.css';

export default function AdminDashboardPage() {
  const { user, token } = useAuth();
  const [section, setSection] = useState('resumen');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [verifs, setVerifs] = useState([]);
  const [reports, setReports] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  // Filtros
  const [userQ, setUserQ] = useState('');
  const [userRol, setUserRol] = useState('');
  const [jobEstado, setJobEstado] = useState('');
  const [verifEstado, setVerifEstado] = useState('');
  const [reportEstado, setReportEstado] = useState('');

  // Modal Categoría
  const [catModal, setCatModal] = useState(null); // null | { mode: 'create' | 'edit', item }
  const [catForm, setCatForm] = useState({ nombre: '', icono: '🔧', descripcion: '' });

  // Modal Revisión (Verificación / Reporte)
  const [reviewModal, setReviewModal] = useState(null); // { type: 'verif' | 'report', item }
  const [obsText, setObsText] = useState('');
  const [suspendChecked, setSuspendChecked] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, u, j, v, r, c] = await Promise.all([
        api.get('/admin/stats', token),
        api.get(`/admin/users?${new URLSearchParams({ ...(userQ ? { q: userQ } : {}), ...(userRol ? { rol: userRol } : {}) })}`, token),
        api.get(`/admin/jobs?${new URLSearchParams({ ...(jobEstado ? { estado: jobEstado } : {}) })}`, token),
        api.get(`/admin/verifications?${new URLSearchParams({ ...(verifEstado ? { estado: verifEstado } : {}) })}`, token),
        api.get(`/admin/reports?${new URLSearchParams({ ...(reportEstado ? { estado: reportEstado } : {}) })}`, token),
        api.get('/admin/categories', token),
      ]);
      setStats(s);
      setUsers(u);
      setJobs(j);
      setVerifs(v);
      setReports(r);
      setCategories(c);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, userQ, userRol, jobEstado, verifEstado, reportEstado]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const toggleUser = async (u) => {
    setBusy(true);
    try {
      await api.patch(`/admin/users/${u.id}/estado`, { activo: !u.activo }, token);
      showToast(!u.activo ? `${u.nombre} reactivado` : `${u.nombre} suspendido`);
      loadAll();
    } catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };

  const moderateJob = async (job, estado) => {
    setBusy(true);
    try {
      await api.patch(`/admin/jobs/${job.id}`, { estado }, token);
      showToast(`Publicación ${estado === 'activa' ? 'reactivada' : 'cancelada'}`);
      loadAll();
    } catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };

  const deleteJob = async (job) => {
    if (!confirm(`¿Eliminar permanentemente "${job.titulo}"?`)) return;
    setBusy(true);
    try {
      await api.delete(`/admin/jobs/${job.id}`, token);
      showToast('Publicación eliminada');
      loadAll();
    } catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };

  const handleReviewVerification = async (estado) => {
    setBusy(true);
    try {
      await api.patch(`/admin/verifications/${reviewModal.item.id}`, {
        estado,
        observaciones: obsText.trim() || null,
      }, token);
      setReviewModal(null);
      setObsText('');
      showToast(`Verificación ${estado}`);
      loadAll();
    } catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };

  const handleReviewReport = async (estado) => {
    setBusy(true);
    try {
      await api.patch(`/admin/reports/${reviewModal.item.id}`, {
        estado,
        resolucion: obsText.trim() || null,
        suspender_usuario: suspendChecked,
      }, token);
      setReviewModal(null);
      setObsText('');
      setSuspendChecked(false);
      showToast('Reporte actualizado');
      loadAll();
    } catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (catModal.mode === 'create') {
        await api.post('/admin/categories', catForm, token);
        showToast('Categoría creada');
      } else {
        await api.put(`/admin/categories/${catModal.item.id}`, catForm, token);
        showToast('Categoría actualizada');
      }
      setCatModal(null);
      loadAll();
    } catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };

  const deleteCategory = async (c) => {
    if (!confirm(`¿Eliminar categoría "${c.nombre}"?`)) return;
    setBusy(true);
    try {
      await api.delete(`/admin/categories/${c.id}`, token);
      showToast('Categoría eliminada');
      loadAll();
    } catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };

  const menu = [
    { id: 'resumen', icon: '📊', label: 'Resumen' },
    { id: 'verificaciones', icon: '🛡️', label: `Verificaciones (${stats?.verificacionesPendientes ?? 0})` },
    { id: 'reportes', icon: '🚩', label: `Reportes (${stats?.reportesPendientes ?? 0})` },
    { id: 'usuarios', icon: '👥', label: 'Usuarios' },
    { id: 'publicaciones', icon: '📋', label: 'Publicaciones' },
    { id: 'categorias', icon: '🏷️', label: 'Categorías' },
  ];

  return (
    <div className={styles.page}>
      <Navbar />
      {toast && <div className={styles.toast}>✅ {toast}</div>}

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarMenu}>
            {menu.map((m) => (
              <button
                key={m.id}
                className={`${styles.menuItem} ${section === m.id ? styles.menuItemActive : ''}`}
                onClick={() => setSection(m.id)}
              >
                <span>{m.icon}</span> {m.label}
              </button>
            ))}
          </div>
        </aside>

        <main className={styles.main}>
          <div className={styles.pageHeader}>
            <div>
              <h1 className={styles.title}>Panel de Administración</h1>
              <p className={styles.subtitle}>Sesión: {user?.nombre} · Moderación, verificación y control de Mis Chambitas</p>
            </div>
          </div>

          {loading && !stats ? <div className="spinner" /> : (
            <>
              {section === 'resumen' && stats && (
                <div className={styles.statsGrid}>
                  <div className={styles.statCard}>
                    <span className={styles.statIcon}>👥</span>
                    <strong>{stats.usuarios.total}</strong>
                    <span>Usuarios totales</span>
                    <small>{stats.usuarios.clientes} clientes · {stats.usuarios.trabajadores} trabajadores · {stats.usuarios.suspendidos} suspendidos</small>
                  </div>
                  <div className={styles.statCard}>
                    <span className={styles.statIcon}>📋</span>
                    <strong>{stats.chambas.total}</strong>
                    <span>Chambas publicadas</span>
                    <small>{stats.chambas.activas} activas · {stats.chambas.en_proceso} en proceso · {stats.chambas.finalizadas} finalizadas</small>
                  </div>
                  <div className={styles.statCard} onClick={() => setSection('verificaciones')} style={{ cursor: 'pointer' }}>
                    <span className={styles.statIcon}>🛡️</span>
                    <strong>{stats.verificacionesPendientes}</strong>
                    <span>Verificaciones pendientes</span>
                    <small>Clic para revisar documentos →</small>
                  </div>
                  <div className={styles.statCard} onClick={() => setSection('reportes')} style={{ cursor: 'pointer' }}>
                    <span className={styles.statIcon}>🚩</span>
                    <strong>{stats.reportesPendientes}</strong>
                    <span>Reportes por atender</span>
                    <small>Clic para revisar quejas →</small>
                  </div>
                </div>
              )}

              {section === 'verificaciones' && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Verificaciones de Identidad</h2>
                    <select className="form-control" style={{ width: 180 }} value={verifEstado} onChange={(e) => setVerifEstado(e.target.value)}>
                      <option value="">Todos los estados</option>
                      <option value="pendiente">Pendientes</option>
                      <option value="aprobada">Aprobadas</option>
                      <option value="rechazada">Rechazadas</option>
                    </select>
                  </div>
                  <div className={styles.list}>
                    {verifs.length === 0 ? <p className={styles.empty}>No hay solicitudes de verificación.</p> : verifs.map((v) => (
                      <div key={v.id} className={styles.rowItem}>
                        <div className={styles.rowInfo}>
                          <strong>{v.usuario_nombre} <span className="badge badge-primary">{v.usuario_rol}</span></strong>
                          <span>{v.usuario_email} · {v.tipo_documento} {v.numero_documento ? `(${v.numero_documento})` : ''}</span>
                          <div className={styles.docLinks}>
                            <a href={mediaUrl(v.documento_frontal_url)} target="_blank" rel="noreferrer">📄 Ver documento frontal</a>
                            {v.documento_posterior_url && (
                              <a href={mediaUrl(v.documento_posterior_url)} target="_blank" rel="noreferrer">📄 Ver reverso</a>
                            )}
                          </div>
                          {v.observaciones && <small>Observaciones: {v.observaciones}</small>}
                        </div>
                        <div className={styles.rowActions}>
                          <span className={`badge ${v.estado === 'aprobada' ? 'badge-success' : v.estado === 'rechazada' ? 'badge-danger' : 'badge-warning'}`}>
                            {v.estado}
                          </span>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => { setReviewModal({ type: 'verif', item: v }); setObsText(v.observaciones || ''); }}
                          >
                            Revisar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'reportes' && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Reportes y Quejas</h2>
                    <select className="form-control" style={{ width: 180 }} value={reportEstado} onChange={(e) => setReportEstado(e.target.value)}>
                      <option value="">Todos</option>
                      <option value="pendiente">Pendientes</option>
                      <option value="en_revision">En revisión</option>
                      <option value="resuelto">Resueltos</option>
                      <option value="descartado">Descartados</option>
                    </select>
                  </div>
                  <div className={styles.list}>
                    {reports.length === 0 ? <p className={styles.empty}>No hay reportes registrados.</p> : reports.map((r) => (
                      <div key={r.id} className={styles.rowItem}>
                        <div className={styles.rowInfo}>
                          <strong>{r.motivo}</strong>
                          <span>
                            Reportado: <strong>{r.reportado_nombre}</strong> ({r.reportado_rol})
                            {!r.reportado_activo && <span className="badge badge-danger" style={{ marginLeft: 6 }}>Suspendido</span>}
                          </span>
                          <span>Reporta: {r.reportante_nombre}{r.job_titulo ? ` · Chamba: "${r.job_titulo}"` : ''}</span>
                          <p className={styles.descText}>{r.descripcion}</p>
                          {r.resolucion && <small>Resolución: {r.resolucion}</small>}
                        </div>
                        <div className={styles.rowActions}>
                          <span className={`badge ${r.estado === 'resuelto' ? 'badge-success' : r.estado === 'descartado' ? 'badge-gray' : 'badge-warning'}`}>
                            {r.estado}
                          </span>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setReviewModal({ type: 'report', item: r });
                              setObsText(r.resolucion || '');
                              setSuspendChecked(false);
                            }}
                          >
                            Atender
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'usuarios' && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Gestión de Usuarios</h2>
                    <div className={styles.filtersRow}>
                      <input
                        className="form-control"
                        placeholder="Buscar nombre o email..."
                        value={userQ}
                        onChange={(e) => setUserQ(e.target.value)}
                      />
                      <select className="form-control" value={userRol} onChange={(e) => setUserRol(e.target.value)}>
                        <option value="">Todos los roles</option>
                        <option value="cliente">Clientes</option>
                        <option value="trabajador">Trabajadores</option>
                        <option value="admin">Admins</option>
                      </select>
                    </div>
                  </div>
                  <div className={styles.list}>
                    {users.map((u) => (
                      <div key={u.id} className={styles.rowItem}>
                        <div className={styles.rowInfo}>
                          <strong>
                            {u.nombre}{' '}
                            <span className="badge badge-primary">{u.rol}</span>
                            {u.verificado && <span className="badge badge-success" style={{ marginLeft: 6 }}>✓ Verificado</span>}
                          </strong>
                          <span>{u.email}{u.telefono ? ` · 📞 ${u.telefono}` : ''}{u.categoria ? ` · ${u.categoria}` : ''}</span>
                        </div>
                        <div className={styles.rowActions}>
                          <span className={`badge ${u.activo ? 'badge-success' : 'badge-danger'}`}>
                            {u.activo ? 'Activo' : 'Suspendido'}
                          </span>
                          {u.id !== user?.id && (
                            <button
                              className={`btn btn-sm ${u.activo ? 'btn-danger' : 'btn-outline'}`}
                              disabled={busy}
                              onClick={() => toggleUser(u)}
                            >
                              {u.activo ? 'Suspender' : 'Reactivar'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'publicaciones' && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Moderar Publicaciones (Chambas)</h2>
                    <select className="form-control" style={{ width: 180 }} value={jobEstado} onChange={(e) => setJobEstado(e.target.value)}>
                      <option value="">Todos los estados</option>
                      <option value="activa">Activas</option>
                      <option value="en_proceso">En proceso</option>
                      <option value="finalizada">Finalizadas</option>
                      <option value="cancelada">Canceladas</option>
                    </select>
                  </div>
                  <div className={styles.list}>
                    {jobs.map((j) => (
                      <div key={j.id} className={styles.rowItem}>
                        <div className={styles.rowInfo}>
                          <strong>{j.titulo} <span className="badge badge-primary">{j.categoria}</span></strong>
                          <span>Cliente: {j.cliente_nombre} ({j.cliente_email}){j.colonia ? ` · 📍 ${j.colonia}` : ''}</span>
                          <p className={styles.descText}>{j.descripcion}</p>
                        </div>
                        <div className={styles.rowActions}>
                          <span className="badge badge-gray">{j.estado}</span>
                          <Link to={`/trabajo/${j.id}`} className="btn btn-ghost btn-sm">Ver</Link>
                          {j.estado === 'activa' ? (
                            <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => moderateJob(j, 'cancelada')}>Cancelar</button>
                          ) : j.estado === 'cancelada' ? (
                            <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => moderateJob(j, 'activa')}>Reactivar</button>
                          ) : null}
                          <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => deleteJob(j)}>Eliminar</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'categorias' && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Categorías de Oficios</h2>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setCatForm({ nombre: '', icono: '🔧', descripcion: '' });
                        setCatModal({ mode: 'create' });
                      }}
                    >
                      + Nueva categoría
                    </button>
                  </div>
                  <div className={styles.list}>
                    {categories.map((c) => (
                      <div key={c.id} className={styles.rowItem}>
                        <div className={styles.rowInfo}>
                          <strong>{c.icono} {c.nombre}</strong>
                          <span>{c.descripcion || 'Sin descripción'}</span>
                          <small>{c.total_trabajadores} trabajadores · {c.total_chambas} chambas</small>
                        </div>
                        <div className={styles.rowActions}>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setCatForm({ nombre: c.nombre, icono: c.icono || '🔧', descripcion: c.descripcion || '' });
                              setCatModal({ mode: 'edit', item: c });
                            }}
                          >
                            Editar
                          </button>
                          <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => deleteCategory(c)}>
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal: Categoría */}
      {catModal && (
        <Modal title={catModal.mode === 'create' ? 'Nueva Categoría' : 'Editar Categoría'} onClose={() => setCatModal(null)}>
          <form onSubmit={saveCategory} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label">Nombre *</label>
              <input className="form-control" required value={catForm.nombre} onChange={(e) => setCatForm((p) => ({ ...p, nombre: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Ícono (emoji)</label>
              <input className="form-control" value={catForm.icono} onChange={(e) => setCatForm((p) => ({ ...p, icono: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Descripción</label>
              <textarea className="form-control" rows={3} value={catForm.descripcion} onChange={(e) => setCatForm((p) => ({ ...p, descripcion: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setCatModal(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Revisión de Verificación */}
      {reviewModal?.type === 'verif' && (
        <Modal title={`Verificar a ${reviewModal.item.usuario_nombre}`} onClose={() => setReviewModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className={styles.docLinks}>
              <a href={mediaUrl(reviewModal.item.documento_frontal_url)} target="_blank" rel="noreferrer">📄 Abrir documento frontal</a>
              {reviewModal.item.documento_posterior_url && (
                <a href={mediaUrl(reviewModal.item.documento_posterior_url)} target="_blank" rel="noreferrer">📄 Abrir reverso</a>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Observaciones</label>
              <textarea className="form-control" rows={3} value={obsText} onChange={(e) => setObsText(e.target.value)} placeholder="Notas de aprobación o motivo de rechazo..." />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
              <button className="btn btn-danger" disabled={busy} onClick={() => handleReviewVerification('rechazada')}>Rechazar</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => handleReviewVerification('aprobada')}>✅ Aprobar</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Atención de Reporte */}
      {reviewModal?.type === 'report' && (
        <Modal title={`Atender reporte: ${reviewModal.item.motivo}`} onClose={() => setReviewModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              Usuario reportado: <strong>{reviewModal.item.reportado_nombre}</strong>
            </p>
            <p style={{ fontSize: 'var(--font-size-sm)' }}>{reviewModal.item.descripcion}</p>
            <div className="form-group">
              <label className="form-label">Resolución / Notas del administrador</label>
              <textarea className="form-control" rows={3} value={obsText} onChange={(e) => setObsText(e.target.value)} placeholder="Acciones tomadas o notas..." />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--font-size-sm)' }}>
              <input type="checkbox" checked={suspendChecked} onChange={(e) => setSuspendChecked(e.target.checked)} />
              Suspender cuenta de {reviewModal.item.reportado_nombre}
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <button className="btn btn-ghost" disabled={busy} onClick={() => handleReviewReport('descartado')}>Descartar</button>
              <button className="btn btn-outline" disabled={busy} onClick={() => handleReviewReport('en_revision')}>En revisión</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => handleReviewReport('resuelto')}>✅ Resolver</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
