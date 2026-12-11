// Utilidades compartidas del frontend.

// Construye un enlace de WhatsApp (wa.me) con código de país de México (52).
// Limpia cualquier caracter no numérico del teléfono. Devuelve null si no hay.
export function waLink(telefono, mensaje = '') {
  if (!telefono) return null;
  const digits = String(telefono).replace(/\D/g, '');
  if (digits.length < 10) return null;
  const num = digits.startsWith('52') ? digits : `52${digits}`;
  const text = mensaje ? `?text=${encodeURIComponent(mensaje)}` : '';
  return `https://wa.me/${num}${text}`;
}

// Enlace tel: para "Llamar ahora".
export function telLink(telefono) {
  if (!telefono) return null;
  const digits = String(telefono).replace(/\D/g, '');
  return digits ? `tel:+52${digits.startsWith('52') ? digits.slice(2) : digits}` : null;
}

// Formatea un monto (que pg puede devolver como string) con separador de miles.
export function money(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n.toLocaleString('es-MX');
}

// Rango de presupuesto legible a partir de min/max/nivel_precio.
export function budgetLabel(job) {
  if (!job) return 'A cotizar';
  if (job.nivel_precio === 'whatsapp') return 'Trato por WhatsApp';
  const min = money(job.presupuesto_min);
  const max = money(job.presupuesto_max);
  if (min != null && max != null) return min === max ? `$${min} MXN` : `$${min} – $${max}`;
  if (min != null) return `Desde $${min}`;
  if (max != null) return `Hasta $${max}`;
  if (job.nivel_precio === 'cotizar') return 'A cotizar';
  if (job.nivel_precio === 'economico') return 'Hasta $500';
  if (job.nivel_precio === 'moderado') return '$500 – $1,500';
  return 'Abierto a ofertas';
}

// "hace X" relativo.
export function timeSince(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'unos segundos';
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  return `${Math.floor(s / 86400)} días`;
}

// Colonias y barrios reales de Tlapa de Comonfort, Guerrero (estudio de mercado INEGI/CP 41300-41349).
export const COLONIAS = [
  'Centro', 'San Francisco', 'Caltitlán', 'San Diego', 'El Peligro',
  'El Tepeyac', 'Aviación', 'Loma Bonita', 'San Antonio', '5 de Mayo',
  'Constitución', 'Benito Juárez', 'Mirasol', 'FOVISSSTE', 'Cuba',
  'Emiliano Zapata', 'La Angostura', 'Vicente Guerrero', 'El Alto', 'Contadero',
  'Chapa',
];

export const CATEGORIAS = [
  'Albañilería', 'Plomería', 'Electricidad', 'Loseta',
  'Pintura', 'Carpintería', 'Herrería', 'Impermeabilización',
  'Aire Acondicionado y Refrigeración', 'Cerrajería',
  'Tablaroca y Yeso', 'Jardinería y Limpieza',
];
