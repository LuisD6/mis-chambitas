import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import styles from './PublishJobPage.module.css';

const CATEGORIAS = ['Albañilería','Plomería','Electricidad','Loseta','Pintura','Carpintería','Herrería','Impermeabilización'];
const COLONIAS   = ['Centro','San Francisco','El Alto','La Cumbre','El Mirador','San Marcos','El Paraíso'];

export default function PublishJobPage() {
  const { token } = useAuth();
  const navigate  = useNavigate();

  const [titulo, setTitulo]         = useState('');
  const [categoria, setCategoria]   = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [colonia, setColonia]       = useState('');
  const [direccion, setDireccion]   = useState('');
  const [nivelPrecio, setNivelPrecio] = useState('economico');
  const [montoEst, setMontoEst]     = useState('');
  const [urgencia, setUrgencia]     = useState('programada');
  const [fecha, setFecha]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  // Resumen rápido
  const resumen = {
    oficio: categoria || '—',
    zona:   colonia   || '—',
    precio: nivelPrecio === 'economico' ? 'Económico (Hasta $500)'
          : nivelPrecio === 'moderado'  ? 'Moderado ($500-$1,500)'
          : 'Abierto a ofertas',
    fecha: fecha ? new Date(fecha+'T12:00:00').toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'}) : '—',
  };

  const handleSubmit = async () => {
    if (!titulo || !categoria || !descripcion) {
      setError('Por favor completa el título, categoría y descripción.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const presupuestos = {
        economico: { min: 0, max: 500 },
        moderado:  { min: 500, max: 1500 },
        abierto:   { min: 1500, max: null },
      };
      const { min, max } = presupuestos[nivelPrecio] || {};
      await api.post('/jobs', {
        titulo, descripcion, categoria,
        colonia, direccion_ref: direccion,
        presupuesto_min: min, presupuesto_max: max,
        nivel_precio: nivelPrecio,
        urgencia,
        fecha_deseada: fecha || null,
      }, token);
      navigate('/cliente/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.topBar}>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>←</button>
        <h1 className={styles.pageTitle}>Publicar nueva chamba</h1>
        <p className={styles.pageSub}>Describe tu problema y recibe propuestas de trabajadores cerca de ti.</p>
        <button className={styles.draftBtn}>💾 Guardar borrador</button>
      </div>

      <div className={styles.content}>
        <div className={styles.formCol}>

          {/* Sección 1 */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>📋</span> 1. Datos básicos del trabajo
            </h2>
            <div className={styles.fields}>
              <div className="form-group">
                <label className="form-label">Título de la solicitud</label>
                <div className={styles.inputWrap}>
                  <span className={styles.icon}>✏️</span>
                  <input className={`form-control ${styles.withIcon}`}
                    placeholder="Ej. Reparación de fuga de agua en baño principal"
                    value={titulo} onChange={e => setTitulo(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Categoría / Oficio requerido</label>
                <div className={styles.inputWrap}>
                  <span className={styles.icon}>🔧</span>
                  <select className={`form-control ${styles.withIcon}`}
                    value={categoria} onChange={e => setCategoria(e.target.value)}>
                    <option value="">Selecciona el oficio requerido</option>
                    {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* Sección 2 */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>📝</span> 2. Descripción y detalles
            </h2>
            <div className="form-group">
              <label className="form-label">Detalle del trabajo</label>
              <textarea className="form-control" rows={5}
                placeholder="Describe detalladamente el problema. Ejemplo: El lavabo gotea y necesito que el trabajador traiga herramientas. Yo ya compré el tubo."
                maxLength={500}
                value={descripcion} onChange={e => setDescripcion(e.target.value)} />
              <span className={styles.charCount}>{descripcion.length}/500</span>
            </div>
            <div className="form-group" style={{marginTop:'var(--space-4)'}}>
              <label className="form-label">Sube evidencias (fotos del problema o área a trabajar)</label>
              <div className={styles.uploadArea}>
                <span className={styles.uploadIcon}>📷</span>
                <p><strong>Toca para agregar fotos</strong></p>
                <p className={styles.uploadSub}>Sube hasta 4 fotos • Formatos: JPG, PNG • Máx. 5MB c/u</p>
              </div>
            </div>
          </section>

          {/* Sección 3 */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>📍</span> 3. Ubicación y logística
            </h2>
            <div className={styles.fields}>
              <div className="form-group">
                <label className="form-label">Zona / Colonia de Tlapa</label>
                <div className={styles.inputWrap}>
                  <span className={styles.icon}>📍</span>
                  <select className={`form-control ${styles.withIcon}`}
                    value={colonia} onChange={e => setColonia(e.target.value)}>
                    <option value="">Selecciona la colonia o zona</option>
                    {COLONIAS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Dirección o referencias (opcional)</label>
                <div className={styles.inputWrap}>
                  <span className={styles.icon}>🗺️</span>
                  <input className={`form-control ${styles.withIcon}`}
                    placeholder="Ej. A dos cuadras del mercado central"
                    value={direccion} onChange={e => setDireccion(e.target.value)} />
                </div>
                <p className={styles.privacyHint}>🔒 La dirección exacta solo será compartida cuando aceptes a un trabajador.</p>
              </div>
            </div>
          </section>

          {/* Sección 4 */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>💰</span> 4. Presupuesto y tiempo
            </h2>
            <div className="form-group">
              <label className="form-label">Presupuesto estimado</label>
              <div className={styles.priceBtns}>
                {[
                  { val:'economico', label:'$ Económico', sub:'Hasta $500' },
                  { val:'moderado',  label:'$$ Moderado', sub:'$500 – $1,500' },
                  { val:'abierto',   label:'$$$ Abierto a ofertas', sub:'Más de $1,500' },
                ].map(p => (
                  <button key={p.val}
                    className={`${styles.priceBtn} ${nivelPrecio===p.val?styles.priceBtnActive:''}`}
                    onClick={() => setNivelPrecio(p.val)}>
                    <strong>{p.label}</strong>
                    <span>{p.sub}</span>
                  </button>
                ))}
              </div>
              <div className={styles.inputWrap} style={{marginTop:'var(--space-3)'}}>
                <span className={styles.icon}>💲</span>
                <input className={`form-control ${styles.withIcon}`}
                  placeholder="Monto estimado (opcional)"
                  value={montoEst} onChange={e => setMontoEst(e.target.value)}
                  type="text" />
                <span className={styles.inputRight}>Ej. $500 – $800 MXN</span>
              </div>
            </div>

            <div className="form-group" style={{marginTop:'var(--space-5)'}}>
              <label className="form-label">Urgencia / Fecha de realización</label>
              <div className={styles.urgencyBtns}>
                {[
                  { val:'urgente',    label:'⚡ Urgente hoy', color: styles.urgRed },
                  { val:'esta_semana',label:'📅 Esta semana',  color: styles.urgYellow },
                  { val:'programada', label:'🗓️ Fecha programada', color: styles.urgGreen },
                ].map(u => (
                  <button key={u.val}
                    className={`${styles.urgBtn} ${urgencia===u.val?u.color:''}`}
                    onClick={() => setUrgencia(u.val)}>
                    {u.label}
                  </button>
                ))}
              </div>
              {urgencia === 'programada' && (
                <input className="form-control" type="date" value={fecha}
                  onChange={e => setFecha(e.target.value)}
                  style={{marginTop:'var(--space-3)'}} />
              )}
            </div>
          </section>

          {/* Resumen */}
          <section className={`${styles.section} ${styles.summarySection}`}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>📋</span> 5. Resumen rápido
            </h2>
            <div className={styles.summaryGrid}>
              {[
                { icon:'🔧', label:'Oficio',      val: resumen.oficio },
                { icon:'📍', label:'Zona',        val: resumen.zona },
                { icon:'💲', label:'Presupuesto', val: resumen.precio },
                { icon:'📅', label:'Fecha',       val: resumen.fecha },
              ].map(item => (
                <div key={item.label} className={styles.summaryItem}>
                  <span className={styles.sumIcon}>{item.icon}</span>
                  <span className={styles.sumLabel}>{item.label}</span>
                  <span className={styles.sumVal}>{item.val}</span>
                </div>
              ))}
            </div>
          </section>

          {error && <p className="error-msg" style={{textAlign:'center'}}>{error}</p>}

          <div className={styles.actionRow}>
            <button className="btn btn-outline btn-lg" onClick={() => navigate(-1)}>Cancelar</button>
            <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Publicando...' : '📨 Publicar trabajo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
