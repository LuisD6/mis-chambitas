export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const API_BASE = `${API_ORIGIN}/api`;

export function mediaUrl(url) {
  if (!url) return '';
  if (typeof url === 'string' && url.startsWith('/api/media/')) {
    return `${API_ORIGIN}${url}`;
  }
  return url;
}

const request = async (method, path, body, token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error de servidor');
  return data;
};

const upload = async (file, token) => {
  const formData = new FormData();
  formData.append('file', file);
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/media/upload`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error al subir la imagen');
  return data;
};

const api = {
  get:    (path, token) => request('GET', path, null, token),
  post:   (path, body, token) => request('POST', path, body, token),
  put:    (path, body, token) => request('PUT', path, body, token),
  patch:  (path, body, token) => request('PATCH', path, body, token),
  delete: (path, token, body) => request('DELETE', path, body || null, token),
  upload,
};

export default api;
