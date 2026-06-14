import { useNavigate } from 'react-router-dom';
import styles from './RoleSelectPage.module.css';

export default function RoleSelectPage() {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>🏠 <strong>Mis Chambitas</strong></div>
        <p className={styles.sub}>Conecta con talento local</p>

        <h1 className={styles.title}>Primer Paso: Selección de Rol</h1>

        <div className={styles.desc}>
          <h3>¿Cómo quieres usar la plataforma?</h3>
          <p>Separar los flujos desde el inicio permite personalizar los formularios y el lenguaje.</p>
          <ul>
            <li><strong>Quiero trabajar:</strong> Enfocado en habilidades y portafolio.</li>
            <li><strong>Quiero contratar:</strong> Enfocado en búsqueda y publicación.</li>
          </ul>
        </div>

        <div className={styles.roles}>
          <button
            className={styles.roleCard}
            onClick={() => navigate('/registro?rol=trabajador')}
          >
            <span className={styles.roleIcon}>🔨</span>
            <strong>Trabajador</strong>
            <span>Ofrezco mis servicios</span>
          </button>

          <button
            className={`${styles.roleCard} ${styles.roleCardActive}`}
            onClick={() => navigate('/registro?rol=cliente')}
          >
            <span className={styles.roleIcon}>👔</span>
            <strong>Cliente</strong>
            <span>Busco contratar</span>
          </button>
        </div>

        <p className={styles.loginLink}>
          ¿Ya tienes cuenta? <a href="/login">Inicia sesión</a>
        </p>
      </div>
    </div>
  );
}
