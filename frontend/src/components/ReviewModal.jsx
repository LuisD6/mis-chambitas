import { useState } from 'react';

// Modal de reseña reutilizable (cliente→trabajador o viceversa).
// onSubmit({ calificacion, comentario }) debe devolver true si tuvo éxito.
export default function ReviewModal({ titulo, onClose, onSubmit }) {
  const [calificacion, setCalificacion] = useState(5);
  const [comentario, setComentario] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const ok = await onSubmit({ calificacion, comentario });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={box} onClick={e => e.stopPropagation()}>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Calificar a {titulo}</h3>
        <div style={{ display: 'flex', gap: 'var(--space-1)', marginBottom: 'var(--space-4)' }}>
          {[1, 2, 3, 4, 5].map(i => (
            <button key={i} type="button"
              style={{ fontSize: '2rem', color: '#F59E0B', lineHeight: 1, opacity: i <= calificacion ? 1 : 0.3 }}
              onClick={() => setCalificacion(i)}>★</button>
          ))}
        </div>
        <textarea className="form-control" rows={4}
          placeholder="Cuéntale a la comunidad cómo fue tu experiencia..."
          value={comentario} onChange={e => setComentario(e.target.value)} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Enviando...' : 'Enviar reseña'}
          </button>
        </div>
      </div>
    </div>
  );
}

const overlay = {
  position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 1000, padding: 'var(--space-4)',
};
const box = {
  background: 'var(--bg-card)', borderRadius: 'var(--border-radius-lg)',
  padding: 'var(--space-6)', width: '100%', maxWidth: 460, boxShadow: 'var(--shadow-xl)',
};
