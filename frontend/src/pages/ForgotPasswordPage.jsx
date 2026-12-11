import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api.js';
import styles from './AuthPage.module.css';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);          // 1: pedir correo · 2: nueva contraseña
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const requestReset = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setLoading(true);
    try {
      const data = await api.post('/auth/forgot-password', { email });
      // En producción el token llega por correo; en demo lo devuelve la API.
      if (data.resetToken) {
        setToken(data.resetToken);
        setInfo('Verificamos tu correo. Crea tu nueva contraseña.');
        setStep(2);
      } else {
        setInfo(data.message || 'Revisa tu correo para continuar.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const doReset = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Las contraseñas no coinciden'); return; }
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres'); return; }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      navigate('/login', { replace: true });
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

        <h1 className={styles.title}>Recuperar contraseña</h1>
        <p className={styles.subtitle}>
          {step === 1
            ? 'Ingresa tu correo y te ayudamos a restablecerla.'
            : 'Crea una nueva contraseña para tu cuenta.'}
        </p>

        {step === 1 ? (
          <form onSubmit={requestReset} className={styles.form}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>✉️</span>
                <input type="email" className={`form-control ${styles.inputWithIcon}`}
                  placeholder="ejemplo@correo.com"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
            </div>
            {error && <p className="error-msg">{error}</p>}
            {info && <p className={styles.infoMsg}>{info}</p>}
            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
              {loading ? 'Enviando...' : 'Continuar'}
            </button>
          </form>
        ) : (
          <form onSubmit={doReset} className={styles.form}>
            {info && <p className={styles.infoMsg}>{info}</p>}
            <div className="form-group">
              <label className="form-label">Nueva contraseña</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>🔒</span>
                <input type={showPwd ? 'text' : 'password'} className={`form-control ${styles.inputWithIcon}`}
                  placeholder="Mínimo 8 caracteres"
                  value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" className={styles.eyeBtn} onClick={() => setShowPwd(v => !v)}>
                  {showPwd ? '🙈' : '👁️'}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Confirmar contraseña</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>🔒</span>
                <input type={showPwd ? 'text' : 'password'} className={`form-control ${styles.inputWithIcon}`}
                  placeholder="Repite la contraseña"
                  value={confirm} onChange={e => setConfirm(e.target.value)} required />
              </div>
            </div>
            {error && <p className="error-msg">{error}</p>}
            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
              {loading ? 'Guardando...' : 'Restablecer contraseña'}
            </button>
          </form>
        )}

        <p className={styles.switchLink}>
          ¿Recordaste tu contraseña? <Link to="/login">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}
