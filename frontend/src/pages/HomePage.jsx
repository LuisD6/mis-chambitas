import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar.jsx';
import api, { mediaUrl } from '../services/api.js';
import styles from './HomePage.module.css';

const CATEGORIES = [
  { nombre: 'Albañilería', icono: '🧱', desc: 'Encuentra expertos' },
  { nombre: 'Plomería',    icono: '🔧', desc: 'Soluciones confiables' },
  { nombre: 'Electricidad',icono: '⚡', desc: 'Trabajos seguros' },
  { nombre: 'Loseta',      icono: '🪟', desc: 'Acabados perfectos' },
  { nombre: 'Pintura',     icono: '🎨', desc: 'Colores y calidad' },
  { nombre: 'Carpintería', icono: '🪵', desc: 'Madera y diseño' },
];

function Stars({ value = 0 }) {
  const numValue = Number(value) || 0;
  return (
    <span className="stars">
      {[1,2,3,4,5].map(i => <span key={i} style={{ opacity: i <= Math.round(numValue) ? 1 : 0.3 }}>★</span>)}
    </span>
  );
}

export default function HomePage() {
  const [query, setQuery]     = useState('');
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState(CATEGORIES);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/search/featured')
      .then(setFeatured)
      .catch(() => {});
    api.get('/search/categories')
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setCategories(rows.map((c) => ({
            nombre: c.nombre,
            icono: c.icono || '🔧',
            desc: c.descripcion || 'Especialistas locales',
          })));
        }
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/buscar-trabajadores?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className={styles.page}>
      <Navbar />

      {/* Hero */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroContainer}`}>
          <div className={styles.heroContent}>
            <span className={styles.heroPill}>🛡️ Comunidad segura y confiable</span>
            <h1 className={styles.heroTitle}>
              Encuentra trabajadores<br />
              confiables <span className={styles.heroAccent}>cerca de ti</span>
            </h1>
            <p className={styles.heroSub}>
              Plomeros, electricistas, albañiles y más,<br />calificados por la comunidad.
            </p>

            <form className={styles.searchBar} onSubmit={handleSearch}>
              <div className={styles.searchField}>
                <span className={styles.searchIcon}>🔨</span>
                <input
                  className={styles.searchInput}
                  placeholder="¿Qué oficio necesitas?"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </div>
              <div className={styles.searchField}>
                <span className={styles.searchIcon}>📍</span>
                <span className={styles.locationText}>Tlapa de Comonfort</span>
              </div>
              <button type="submit" className={`btn btn-accent ${styles.searchBtn}`}>
                🔍 BUSCAR
              </button>
            </form>

            <div className={styles.heroCtaRow}>
              <Link to="/buscar-trabajadores" className={styles.heroCtaCard}>
                <span className={styles.heroCtaIcon}>👥</span>
                <div>
                  <strong>Buscar trabajadores</strong>
                  <span>Encuentra al experto ideal</span>
                </div>
              </Link>
              <Link to="/cliente/publicar" className={`${styles.heroCtaCard} ${styles.heroCtaAccent}`}>
                <span className={styles.heroCtaIcon}>💼</span>
                <div>
                  <strong>Publicar trabajo</strong>
                  <span>Publica y recibe propuestas</span>
                </div>
              </Link>
            </div>
          </div>
          <div className={styles.heroImage}>
            <img src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=80" alt="Trabajadores" />
          </div>
        </div>
      </section>

      {/* Categorías */}
      <section className={styles.section}>
        <div className="container">
          <h2 className={styles.sectionTitle}>🔥 Categorías populares</h2>
          <div className={styles.categoriesGrid}>
            {categories.slice(0, 12).map(cat => (
              <Link
                key={cat.nombre}
                to={`/buscar-trabajadores?q=${encodeURIComponent(cat.nombre)}`}
                className={styles.categoryCard}
              >
                <span className={styles.categoryIcon}>{cat.icono}</span>
                <strong>{cat.nombre}</strong>
                <span>{cat.desc}</span>
              </Link>
            ))}
          </div>
          <div className={styles.seeAll}>
            <Link to="/buscar-trabajadores">Ver todas las categorías →</Link>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className={`${styles.section} ${styles.howSection}`}>
        <div className="container">
          <h2 className={styles.sectionTitle}>¿Cómo funciona?</h2>
          <div className={styles.howSteps}>
            {[
              { n:1, icon:'📋', title:'Cliente publica', desc:'Publica tu trabajo de forma rápida y sencilla.' },
              { n:2, icon:'👷', title:'Trabajador responde', desc:'Los trabajadores interesados te envían su propuesta.' },
              { n:3, icon:'⭐', title:'Se califica', desc:'Califica el trabajo y ayudas a la comunidad.' },
            ].map(step => (
              <div key={step.n} className={styles.howStep}>
                <div className={styles.howNum}>{step.n}</div>
                <div className={styles.howIcon}>{step.icon}</div>
                <strong>{step.title}</strong>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trabajadores destacados */}
      <section className={styles.section}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>⭐ Trabajadores destacados</h2>
            <Link to="/buscar-trabajadores" className={styles.seeAllLink}>Ver todos →</Link>
          </div>
          <div className={styles.featuredGrid}>
            {featured.length > 0 ? featured.map(w => (
              <div key={w.id} className={styles.featuredCard}>
                <div className={styles.fcAvatarWrap}>
                  {w.avatar_url
                    ? <img src={mediaUrl(w.avatar_url)} alt={w.nombre} className={`avatar avatar-lg ${styles.fcAvatar}`} />
                    : <div className={`avatar avatar-lg ${styles.fcAvatarFallback}`}>{w.nombre?.[0]}</div>
                  }
                </div>
                <div className={styles.fcInfo}>
                  <strong>{w.nombre}</strong>
                  <span className={styles.fcOficio}>{w.categoria}</span>
                  <Stars value={w.calificacion_promedio} />
                  <span className={styles.fcRating}>{Number(w.calificacion_promedio||0).toFixed(1)} ({w.total_resenas||0})</span>
                  {w.nivel_verificacion === 'verificado' && (
                    <span className="badge badge-success">✓ Verificado</span>
                  )}
                  {w.colonia && <span className={styles.fcZona}>📍 {w.colonia}</span>}
                  {w.precio_visita && <span className={styles.fcPrecio}>Desde ${w.precio_visita}</span>}
                </div>
                <Link to={`/trabajador/${w.id}`} className="btn btn-outline btn-sm" style={{marginTop:'auto'}}>
                  Ver perfil
                </Link>
              </div>
            )) : (
              // Fallback cards mientras carga
              [1,2,3].map(i => (
                <div key={i} className={`${styles.featuredCard} ${styles.skeleton}`} />
              ))
            )}
          </div>
        </div>
      </section>

      {/* CTA Trabajador */}
      <section className={styles.ctaBanner}>
        <div className="container">
          <div className={styles.ctaInner}>
            <div className={styles.ctaText}>
              <h2>¿Eres experto en algún oficio?</h2>
              <p>Aumenta tus clientes hoy mismo y haz crecer tu negocio.</p>
            </div>
            <Link to="/registro/rol" className="btn btn-accent btn-lg">
              👷 REGISTRARME COMO TRABAJADOR
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className="container">
          <div className={styles.footerGrid}>
            <div>
              <div className={styles.footerLogo}>🏠 Mis Chambitas</div>
              <p className={styles.footerTagline}>Conecta. Confía. Construye.</p>
              <p className={styles.footerSub}>Hecho en Tlapa de Comonfort, Guerrero.</p>
            </div>
            <div>
              <h4>Enlaces</h4>
              <ul className={styles.footerLinks}>
                <li><Link to="/">Inicio</Link></li>
                <li><Link to="/buscar-trabajadores">Buscar trabajadores</Link></li>
                <li><Link to="/cliente/publicar">Publicar trabajo</Link></li>
              </ul>
            </div>
            <div>
              <h4>Ayuda</h4>
              <ul className={styles.footerLinks}>
                <li><a href="mailto:soporte@mischambitas.mx">Centro de ayuda</a></li>
                <li><a href="mailto:soporte@mischambitas.mx">Contacto</a></li>
                <li><Link to="/buscar-trabajadores">Buscar trabajadores</Link></li>
              </ul>
            </div>
            <div>
              <h4>Empezar</h4>
              <ul className={styles.footerLinks}>
                <li><Link to="/registro/rol">Crear cuenta</Link></li>
                <li><Link to="/login">Iniciar sesión</Link></li>
              </ul>
            </div>
          </div>
          <div className={styles.footerBottom}>
            © 2026 Mis Chambitas. Todos los derechos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}
