import { Link } from 'react-router-dom';
import { mediaUrl } from '../../services/api.js';
import { waLink } from '../../services/helpers.js';
import styles from './WorkerCard.module.css';

function Stars({ value = 0 }) {
  const numValue = Number(value) || 0;
  return (
    <span className="stars">
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ opacity: i <= Math.round(numValue) ? 1 : 0.25 }}>★</span>
      ))}
    </span>
  );
}

export default function WorkerCard({ worker, isFavorite, onToggleFavorite }) {
  const {
    id, nombre, avatar_url, categoria, colonia, disponible, telefono,
    precio_visita, nivel_verificacion, calificacion_promedio, total_resenas,
  } = worker;

  const verificado = nivel_verificacion === 'verificado';
  const wa = waLink(telefono, `Hola ${nombre}, te contacto desde Mis Chambitas. Necesito tus servicios de ${categoria}.`);

  return (
    <div className={styles.card}>
      <div className={styles.avatarWrap}>
        {avatar_url
          ? <img src={mediaUrl(avatar_url)} alt={nombre} className={`avatar avatar-lg ${styles.avatar}`} />
          : <div className={`avatar avatar-lg ${styles.avatarFallback}`}>{nombre?.[0]}</div>
        }
        {disponible && <span className={styles.onlineDot} title="Disponible ahora" />}
      </div>

      <div className={styles.info}>
        <div className={styles.headerRow}>
          <h3 className={styles.name}>{nombre}</h3>
          {verificado && <span className="badge badge-success">✓ Verificado</span>}
          {onToggleFavorite && (
            <button
              className={styles.favBtn}
              title={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              onClick={() => onToggleFavorite(id)}
            >
              {isFavorite ? '❤️' : '🤍'}
            </button>
          )}
        </div>
        <p className={styles.categoria}>{categoria}</p>
        <div className={styles.ratingRow}>
          <Stars value={calificacion_promedio} />
          <span className={styles.ratingNum}>{Number(calificacion_promedio || 0).toFixed(1)}</span>
          <span className={styles.reviews}>({total_resenas || 0} reseñas)</span>
        </div>
        {colonia && <p className={styles.location}>📍 {colonia}</p>}
      </div>

      <div className={styles.rightCol}>
        {precio_visita && (
          <div className={styles.price}>
            <span className={styles.priceLabel}>Desde</span>
            <span className={styles.priceVal}>${precio_visita}</span>
            <span className={styles.priceUnit}>la visita</span>
          </div>
        )}
        <div className={styles.btns}>
          <Link to={`/trabajador/${id}`} className="btn btn-outline btn-sm">Ver perfil completo</Link>
          {wa ? (
            <a href={wa} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              <span>💬</span> Contactar
            </a>
          ) : (
            <Link to={`/trabajador/${id}`} className="btn btn-primary btn-sm">
              <span>💬</span> Contactar
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
