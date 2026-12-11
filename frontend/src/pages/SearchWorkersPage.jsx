import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import WorkerCard from '../components/worker/WorkerCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import { COLONIAS as COLONIAS_TLAPA } from '../services/helpers.js';
import styles from './SearchWorkersPage.module.css';

const COLONIAS = ['Todas las colonias', ...COLONIAS_TLAPA];
const RATINGS  = [
  { label: '★ o más', val: 1 },
  { label: '★★ o más', val: 2 },
  { label: '★★★ o más', val: 3 },
  { label: '★★★★ o más', val: 4 },
  { label: '★★★★★', val: 5 },
];

export default function SearchWorkersPage() {
  const { user, token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [workers, setWorkers]     = useState([]);
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(false);
  const [q, setQ]                 = useState(searchParams.get('q') || '');
  const [colonia, setColonia]     = useState('');
  const [ratingMin, setRatingMin] = useState('');
  const [soloVerif, setSoloVerif] = useState(false);
  const [soloDisp, setSoloDisp]   = useState(false);
  const [orden, setOrden]         = useState('calificacion');
  const [favIds, setFavIds]       = useState(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage]           = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  const esCliente = user?.rol === 'cliente';
  const filtrosActivos = [colonia, ratingMin, soloVerif ? 'v' : '', soloDisp ? 'd' : ''].filter(Boolean).length;

  useEffect(() => {
    const urlQ = searchParams.get('q') || '';
    setQ(urlQ);
  }, [searchParams]);

  useEffect(() => {
    if (!esCliente) { setFavIds(new Set()); return; }
    api.get('/favorites/ids', token)
      .then(ids => setFavIds(new Set(ids)))
      .catch(() => {});
  }, [esCliente, token]);

  const toggleFavorite = async (workerId) => {
    const isFav = favIds.has(workerId);
    // optimista
    setFavIds(prev => {
      const next = new Set(prev);
      isFav ? next.delete(workerId) : next.add(workerId);
      return next;
    });
    try {
      if (isFav) await api.delete(`/favorites/${workerId}`, token);
      else await api.post('/favorites', { worker_id: workerId }, token);
    } catch {
      // revertir si falla
      setFavIds(prev => {
        const next = new Set(prev);
        isFav ? next.add(workerId) : next.delete(workerId);
        return next;
      });
    }
  };

  const fetchWorkers = useCallback(async (pageNum = 1, append = false) => {
    append ? setLoadingMore(true) : setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q)        params.set('q', q);
      if (colonia && colonia !== 'Todas las colonias') params.set('colonia', colonia);
      if (ratingMin) params.set('calificacion_min', ratingMin);
      if (soloVerif) params.set('solo_verificados', 'true');
      if (soloDisp)  params.set('solo_disponibles', 'true');
      params.set('orden', orden);
      params.set('page', pageNum);
      const data = await api.get(`/search/workers?${params}`);
      setWorkers(prev => append ? [...prev, ...data.workers] : data.workers);
      setTotal(data.total);
    } catch { if (!append) setWorkers([]); }
    finally  { append ? setLoadingMore(false) : setLoading(false); }
  }, [q, colonia, ratingMin, soloVerif, soloDisp, orden]);

  // Al cambiar filtros/orden: vuelve a página 1.
  useEffect(() => { setPage(1); fetchWorkers(1, false); }, [fetchWorkers]);

  const loadMore = () => { const next = page + 1; setPage(next); fetchWorkers(next, true); };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchWorkers();
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.layout}>

        {/* Fondo oscuro de la hoja de filtros (solo móvil) */}
        {showFilters && <div className={styles.sheetBackdrop} onClick={() => setShowFilters(false)} />}

        {/* Sidebar / hoja de filtros */}
        <aside className={`${styles.filters} ${showFilters ? styles.filtersOpen : ''}`}>
          <div className={styles.sheetHeader}>
            <h2>Filtros</h2>
            <button className={styles.sheetClose} aria-label="Cerrar filtros" onClick={() => setShowFilters(false)}>✕</button>
          </div>
          <div className={styles.filtersHeader}>
            <h2>Filtros de búsqueda</h2>
            <button className={styles.clearBtn}
              onClick={() => { setQ(''); setColonia(''); setRatingMin(''); setSoloVerif(false); setSoloDisp(false); }}>
              Limpiar filtros
            </button>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Oficio o especialidad</label>
            <div className={styles.searchInputWrap}>
              <span>🔍</span>
              <input className={`form-control ${styles.filterInput}`}
                placeholder="Ej: Plomero, Albañil, Pintor..."
                value={q} onChange={e => setQ(e.target.value)} />
              {q && <button className={styles.clearX} onClick={() => setQ('')}>✕</button>}
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Ubicación (Colonia)</label>
            <select className="form-control" value={colonia} onChange={e => setColonia(e.target.value)}>
              {COLONIAS.map(c => <option key={c}>{c}</option>)}
            </select>
            <div className={styles.tagRow}>
              {COLONIAS_TLAPA.slice(0, 6).map(b => (
                <button key={b} className={`${styles.tag} ${colonia===b?styles.tagActive:''}`}
                  onClick={() => setColonia(b===colonia ? '' : b)}>{b}</button>
              ))}
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Calificación mínima</label>
            <div className={styles.ratingBtns}>
              {RATINGS.map(r => (
                <button key={r.val}
                  className={`${styles.ratingBtn} ${ratingMin==r.val?styles.ratingBtnActive:''}`}
                  onClick={() => setRatingMin(ratingMin==r.val ? '' : r.val)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.switchLabel} onClick={() => setSoloVerif(v => !v)} style={{ cursor: 'pointer' }}>
              <span>🛡️ Solo mostrar verificados</span>
              <div className={`${styles.toggle} ${soloVerif?styles.toggleOn:''}`}>
                <div className={styles.toggleThumb} />
              </div>
            </label>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.switchLabel} onClick={() => setSoloDisp(v => !v)} style={{ cursor: 'pointer' }}>
              <span>🟢 Solo disponibles ahora</span>
              <div className={`${styles.toggle} ${soloDisp?styles.toggleOn:''}`}>
                <div className={styles.toggleThumb} />
              </div>
            </label>
          </div>

          <button className="btn btn-primary btn-full" onClick={() => { fetchWorkers(); setShowFilters(false); }}>
            Aplicar filtros
          </button>
        </aside>

        {/* Resultados */}
        <main className={styles.results}>
          <button className={styles.mobileFilterBtn} onClick={() => setShowFilters(true)}>
            🎛️ Filtros{filtrosActivos ? ` · ${filtrosActivos}` : ''}
          </button>
          <div className={styles.resultsHeader}>
            <div>
              <h1 className={styles.resultsTitle}>
                {q ? `Resultados para "${q}" en Tlapa de Comonfort`
                   : 'Trabajadores disponibles en Tlapa de Comonfort'}
              </h1>
              <p className={styles.resultsCount}>
                {loading ? 'Buscando...' : `${total} trabajador${total !== 1 ? 'es' : ''} encontrado${total !== 1 ? 's' : ''}`}
              </p>
            </div>
            <div className={styles.ordenWrap}>
              <label className={styles.filterLabel}>Ordenar por</label>
              <select className="form-control" value={orden} onChange={e => setOrden(e.target.value)}>
                <option value="calificacion">Mejor calificados</option>
                <option value="precio_asc">Menor precio</option>
                <option value="trabajos">Más trabajos</option>
              </select>
            </div>
          </div>

          {loading && <div className="spinner" />}

          {!loading && workers.length === 0 && (
            <div className={styles.empty}>
              <p>🔍 No encontramos trabajadores con esos filtros.</p>
              <p>Prueba ajustando los filtros o explora otras categorías.</p>
            </div>
          )}

          <div className={styles.workersList}>
            {workers.map(w => (
              <WorkerCard
                key={w.id}
                worker={w}
                isFavorite={favIds.has(w.id)}
                onToggleFavorite={esCliente ? toggleFavorite : undefined}
              />
            ))}
          </div>

          {!loading && workers.length < total && (
            <button className={`btn btn-outline ${styles.loadMore}`} onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Cargando...' : `Ver más (${total - workers.length} restantes)`}
            </button>
          )}
        </main>
      </div>
    </div>
  );
}
