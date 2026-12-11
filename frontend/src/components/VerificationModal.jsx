import { useState } from 'react';
import Modal from './Modal.jsx';
import api from '../services/api.js';

export default function VerificationModal({ token, onClose, onSuccess }) {
  const [tipoDoc, setTipoDoc] = useState('INE');
  const [numDoc, setNumDoc] = useState('');
  const [frontUrl, setFrontUrl] = useState('');
  const [backUrl, setBackUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!frontUrl.trim()) {
      setError('Ingresa la URL de tu documento frontal.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const created = await api.post('/verifications', {
        tipo_documento: tipoDoc,
        numero_documento: numDoc.trim() || null,
        documento_frontal_url: frontUrl.trim(),
        documento_posterior_url: backUrl.trim() || null,
      }, token);
      onSuccess?.(created);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Solicitar Verificación de Identidad" onClose={onClose}>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          Tus documentos solo son visibles para el equipo administrador de Mis Chambitas.
        </p>
        <div className="form-group">
          <label className="form-label">Tipo de documento *</label>
          <select className="form-control" value={tipoDoc} onChange={(e) => setTipoDoc(e.target.value)}>
            <option value="INE">INE / Credencial para votar</option>
            <option value="Pasaporte">Pasaporte</option>
            <option value="Licencia">Licencia de conducir</option>
            <option value="Comprobante de domicilio">Comprobante de domicilio</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Folio o número (opcional)</label>
          <input
            type="text"
            className="form-control"
            placeholder="Ej. INE-GRO-12345"
            value={numDoc}
            onChange={(e) => setNumDoc(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">URL de foto frontal *</label>
          <input
            type="url"
            className="form-control"
            required
            placeholder="https://..."
            value={frontUrl}
            onChange={(e) => setFrontUrl(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">URL de foto reverso (opcional)</label>
          <input
            type="url"
            className="form-control"
            placeholder="https://..."
            value={backUrl}
            onChange={(e) => setBackUrl(e.target.value)}
          />
        </div>
        {error && <p className="error-msg">{error}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Enviando...' : '🛡️ Enviar para revisión'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
