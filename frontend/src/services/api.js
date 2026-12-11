export const API_BASE = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`;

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

const api = {
  get:    (path, token) => request('GET', path, null, token),
  post:   (path, body, token) => request('POST', path, body, token),
  put:    (path, body, token) => request('PUT', path, body, token),
  patch:  (path, body, token) => request('PATCH', path, body, token),
  delete: (path, token, body) => request('DELETE', path, body || null, token),
};

export default api;
