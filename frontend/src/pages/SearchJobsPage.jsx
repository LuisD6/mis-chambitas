import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { mediaUrl } from '../services/api.js';
import { COLONIAS as COLONIAS_TLAPA, CATEGORIAS, budgetLabel, timeSince as since } from '../services/helpers.js';
import styles from './SearchJobsPage.module.css';

const COLONIAS = ['Todas las colonias', ...COLONIAS_TLAPA];
const URGENCIAS = [
  { val: '', label: 'Cualquier fecha' },
  { val: 'urgente', label: 'Urgente (Hoy o mañana) ⚡' },
  { val: 'esta_semana', label: 'Esta semana' },
  { val: 'programada', label: 'Fecha programada' },
];

function JobCard({ job, onApply, applied }) {
  const urgencyColor = { urgente: 'badge-danger', esta_semana: 'badge-warning', programada: 'badge-primary' };
  return (
    <div className={styles.jobCard}>
      {job.imagenes?.[0] && (
        <img src={mediaUrl(job.imagenes[0])} alt={job.titulo} className={styles.jobImg} />
      )}
      <div className={styles.jobBody}>
        <div className={styles.jobTopRow}>
          {job.urgencia && (
            <span className={`badge ${urgencyColor[job.urgencia] || 'badge-gray'}`}>
              {job.urgencia === 'urgente' ? '⚡ Urgente' : job.urgencia === 'esta_semana' ? 'Esta semana' : 'Programado'}
            </span>
          )}
          <span className="badge badge-primary">{job.categoria}</span>
          {job.cliente_verificado && <span className="badge badge-success">✓ Cliente verificado</span>}
        </div>
        <h3 className={styles.jobTitle}>{job.titulo}</h3>
        <p className={styles.jobDesc}>{job.descripcion}</p>
        <div className={styles.jobMeta}>
          {job.colonia && <span>📍 {job.colonia}</span>}
          {job.fecha_deseada && <span>📅 {new Date(job.fecha_deseada).toLocaleDateString('es-MX',{day:'numeric',month:'long'})}</span>}
          <span className={styles.jobAge}>Publicado hace {since(job.created_at)}</span>
        </div>
      </div>
      <div className={styles.jobRight}>
        <div className={styles.jobBudget}>
          <span className={styles.budgetLabel}>Presupuesto</span>
          <span className={styles.budgetVal}>{budgetLabel(job)}</span>
          <span className={styles.budgetSub}>
            {job.nivel_precio === 'whatsapp'
              ? 'Acordar directo en WhatsApp'
              : job.nivel_precio === 'cotizar'
              ? 'Propón tu cotización'
              : 'Presupuesto de referencia'}
          </span>
        </div>
        <div className={styles.jobActions}>
          <Link to={`/trabajo/${job.id}`} className="btn btn-outline btn-sm">👁️ Ver detalle</Link>
          {applied ? (
            <button className="btn btn-ghost btn-sm" disabled>✅ Ya postulado</button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => onApply(job)}>
              📨 Postularme
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ApplyModal({ job, onClose, onSubmit }) {
  const [precio, setPrecio]   = useState('');
  const [tiempo, setTiempo]   = useState('');
  const [mensaje, setMensaje] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    await onSubmit(job.id, { precio, tiempo_est: tiempo, mensaje });
    setLoading(false);
    onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <h3>Enviar propuesta</h3>
        <p className={styles.modalJob}>{job.titulo}</p>
        <div className={styles.modalFields}>
          <div className="form-group">
            <label className="form-label">Precio propuesto MXN (opcional)</label>
            <input className="form-control" type="number" placeholder="Ej. 1200 (o vacío para cotizar)"
              value={precio} onChange={e => setPrecio(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Tiempo estimado</label>
            <input className="form-control" placeholder="Ej. 2 días, 3 horas"
              value={tiempo} onChange={e => setTiempo(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Mensaje</label>
            <textarea className="form-control" rows={4}
              placeholder="Describe tu propuesta, experiencia y por qué eres el indicado..."
              value={mensaje} onChange={e => setMensaje(e.target.value)} />
          </div>
        </div>
        <div className={styles.modalBtns}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={submit} disabled={loading || !mensaje.trim()}>
            {loading ? 'Enviando...' : 'Enviar propuesta'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SearchJobsPage() {
  const { token } = useAuth();
  const [jobs, setJobs]         = useState([]);
  const [total, setTotal]       = useState(0);
  const [loading, setLoading]   = useState(false);
  const [categories, setCategories] = useState(CATEGORIAS);
  const [categoria, setCategoria] = useState('');
  const [colonia, setColonia]   = useState('');
  const [urgencia, setUrgencia] = useState('');
  const [precioMin, setPrecioMin] = useState(200);
  const [precioMax, setPrecioMax] = useState(5000);
  const [orden, setOrden]       = useState('reciente');
  const [applyJob, setApplyJob] = useState(null);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const filtrosActivos = [categoria, colonia, urgencia].filter(Boolean).length;

  useEffect(() => {
    api.get('/search/categories')
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) setCategories(rows.map((r) => r.nombre));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) return;
    api.get('/workers/me/applications', token)
      .then(apps => setAppliedIds(new Set(apps.map(a => a.job_id))))
      .catch(() => {});
  }, [token]);

  const fetchJobs = useCallback(async (pageNum = 1, append = false) => {
    append ? setLoadingMore(true) : setLoading(true);
    try {
      const p = new URLSearchParams();
      if (categoria) p.set('categoria', categoria);
      if (colonia && colonia !== 'Todas las colonias') p.set('colonia', colonia);
      if (urgencia)  p.set('urgencia', urgencia);
      p.set('precio_min', precioMin);
      p.set('precio_max', precioMax);
      p.set('orden', orden);
      p.set('page', pageNum);
      const data = await api.get(`/jobs?${p}`);
      setJobs(prev => append ? [...prev, ...data.jobs] : data.jobs);
      setTotal(data.total);
    } catch { if (!append) setJobs([]); }
    finally  { append ? setLoadingMore(false) : setLoading(false); }
  }, [categoria, colonia, urgencia, precioMin, precioMax, orden]);

  // Al cambiar filtros/orden: vuelve a página 1.
  useEffect(() => { setPage(1); fetchJobs(1, false); }, [fetchJobs]);

  const loadMore = () => { const next = page + 1; setPage(next); fetchJobs(next, true); };

  const handleApply = async (jobId, body) => {
    try {
      await api.post(`/jobs/${jobId}/apply`, body, token);
      setAppliedIds(prev => new Set(prev).add(jobId));
      alert('¡Propuesta enviada con éxito!');
    } catch (err) { alert(err.message); }
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.layout}>

        {/* Fondo oscuro de la hoja de filtros (solo móvil) */}
        {showFilters && <div className={styles.sheetBackdrop} onClick={() => setShowFilters(false)} />}

        {/* Filtros (sidebar en escritorio, hoja deslizante en móvil) */}
        <aside className={`${styles.filters} ${showFilters ? styles.filtersOpen : ''}`}>
          <div className={styles.sheetHeader}>
            <h2>Filtros</h2>
            <button className={styles.sheetClose} aria-label="Cerrar filtros" onClick={() => setShowFilters(false)}>✕</button>
          </div>
          <div className={styles.filtersHeader}>
            <h2>Filtros de solicitudes</h2>
            <button className={styles.clearBtn}
              onClick={() => { setCategoria(''); setColonia(''); setUrgencia(''); setPrecioMin(200); setPrecioMax(5000); }}>
              Limpiar
            </button>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Categoría de oficio</label>
            <select className="form-control" value={categoria} onChange={e => setCategoria(e.target.value)}>
              <option value="">Selecciona tu oficio</option>
              {categories.map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Ubicación / Zona</label>
            <select className="form-control" value={colonia} onChange={e => setColonia(e.target.value)}>
              {COLONIAS.map(c => <option key={c}>{c}</option>)}
            </select>
            <div className={styles.tagRow}>
              {COLONIAS_TLAPA.slice(0, 6).map(b => (
                <button key={b} className={`${styles.tag} ${colonia===b?styles.tagActive:''}`}
                  onClick={() => setColonia(b===colonia?'':b)}>{b}</button>
              ))}
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Rango de presupuesto</label>
            <div className={styles.rangeRow}>
              <div className={styles.rangeInput}>
                <span>$</span>
                <input type="number" className="form-control" value={precioMin}
                  onChange={e => setPrecioMin(+e.target.value)} min={0} />
              </div>
              <span>–</span>
              <div className={styles.rangeInput}>
                <span>$</span>
                <input type="number" className="form-control" value={precioMax}
                  onChange={e => setPrecioMax(+e.target.value)} min={0} />
              </div>
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Fecha de requerimiento</label>
            <select className="form-control" value={urgencia} onChange={e => setUrgencia(e.target.value)}>
              {URGENCIAS.map(u => <option key={u.val} value={u.val}>{u.label}</option>)}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Urgencia</label>
            {['urgente','esta_semana','programada'].map(u => (
              <label key={u} className={styles.checkLabel}>
                <input type="checkbox" checked={urgencia===u}
                  onChange={() => setUrgencia(urgencia===u?'':u)} />
                {u === 'urgente' ? '⚡ Urgente (Hoy o mañana)'
                  : u === 'esta_semana' ? '📅 Esta semana'
                  : '🗓️ Este mes'}
              </label>
            ))}
          </div>

          <button className="btn btn-primary btn-full" onClick={() => { fetchJobs(); setShowFilters(false); }}>Aplicar filtros</button>
        </aside>

        {/* Resultados */}
        <main className={styles.results}>
          <button className={styles.mobileFilterBtn} onClick={() => setShowFilters(true)}>
            🎛️ Filtros{filtrosActivos ? ` · ${filtrosActivos}` : ''}
          </button>
          <div className={styles.resultsHeader}>
            <div>
              <h1 className={styles.resultsTitle}>
                Encuentra trabajos disponibles en Tlapa de Comonfort
              </h1>
              <p className={styles.resultsCount}>
                {loading ? 'Buscando...' : `Hay ${total} solicitudes activas`}
              </p>
            </div>
            <select className="form-control" value={orden} onChange={e => setOrden(e.target.value)}
              style={{width:'180px'}}>
              <option value="reciente">Más recientes</option>
              <option value="precio_asc">Menor presupuesto</option>
              <option value="precio_desc">Mayor presupuesto</option>
            </select>
          </div>

          {loading && <div className="spinner" />}

          <div className={styles.jobsList}>
            {jobs.map(j => (
              <JobCard key={j.id} job={j} onApply={setApplyJob} applied={appliedIds.has(j.id)} />
            ))}
          </div>

          {!loading && jobs.length < total && (
            <button className={`btn btn-outline ${styles.loadMore}`} onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Cargando...' : `Ver más (${total - jobs.length} restantes)`}
            </button>
          )}

          {!loading && jobs.length === 0 && (
            <div className={styles.empty}>
              <p>🔍 No hay solicitudes con esos filtros.</p>
              <p>Prueba ajustando los filtros o cambia de categoría.</p>
            </div>
          )}

          <div className={styles.tipBar}>
            💡 <strong>Consejo:</strong> Postúlate solo a los trabajos que puedes realizar y responde rápido para tener más oportunidades.
            <Link to="/trabajador/perfil?seccion=postulaciones" className={styles.tipBtn}>Ver mis postulaciones →</Link>
          </div>
        </main>
      </div>

      {applyJob && (
        <ApplyModal job={applyJob} onClose={() => setApplyJob(null)} onSubmit={handleApply} />
      )}
    </div>
  );
}
