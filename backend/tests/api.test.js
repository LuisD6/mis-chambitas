require('dotenv').config();
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/index');
const pool = require('../src/config/db');

let server;
let baseUrl;

async function apiReq(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}

async function readSse(path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const raw = await res.text();
  const events = raw
    .split('\n\n')
    .map((chunk) => chunk.split('\n').find((l) => l.startsWith('data: ')))
    .filter(Boolean)
    .map((line) => JSON.parse(line.slice(6)));
  return { status: res.status, events };
}

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('Health check, 404 JSON y UUID inválido devuelven códigos correctos', async () => {
  const h = await apiReq('GET', '/api/health');
  assert.equal(h.status, 200);
  assert.equal(h.data.status, 'ok');

  const nf = await apiReq('GET', '/api/ruta-inexistente');
  assert.equal(nf.status, 404);
  assert.ok(nf.data.error);

  const badId = await apiReq('GET', '/api/workers/no-es-uuid');
  assert.equal(badId.status, 400);
  assert.ok(badId.data.error);
});

test('Auth: registro valida password >= 8, login y forgot/reset password', async () => {
  const shortPwd = await apiReq('POST', '/api/auth/registro', {
    nombre: 'Usuario Corto',
    email: `short_${Date.now()}@test.com`,
    password: '123',
    rol: 'cliente',
  });
  assert.equal(shortPwd.status, 400);

  const email = `cli_test_${Date.now()}@test.com`;
  const reg = await apiReq('POST', '/api/auth/registro', {
    nombre: 'Cliente Prueba API',
    email,
    password: 'Password123!',
    rol: 'cliente',
    telefono: '7579998888',
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);

  const me = await apiReq('GET', '/api/auth/me', null, reg.data.token);
  assert.equal(me.status, 200);
  assert.equal(me.data.email, email);

  const forgot = await apiReq('POST', '/api/auth/forgot-password', { email });
  assert.equal(forgot.status, 200);
  if (forgot.data.resetToken) {
    const reset = await apiReq('POST', '/api/auth/reset-password', {
      token: forgot.data.resetToken,
      newPassword: 'NewPassword123!',
    });
    assert.equal(reset.status, 200);
  }
});

test('Ciclo completo del marketplace: publicar -> postular -> aceptar -> finalizar -> reseñar -> favoritos', async () => {
  const clientLogin = await apiReq('POST', '/api/auth/login', { email: 'carlos@test.com', password: 'Test1234!' });
  assert.equal(clientLogin.status, 200);
  const cToken = clientLogin.data.token;

  const workerLogin = await apiReq('POST', '/api/auth/login', { email: 'juan@test.com', password: 'Test1234!' });
  assert.equal(workerLogin.status, 200);
  const wToken = workerLogin.data.token;
  const workerId = workerLogin.data.user.id;

  // 1. Cliente publica chamba
  const jobRes = await apiReq('POST', '/api/jobs', {
    titulo: 'Prueba E2E API instalación de lámparas',
    descripcion: 'Instalar 2 lámparas de techo en sala.',
    categoria: 'Electricidad',
    colonia: 'Centro',
    presupuesto_min: 400,
    presupuesto_max: 800,
    nivel_precio: 'moderado',
    urgencia: 'esta_semana',
  }, cToken);
  assert.equal(jobRes.status, 201);
  const jobId = jobRes.data.id;

  // 2. Trabajador se postula
  const appRes = await apiReq('POST', `/api/jobs/${jobId}/apply`, {
    precio: 600,
    tiempo_est: '2 horas',
    mensaje: 'Puedo ir hoy por la tarde.',
  }, wToken);
  assert.equal(appRes.status, 201);
  const appId = appRes.data.id;

  // 3. Cliente ve postulantes y acepta
  const detailOwner = await apiReq('GET', `/api/jobs/${jobId}`, null, cToken);
  assert.equal(detailOwner.status, 200);
  assert.equal(detailOwner.data.aplicaciones.length, 1);

  const accept = await apiReq('PATCH', `/api/applications/${appId}`, { estado: 'aceptada' }, cToken);
  assert.equal(accept.status, 200);

  // Impedir re-postularse o volver a procesar postulación
  const reApply = await apiReq('POST', `/api/jobs/${jobId}/apply`, {
    precio: 500, tiempo_est: '1 hora', mensaje: 'Otro intento',
  }, wToken);
  assert.equal(reApply.status, 400);

  // 4. Cliente finaliza chamba
  const beforeWorker = await apiReq('GET', `/api/workers/${workerId}`);
  const prevDone = beforeWorker.data.trabajos_completados;

  const finish = await apiReq('PATCH', `/api/jobs/${jobId}/estado`, { estado: 'finalizada' }, cToken);
  assert.equal(finish.status, 200);

  // Impedir reabrir una chamba ya finalizada
  const reopen = await apiReq('PATCH', `/api/jobs/${jobId}/estado`, { estado: 'activa' }, cToken);
  assert.equal(reopen.status, 400);

  const afterWorker = await apiReq('GET', `/api/workers/${workerId}`);
  assert.equal(afterWorker.data.trabajos_completados, prevDone + 1);

  // 5. Reseñas bidireccionales y recalculo
  const revClient = await apiReq('POST', '/api/reviews', {
    job_id: jobId,
    receptor_id: workerId,
    calificacion: 5,
    comentario: 'Excelente trabajo en la prueba API.',
  }, cToken);
  assert.equal(revClient.status, 201);

  const dupRev = await apiReq('POST', '/api/reviews', {
    job_id: jobId,
    receptor_id: workerId,
    calificacion: 4,
    comentario: 'Duplicado',
  }, cToken);
  assert.equal(dupRev.status, 409);

  // 6. Favoritos (con teléfono incluido para WhatsApp) y bug de updateMyProfile ID
  const favAdd = await apiReq('POST', '/api/favorites', { worker_id: workerId }, cToken);
  assert.equal(favAdd.status, 201);
  const dash = await apiReq('GET', '/api/users/client/dashboard', null, cToken);
  assert.equal(dash.status, 200);
  const favFound = dash.data.favoritos.find((f) => f.id === workerId);
  assert.ok(favFound);
  assert.ok(favFound.telefono);

  const updWorker = await apiReq('PUT', '/api/workers/me/profile', { radio_km: 25 }, wToken);
  assert.equal(updWorker.status, 200);
  assert.equal(updWorker.data.perfil.id, workerId);

  // 7. Publicación sin precio obligatorio ('cotizar' y 'whatsapp') + filtro de búsqueda
  const cotJob = await apiReq('POST', '/api/jobs', {
    titulo: `Cotizar E2E ${Date.now()}`,
    descripcion: 'Cotizar instalación sin monto fijo.',
    categoria: 'Plomería',
    colonia: 'Centro',
    presupuesto_min: null,
    presupuesto_max: null,
    nivel_precio: 'cotizar',
    urgencia: 'esta_semana',
  }, cToken);
  assert.equal(cotJob.status, 201);
  assert.equal(cotJob.data.nivel_precio, 'cotizar');
  assert.equal(cotJob.data.presupuesto_min, null);

  const waJob = await apiReq('POST', '/api/jobs', {
    titulo: `WhatsApp E2E ${Date.now()}`,
    descripcion: 'Acordar trato directo por WhatsApp.',
    categoria: 'Electricidad',
    colonia: 'San Francisco',
    presupuesto_min: null,
    presupuesto_max: null,
    nivel_precio: 'whatsapp',
    urgencia: 'urgente',
  }, cToken);
  assert.equal(waJob.status, 201);
  assert.equal(waJob.data.nivel_precio, 'whatsapp');

  const jobsList = await apiReq('GET', '/api/jobs?precio_min=200&precio_max=5000&limit=50');
  assert.equal(jobsList.status, 200);
  assert.ok(jobsList.data.jobs.some((j) => j.id === cotJob.data.id));
  assert.ok(jobsList.data.jobs.some((j) => j.id === waJob.data.id));

  const appNoPrice = await apiReq('POST', `/api/jobs/${waJob.data.id}/apply`, {
    precio: '',
    tiempo_est: 'Hoy mismo',
    mensaje: 'Te envío cotización por WhatsApp después de revisar.',
  }, wToken);
  assert.equal(appNoPrice.status, 201);
  assert.equal(appNoPrice.data.precio, null);
});

test('Módulo Admin, Verificaciones, Reportes y Categorías', async () => {
  const adminLogin = await apiReq('POST', '/api/auth/login', { email: 'admin@test.com', password: 'Test1234!' });
  assert.equal(adminLogin.status, 200);
  const aToken = adminLogin.data.token;

  const stats = await apiReq('GET', '/api/admin/stats', null, aToken);
  assert.equal(stats.status, 200);
  assert.ok(stats.data.usuarios.total >= 35);

  // Registro nuevo usuario para probar verificación + reporte + suspensión
  const uEmail = `verif_${Date.now()}@test.com`;
  const uReg = await apiReq('POST', '/api/auth/registro', {
    nombre: 'Trabajador Verif Test',
    email: uEmail,
    password: 'Password123!',
    rol: 'trabajador',
    telefono: '7575554444',
  });
  assert.equal(uReg.status, 201);
  const uToken = uReg.data.token;
  const uId = uReg.data.user.id;

  const verReq = await apiReq('POST', '/api/verifications', {
    tipo_documento: 'INE',
    numero_documento: 'TEST-999',
    documento_frontal_url: 'https://example.com/ine.jpg',
  }, uToken);
  assert.equal(verReq.status, 201);

  const approve = await apiReq('PATCH', `/api/admin/verifications/${verReq.data.id}`, {
    estado: 'aprobada',
    observaciones: 'OK en prueba',
  }, aToken);
  assert.equal(approve.status, 200);

  const wpAfter = await apiReq('GET', `/api/workers/${uId}`);
  assert.equal(wpAfter.data.verificado, true);
  assert.equal(wpAfter.data.nivel_verificacion, 'verificado');

  // Reporte y suspensión
  const clientLogin = await apiReq('POST', '/api/auth/login', { email: 'carlos@test.com', password: 'Test1234!' });
  const repRes = await apiReq('POST', '/api/reports', {
    reportado_id: uId,
    motivo: 'Prueba de moderación',
    descripcion: 'Reporte generado por suite automatizada.',
  }, clientLogin.data.token);
  assert.equal(repRes.status, 201);

  const repResolve = await apiReq('PATCH', `/api/admin/reports/${repRes.data.id}`, {
    estado: 'resuelto',
    resolucion: 'Cuenta suspendida por prueba',
    suspender_usuario: true,
  }, aToken);
  assert.equal(repResolve.status, 200);

  const blockedMe = await apiReq('GET', '/api/auth/me', null, uToken);
  assert.equal(blockedMe.status, 401);

  // Categorías CRUD
  const catName = `CatTest_${Date.now()}`;
  const catCreate = await apiReq('POST', '/api/admin/categories', {
    nombre: catName,
    icono: '🧪',
    descripcion: 'Categoría temporal de prueba',
  }, aToken);
  assert.equal(catCreate.status, 201);

  const catDel = await apiReq('DELETE', `/api/admin/categories/${catCreate.data.id}`, null, aToken);
  assert.equal(catDel.status, 200);
});

test('Chat IA: status, validación y respuestas SSE con tarjetas reales', async () => {
  const statusRes = await apiReq('GET', '/api/chat/status');
  assert.equal(statusRes.status, 200);
  assert.equal(typeof statusRes.data.configured, 'boolean');

  const badChat = await apiReq('POST', '/api/chat', { messages: [] });
  assert.equal(badChat.status, 400);

  const sseWorkers = await readSse('/api/chat', {
    messages: [{ role: 'user', content: 'Busco un electricista verificado en el Centro' }],
    context: { path: '/' },
  });
  assert.equal(sseWorkers.status, 200);
  assert.ok(sseWorkers.events.some((e) => e.type === 'cards' && e.kind === 'workers' && e.data.length > 0));
  assert.ok(sseWorkers.events.some((e) => e.type === 'text' && e.delta.length > 0));
  assert.ok(sseWorkers.events.some((e) => e.type === 'done'));

  const sseDraft = await readSse('/api/chat', {
    messages: [{ role: 'user', content: 'Tengo una fuga de agua urgente en mi baño en San Francisco, quiero publicar una solicitud' }],
    context: { path: '/' },
  });
  assert.equal(sseDraft.status, 200);
  assert.ok(sseDraft.events.some((e) => e.type === 'cards' && e.kind === 'draft' && e.data.categoria === 'Plomería'));
  assert.ok(sseDraft.events.some((e) => e.type === 'done'));
});

test('Media upload persistente en PostgreSQL (/api/media) y uso en avatar, evidencias y chambas', async () => {
  const clientLogin = await apiReq('POST', '/api/auth/login', { email: 'carlos@test.com', password: 'Test1234!' });
  assert.equal(clientLogin.status, 200);
  const cToken = clientLogin.data.token;

  const workerLogin = await apiReq('POST', '/api/auth/login', { email: 'juan@test.com', password: 'Test1234!' });
  assert.equal(workerLogin.status, 200);
  const wToken = workerLogin.data.token;

  // PNG mínimo 1x1 válido
  const pngBytes = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );

  // Sin auth debe rechazar con 401
  const fdUnauth = new FormData();
  fdUnauth.append('file', new Blob([pngBytes], { type: 'image/png' }), 'test.png');
  const unauthRes = await fetch(`${baseUrl}/api/media/upload`, { method: 'POST', body: fdUnauth });
  assert.equal(unauthRes.status, 401);

  // Subida válida autenticada
  const fd = new FormData();
  fd.append('file', new Blob([pngBytes], { type: 'image/png' }), 'trabajo.png');
  const upRes = await fetch(`${baseUrl}/api/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${wToken}` },
    body: fd,
  });
  assert.equal(upRes.status, 201);
  const upData = await upRes.json();
  assert.ok(upData.url.startsWith('/api/media/'));

  // Servir binario con Content-Type correcto
  const imgRes = await fetch(`${baseUrl}${upData.url}`);
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get('content-type'), 'image/png');
  const imgBuf = Buffer.from(await imgRes.arrayBuffer());
  assert.equal(imgBuf.length, pngBytes.length);

  // Usar en avatar de trabajador y evidencia destacada
  const updW = await apiReq('PUT', '/api/workers/me/profile', { avatar_url: upData.url }, wToken);
  assert.equal(updW.status, 200);
  assert.equal(updW.data.perfil.avatar_url, upData.url);

  const evRes = await apiReq('POST', '/api/workers/me/evidences', {
    titulo: 'Trabajo destacado test API',
    descripcion: 'Foto subida desde test',
    imagen_url: upData.url,
  }, wToken);
  assert.equal(evRes.status, 201);
  assert.equal(evRes.data.imagen_url, upData.url);

  // Usar en avatar de cliente y en fotos al publicar chamba
  const updC = await apiReq('PUT', '/api/users/client/me', { avatar_url: upData.url }, cToken);
  assert.equal(updC.status, 200);
  assert.equal(updC.data.perfil.avatar_url, upData.url);

  const jobWithPhoto = await apiReq('POST', '/api/jobs', {
    titulo: 'Chamba con foto desde galería',
    descripcion: 'Prueba de imagen adjunta.',
    categoria: 'Electricidad',
    colonia: 'Centro',
    nivel_precio: 'cotizar',
    urgencia: 'esta_semana',
    imagenes: [upData.url],
  }, cToken);
  assert.equal(jobWithPhoto.status, 201);
  assert.deepEqual(jobWithPhoto.data.imagenes, [upData.url]);
});
