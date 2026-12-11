import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import styles from './AuthPage.module.css';

export default function RegisterPage() {
  const [params]    = useSearchParams();
  const rolDefault  = params.get('rol') || 'cliente';
  const [nombre, setNombre]     = useState('');
  const [email, setEmail]       = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { login } = useAuth();
  const navigate   = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Las contraseñas no coinciden'); return; }
    if (password.length < 8)  { setError('La contraseña debe tener al menos 8 caracteres'); return; }
    setLoading(true);
    try {
      const data = await api.post('/auth/registro', { nombre, email, password, rol: rolDefault, telefono });
      login(data.token, data.user);
      if (data.user.rol === 'cliente')    navigate('/cliente/dashboard');
      else navigate('/trabajador/perfil');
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

        <h1 className={styles.title}>Crear una cuenta</h1>
        <p className={styles.subtitle}>Completa tus datos para comenzar</p>

        {rolDefault && (
          <div className={styles.rolPill}>
            {rolDefault === 'trabajador' ? '🔨 Registrándote como Trabajador' : '👔 Registrándote como Cliente'}
            <Link to="/registro/rol" className={styles.changeRol}>Cambiar</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="form-group">
            <label className="form-label">Nombre de usuario</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon}>👤</span>
              <input type="text" className={`form-control ${styles.inputWithIcon}`}
                placeholder="Ingresa tu nombre completo"
                value={nombre} onChange={e => setNombre(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon}>✉️</span>
              <input type="email" className={`form-control ${styles.inputWithIcon}`}
                placeholder="Ingresa tu correo electrónico"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Teléfono (WhatsApp)</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon}>📱</span>
              <input type="tel" className={`form-control ${styles.inputWithIcon}`}
                placeholder="10 dígitos, ej. 7571234567"
                value={telefono} onChange={e => setTelefono(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon}>🔒</span>
              <input type={showPwd ? 'text' : 'password'}
                className={`form-control ${styles.inputWithIcon}`}
                placeholder="Crea una contraseña"
                value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" className={styles.eyeBtn} onClick={() => setShowPwd(v=>!v)}>
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Confirmar contraseña</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputIcon}>🔒</span>
              <input type={showPwd ? 'text' : 'password'}
                className={`form-control ${styles.inputWithIcon}`}
                placeholder="Confirma tu contraseña"
                value={confirm} onChange={e => setConfirm(e.target.value)} required />
            </div>
          </div>

          {error && <p className="error-msg">{error}</p>}

          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <p className={styles.switchLink}>
          ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
        <p className={styles.terms}>
          Al crear una cuenta, aceptas nuestros Términos y Condiciones
        </p>
      </div>
    </div>
  );
}
