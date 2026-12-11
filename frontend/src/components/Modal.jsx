// Modal genérico reutilizable (estilos inline con tokens del tema).
export default function Modal({ title, onClose, children }) {
  return (
    <div style={overlay} onClick={onClose}>
      <div style={box} onClick={e => e.stopPropagation()}>
        <div style={header}>
          <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800 }}>{title}</h3>
          <button onClick={onClose} aria-label="Cerrar" style={closeBtn}>✕</button>
        </div>
        {children}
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
  padding: 'var(--space-6)', width: '100%', maxWidth: 440,
  boxShadow: 'var(--shadow-xl)', maxHeight: '90vh', overflowY: 'auto',
};
const header = {
  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  marginBottom: 'var(--space-5)',
};
const closeBtn = { fontSize: '1.3rem', lineHeight: 1, color: 'var(--text-secondary)', padding: '4px' };
