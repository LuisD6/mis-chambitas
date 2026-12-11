import { useState } from 'react';
import Modal from './Modal.jsx';
import api from '../services/api.js';

const MOTIVOS = [
  'Incumplimiento de horario o acuerdo',
  'Comportamiento inadecuado u ofensivo',
  'Posible fraude o cobro indebido',
  'Perfil o información falsa',
  'Otro motivo',
];

export default function ReportModal({ reportadoId, reportadoNombre, jobId, token, onClose, onSuccess }) {
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [descripcion, setDescripcion] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!descripcion.trim()) {
      setError('Describe brevemente lo sucedido.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await api.post('/reports', {
        reportado_id: reportadoId,
        job_id: jobId || undefined,
        motivo,
        descripcion: descripcion.trim(),
      }, token);
      onSuccess?.('Reporte enviado para revisión del administrador');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Reportar a ${reportadoNombre}`} onClose={onClose}>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="form-group">
          <label className="form-label">Motivo del reporte *</label>
          <select className="form-control" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            {MOTIVOS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Descripción detallada *</label>
          <textarea
            className="form-control"
            rows={4}
            maxLength={1000}
            required
            placeholder="Explica lo sucedido con el mayor detalle posible..."
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
        </div>
        {error && <p className="error-msg">{error}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-danger" disabled={saving}>
            {saving ? 'Enviando...' : '🚩 Enviar reporte'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
