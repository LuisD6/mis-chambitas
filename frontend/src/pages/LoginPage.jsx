import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import styles from './AuthPage.module.css';

export default function LoginPage() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.post('/auth/login', { email, password });
      login(data.token, data.user);
      if (data.user.rol === 'cliente')    navigate('/cliente/dashboard');
      else if (data.user.rol === 'trabajador') navigate('/trabajador/perfil');
      else navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <Link to="/" className={styles.logo}>🏠 <strong>Chambita</strong></Link>
          <p className={styles.sub}>Conecta con talento local</p>
        </div>

        <h1 className={styles.title}>Bienvenido de nuevo</h1>
        <p className={styles.subtitle}>Inicia sesión para continuar</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon}>✉️</span>
              <input
                type="email"
                className={`form-control ${styles.inputWithIcon}`}
                placeholder="ejemplo@correo.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon}>🔒</span>
              <input
                type={showPwd ? 'text' : 'password'}
                className={`form-control ${styles.inputWithIcon}`}
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button type="button" className={styles.eyeBtn} onClick={() => setShowPwd(v => !v)}>
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div className={styles.rememberRow}>
            <label className={styles.checkLabel}>
              <input type="checkbox" /> Recordarme
            </label>
            <a href="#" className={styles.forgotLink}>¿Olvidaste tu contraseña?</a>
          </div>

          {error && <p className="error-msg">{error}</p>}

          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </button>
        </form>

        <div className={styles.dividerRow}>
          <hr className={styles.hr}/><span>O continúa con</span><hr className={styles.hr}/>
        </div>

        <div className={styles.socialBtns}>
          <button className={styles.socialBtn}>
            <span>🔵</span> Continuar con Facebook
          </button>
          <button className={styles.socialBtn}>
            <span>🔴</span> Continuar con Google
          </button>
        </div>

        <p className={styles.switchLink}>
          ¿Aún no tienes una cuenta? <Link to="/registro/rol">Crear cuenta</Link>
        </p>
        <p className={styles.terms}>
          Al iniciar sesión, aceptas nuestros <a href="#">Términos y Condiciones</a>
        </p>
      </div>
    </div>
  );
}
