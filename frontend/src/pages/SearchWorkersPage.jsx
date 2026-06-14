import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import WorkerCard from '../components/worker/WorkerCard.jsx';
import api from '../services/api.js';
import styles from './SearchWorkersPage.module.css';

const COLONIAS = ['Todas las colonias', 'Centro', 'San Francisco', 'El Alto', 'La Cumbre', 'El Mirador'];
const RATINGS  = [
  { label: '★ o más', val: 1 },
  { label: '★★ o más', val: 2 },
  { label: '★★★ o más', val: 3 },
  { label: '★★★★ o más', val: 4 },
  { label: '★★★★★', val: 5 },
];

export default function SearchWorkersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [workers, setWorkers]     = useState([]);
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(false);
  const [q, setQ]                 = useState(searchParams.get('q') || '');
  const [colonia, setColonia]     = useState('');
  const [ratingMin, setRatingMin] = useState('');
  const [soloVerif, setSoloVerif] = useState(false);
  const [orden, setOrden]         = useState('calificacion');

  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q)        params.set('q', q);
      if (colonia && colonia !== 'Todas las colonias') params.set('colonia', colonia);
      if (ratingMin) params.set('calificacion_min', ratingMin);
      if (soloVerif) params.set('solo_verificados', 'true');
      params.set('orden', orden);
      const data = await api.get(`/search/workers?${params}`);
      setWorkers(data.workers);
      setTotal(data.total);
    } catch { setWorkers([]); }
    finally  { setLoading(false); }
  }, [q, colonia, ratingMin, soloVerif, orden]);

  useEffect(() => { fetchWorkers(); }, [fetchWorkers]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchWorkers();
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.layout}>

        {/* Sidebar filtros */}
        <aside className={styles.filters}>
          <div className={styles.filtersHeader}>
            <h2>Filtros de búsqueda</h2>
            <button className={styles.clearBtn}
              onClick={() => { setQ(''); setColonia(''); setRatingMin(''); setSoloVerif(false); }}>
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
              {['Centro','San Francisco','El Alto','La Cumbre','El Mirador'].map(b => (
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
            <label className={styles.switchLabel}>
              <span>🛡️ Solo mostrar verificados</span>
              <div className={`${styles.toggle} ${soloVerif?styles.toggleOn:''}`}
                onClick={() => setSoloVerif(v => !v)}>
                <div className={styles.toggleThumb} />
              </div>
            </label>
          </div>

          <button className="btn btn-primary btn-full" onClick={fetchWorkers}>
            Aplicar filtros
          </button>
        </aside>

        {/* Resultados */}
        <main className={styles.results}>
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
            {workers.map(w => <WorkerCard key={w.id} worker={w} />)}
          </div>
        </main>
      </div>
    </div>
  );
}
