const pool = require('../config/db');

const COLONIAS_TLAPA = [
  'Centro', 'San Francisco', 'Caltitlán', 'San Diego', 'El Peligro',
  'El Tepeyac', 'Aviación', 'Loma Bonita', 'San Antonio', '5 de Mayo',
  'Constitución', 'Benito Juárez', 'Mirasol', 'FOVISSSTE', 'Cuba',
  'Emiliano Zapata', 'La Angostura', 'Vicente Guerrero', 'El Alto', 'Contadero',
  'Chapa',
];

const CATEGORIAS_DEFAULT = [
  'Albañilería', 'Plomería', 'Electricidad', 'Loseta',
  'Pintura', 'Carpintería', 'Herrería', 'Impermeabilización',
  'Aire Acondicionado y Refrigeración', 'Cerrajería',
  'Tablaroca y Yeso', 'Jardinería y Limpieza',
];

// Rate limiter simple en memoria: 25 peticiones cada 5 minutos por IP.
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX = 25;
const rateBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) return false;
  entry.count += 1;
  return true;
}

// Limpieza periódica de buckets expirados para evitar fuga de memoria.
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateBuckets.entries()) {
    if (now > entry.resetAt) rateBuckets.delete(ip);
  }
}, RATE_WINDOW_MS).unref();

function getApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || '').trim();
}

function getModelId() {
  return (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
}

function getCandidateModels() {
  const candidates = [
    getModelId(),
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash',
  ];
  return [...new Set(candidates.filter(Boolean))];
}

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// ── Consultas reales a PostgreSQL compartidas por Tools y Fallback ──

async function queryWorkers({
  oficio,
  colonia,
  soloVerificados = false,
  precioMax,
  calificacionMin,
  soloDisponibles = true,
} = {}) {
  const conditions = ["u.activo = true", "u.rol = 'trabajador'"];
  const params = [];

  if (soloDisponibles) {
    conditions.push('wp.disponible = true');
  }
  if (oficio) {
    params.push(`%${oficio}%`);
    conditions.push(`(
      wp.categoria ILIKE $${params.length}
      OR u.nombre ILIKE $${params.length}
      OR wp.descripcion ILIKE $${params.length}
      OR array_to_string(wp.especialidades, ' ') ILIKE $${params.length}
    )`);
  }
  if (colonia) {
    params.push(`%${colonia}%`);
    conditions.push(`wp.colonia ILIKE $${params.length}`);
  }
  if (soloVerificados) {
    conditions.push("wp.nivel_verificacion = 'verificado'");
  }
  if (typeof precioMax === 'number' && Number.isFinite(precioMax)) {
    params.push(precioMax);
    conditions.push(`wp.precio_visita <= $${params.length}`);
  }
  if (typeof calificacionMin === 'number' && Number.isFinite(calificacionMin)) {
    params.push(calificacionMin);
    conditions.push(`wp.calificacion_promedio >= $${params.length}`);
  }

  const sql = `
    SELECT u.id, u.nombre, u.avatar_url, u.telefono, u.verificado,
           wp.categoria, wp.especialidades, wp.colonia, wp.municipio,
           wp.disponible, wp.precio_visita, wp.precio_hora,
           wp.nivel_verificacion, wp.anios_experiencia,
           wp.trabajos_completados, wp.calificacion_promedio, wp.total_resenas
    FROM users u
    JOIN worker_profiles wp ON u.id = wp.user_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY wp.calificacion_promedio DESC NULLS LAST, wp.trabajos_completados DESC
    LIMIT 5
  `;
  const result = await pool.query(sql, params);
  return result.rows;
}

async function queryJobs({
  categoria,
  colonia,
  urgencia,
  presupuestoMin,
  presupuestoMax,
} = {}) {
  const conditions = ["j.estado = 'activa'"];
  const params = [];

  if (categoria) {
    params.push(`%${categoria}%`);
    conditions.push(`(j.categoria ILIKE $${params.length} OR j.titulo ILIKE $${params.length} OR j.descripcion ILIKE $${params.length})`);
  }
  if (colonia) {
    params.push(`%${colonia}%`);
    conditions.push(`j.colonia ILIKE $${params.length}`);
  }
  if (urgencia && ['urgente', 'esta_semana', 'programada'].includes(urgencia)) {
    params.push(urgencia);
    conditions.push(`j.urgencia = $${params.length}`);
  }
  if (typeof presupuestoMin === 'number' && Number.isFinite(presupuestoMin)) {
    params.push(presupuestoMin);
    conditions.push(`(j.presupuesto_max IS NULL OR j.presupuesto_max >= $${params.length})`);
  }
  if (typeof presupuestoMax === 'number' && Number.isFinite(presupuestoMax)) {
    params.push(presupuestoMax);
    conditions.push(`(j.presupuesto_min IS NULL OR j.presupuesto_min <= $${params.length})`);
  }

  const sql = `
    SELECT j.id, j.titulo, j.descripcion, j.categoria, j.colonia,
           j.presupuesto_min, j.presupuesto_max, j.nivel_precio,
           j.urgencia, j.postulaciones, j.created_at,
           u.nombre AS cliente_nombre, u.verificado AS cliente_verificado
    FROM jobs j
    JOIN users u ON j.cliente_id = u.id
    WHERE ${conditions.join(' AND ')}
    ORDER BY CASE j.urgencia WHEN 'urgente' THEN 1 WHEN 'esta_semana' THEN 2 ELSE 3 END, j.created_at DESC
    LIMIT 5
  `;
  const result = await pool.query(sql, params);
  return result.rows;
}

async function queryCatalog() {
  const res = await pool.query('SELECT nombre, icono, descripcion FROM categories ORDER BY nombre');
  return {
    categorias: res.rows.length > 0 ? res.rows : CATEGORIAS_DEFAULT.map((nombre) => ({ nombre })),
    colonias: COLONIAS_TLAPA,
  };
}

function matchCategoria(input) {
  if (!input) return 'Albañilería';
  const norm = normalizeText(input);
  const found = CATEGORIAS_DEFAULT.find((c) => normalizeText(c) === norm || normalizeText(c).includes(norm));
  return found || 'Albañilería';
}

function matchColonia(input) {
  if (!input) return '';
  const norm = normalizeText(input);
  return COLONIAS_TLAPA.find((c) => normalizeText(c) === norm || normalizeText(c).includes(norm)) || '';
}

function buildJobDraft({
  titulo,
  categoria,
  descripcion,
  colonia,
  nivel_precio = 'cotizar',
  urgencia = 'esta_semana',
  monto_estimado = '',
} = {}) {
  const safeNivel = ['cotizar', 'whatsapp', 'economico', 'moderado', 'abierto'].includes(nivel_precio)
    ? nivel_precio
    : 'cotizar';
  const safeUrgencia = ['urgente', 'esta_semana', 'programada'].includes(urgencia) ? urgencia : 'esta_semana';
  return {
    titulo: String(titulo || 'Solicitud de servicio').slice(0, 180),
    categoria: matchCategoria(categoria),
    descripcion: String(descripcion || '').slice(0, 500),
    colonia: matchColonia(colonia),
    nivel_precio: safeNivel,
    urgencia: safeUrgencia,
    monto_estimado: String(monto_estimado || '').slice(0, 80),
  };
}

async function queryMyActivity(user) {
  if (!user) {
    return {
      autenticado: false,
      mensaje: 'El usuario no ha iniciado sesión. Invítalo a iniciar sesión en /login para ver su actividad personal.',
    };
  }

  if (user.rol === 'cliente') {
    const [jobsRes, appsRes, revRes] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE estado = 'activa')::int AS activas,
           COUNT(*) FILTER (WHERE estado = 'en_proceso')::int AS en_proceso,
           COUNT(*) FILTER (WHERE estado = 'finalizada')::int AS finalizadas
         FROM jobs WHERE cliente_id = $1`,
        [user.id]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS pendientes
         FROM applications a
         JOIN jobs j ON a.job_id = j.id
         WHERE j.cliente_id = $1 AND j.estado = 'activa' AND a.estado = 'pendiente'`,
        [user.id]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS por_calificar
         FROM jobs j
         JOIN applications a ON j.id = a.job_id AND a.estado = 'aceptada'
         WHERE j.cliente_id = $1 AND j.estado = 'finalizada'
           AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.job_id = j.id AND r.autor_id = $1)`,
        [user.id]
      ),
    ]);
    return {
      autenticado: true,
      rol: 'cliente',
      resumen: {
        ...jobsRes.rows[0],
        postulaciones_pendientes: appsRes.rows[0].pendientes,
        resenas_pendientes: revRes.rows[0].por_calificar,
      },
    };
  }

  if (user.rol === 'trabajador') {
    const [appsRes, wpRes] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE estado = 'pendiente')::int AS pendientes,
           COUNT(*) FILTER (WHERE estado = 'aceptada')::int AS aceptadas,
           COUNT(*) FILTER (WHERE estado = 'rechazada')::int AS rechazadas
         FROM applications WHERE worker_id = $1`,
        [user.id]
      ),
      pool.query(
        `SELECT categoria, disponible, nivel_verificacion, trabajos_completados, calificacion_promedio
         FROM worker_profiles WHERE user_id = $1`,
        [user.id]
      ),
    ]);
    return {
      autenticado: true,
      rol: 'trabajador',
      perfil: wpRes.rows[0] || null,
      postulaciones: appsRes.rows[0],
    };
  }

  const [verifRes, repRes] = await Promise.all([
    pool.query("SELECT COUNT(*)::int AS pendientes FROM identity_verifications WHERE estado = 'pendiente'"),
    pool.query("SELECT COUNT(*)::int AS pendientes FROM user_reports WHERE estado = 'pendiente'"),
  ]);
  return {
    autenticado: true,
    rol: 'admin',
    pendientes: {
      verificaciones: verifRes.rows[0].pendientes,
      reportes: repRes.rows[0].pendientes,
    },
  };
}

// ── Utilidad SSE ──

function setupSse(res) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  return (payload) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };
}

function buildSystemPrompt(user, contextPath) {
  const rol = user?.rol || 'visitante';
  const nombre = user?.nombre ? ` (${user.nombre})` : '';
  return [
    'Eres ChambiBot, el asistente virtual oficial de "Mis Chambitas", una plataforma local de oficios en Tlapa de Comonfort, Guerrero, México (Región de La Montaña, lada 757).',
    `Usuario actual: rol="${rol}"${nombre}. Ruta actual en la app: "${contextPath || '/'}".`,
    '',
    'Referencia de mercado local en Tlapa (solo orientación de mano de obra; materiales aparte):',
    '- Visita de diagnóstico: $120 a $300 MXN (muchos maestros la bonifican al hacer el trabajo).',
    '- Tarifa por hora (electricidad, plomería, cerrajería, aire acondicionado): $160 a $320 MXN.',
    '- Jornada de albañilería/obra: oficial $450–$700 MXN/día, ayudante $300–$450 MXN/día; loseta o muro $130–$280 MXN/m².',
    '- Urgencias nocturnas o fin de semana suelen subir entre 30% y 50%.',
    '- Cubrimos 12 oficios y más de 20 colonias y barrios (Centro, San Francisco, Caltitlán, San Diego, Mirasol, FOVISSSTE, El Tepeyac, Aviación, Loma Bonita, San Antonio, El Alto, Chapa, etc.).',
    '',
    'Capacidades y reglas estrictas:',
    '1. Responde siempre en español claro, cercano y conciso (máximo 3-4 párrafos cortos o viñetas).',
    '2. NUNCA inventes trabajadores, teléfonos, precios reales de perfiles ni chambas. Siempre usa las herramientas para consultar la base de datos real.',
    '3. Si un visitante o cliente busca un especialista o servicio, usa `buscarTrabajadores` (si no encuentra en una colonia específica, intenta de nuevo sin filtro de colonia para ofrecer opciones cercanas).',
    '4. Si un trabajador busca oportunidades o chambas disponibles, usa `buscarChambas`.',
    '5. Si el usuario describe un problema en su casa/negocio (fuga, cortocircuito, humedad, minisplit/aire, chapa/llave, tablaroca, pintura, herrería, loseta, albañilería, carpintería, jardinería/cisterna) o pide publicar una solicitud, dale orientación breve de diagnóstico/seguridad + rango orientativo de presupuesto y llama a `prepararBorradorChamba` para entregarle un borrador listo para un clic hacia /cliente/publicar.',
    '6. Si pregunta por su cuenta, solicitudes, postulaciones o pendientes, usa `consultarMiActividad`.',
    '7. Si pregunta qué oficios o colonias cubre la plataforma, usa `obtenerCatalogoPlataforma`.',
    '8. Si te preguntan temas totalmente ajenos a Mis Chambitas o a servicios de oficio/hogar, responde amablemente que solo ayudas con Mis Chambitas (buscar trabajadores, chambas, presupuestos y uso de la plataforma).',
  ].join('\n');
}

const TOOL_STATUS_LABELS = {
  buscarTrabajadores: 'Buscando trabajadores disponibles...',
  buscarChambas: 'Consultando chambas activas...',
  obtenerCatalogoPlataforma: 'Consultando categorías y zonas...',
  prepararBorradorChamba: 'Preparando borrador de solicitud...',
  consultarMiActividad: 'Revisando tu actividad en la plataforma...',
};

// ── Fallback local inteligente (sin API key o ante fallo temporal) ──

const OFICIO_KEYWORDS = [
  { cat: 'Electricidad', terms: ['electric', 'luz', 'foco', 'corto', 'pastilla', 'cable', 'lampara', 'ventilador', 'contacto', 'apagador', 'acometida'] },
  { cat: 'Plomería', terms: ['plom', 'fontan', 'fuga', 'agua', 'tubo', 'tuberia', 'lavabo', 'bano', 'sanitario', 'tinaco', 'boiler', 'calentador', 'drenaje', 'tarja', 'gotera en llave'] },
  { cat: 'Albañilería', terms: ['albanil', 'barda', 'muro', 'cemento', 'concreto', 'losa', 'block', 'tabique', 'aplanado', 'firme', 'construccion', 'grieta'] },
  { cat: 'Loseta', terms: ['loseta', 'piso', 'azulejo', 'ceramico', 'porcelanato', 'zoclo', 'mosaico'] },
  { cat: 'Pintura', terms: ['pint', 'fachada', 'barniz', 'resan', 'vinilica', 'epoxica'] },
  { cat: 'Carpintería', terms: ['carpint', 'madera', 'puerta de madera', 'mueble', 'closet', 'librero', 'cocina', 'repisa'] },
  { cat: 'Herrería', terms: ['herrer', 'soldad', 'porton', 'reja', 'protector', 'fierro', 'metal', 'bisagra'] },
  { cat: 'Impermeabilización', terms: ['impermeab', 'humedad', 'gotera', 'filtracion', 'salitre', 'techo'] },
  { cat: 'Aire Acondicionado y Refrigeración', terms: ['aire', 'minisplit', 'clima', 'refriger', 'congelador', 'vitrina', 'gas de clima'] },
  { cat: 'Cerrajería', terms: ['cerraj', 'chapa', 'llave', 'cerradura', 'candado', 'puerta trabada'] },
  { cat: 'Tablaroca y Yeso', terms: ['tablaroca', 'plafon', 'yeso', 'muro divisorio', 'durock', 'cielo falso'] },
  { cat: 'Jardinería y Limpieza', terms: ['jardin', 'poda', 'pasto', 'deshierb', 'limpieza', 'lavado de cisterna', 'patio'] },
];

function detectOficio(normMsg) {
  for (const item of OFICIO_KEYWORDS) {
    if (item.terms.some((t) => normMsg.includes(t))) return item.cat;
  }
  return '';
}

function detectColonia(normMsg) {
  return COLONIAS_TLAPA.find((c) => normMsg.includes(normalizeText(c))) || '';
}

async function runLocalFallback({ lastUserMessage, user, sendEvent, reason, skipCards = false }) {
  const norm = normalizeText(lastUserMessage);
  const oficio = detectOficio(norm);
  const colonia = detectColonia(norm);
  const soloVerificados = norm.includes('verificad');

  const quierePublicar = /(publicar|solicitud|borrador|necesito arreglar|tengo un problema|se me |gotea|fuga|corto|ayuda con)/.test(norm)
    && user?.rol !== 'trabajador';
  const buscaChambas = user?.rol === 'trabajador'
    || /(chambas|trabajos disponibles|ofertas de trabajo|vacantes|oportunidades)/.test(norm);
  const pideActividad = /(mi actividad|mis solicitudes|mis postulaciones|mi perfil|pendientes|resumen|mi cuenta)/.test(norm);
  const pideCatalogo = /(categoria|oficios|colonias|zonas|que servicios)/.test(norm);

  let reply = '';

  if (pideActividad) {
    sendEvent({ type: 'status', message: TOOL_STATUS_LABELS.consultarMiActividad });
    const act = await queryMyActivity(user);
    if (!act.autenticado) {
      reply = 'Para consultar tus solicitudes o postulaciones primero inicia sesión en **Entrar / Iniciar sesión**.';
    } else if (act.rol === 'cliente') {
      const r = act.resumen;
      reply = `Aquí está tu resumen como cliente:\n- **Chambas activas:** ${r.activas}\n- **En proceso:** ${r.en_proceso}\n- **Finalizadas:** ${r.finalizadas}\n- **Postulaciones por revisar:** ${r.postulaciones_pendientes}\n- **Reseñas pendientes:** ${r.resenas_pendientes}`;
    } else if (act.rol === 'trabajador') {
      const p = act.postulaciones;
      reply = `Aquí está tu resumen como trabajador (${act.perfil?.categoria || 'sin categoría'}):\n- **Postulaciones pendientes:** ${p.pendientes}\n- **Aceptadas:** ${p.aceptadas}\n- **Trabajos completados:** ${act.perfil?.trabajos_completados ?? 0}\n- **Verificación:** ${act.perfil?.nivel_verificacion || 'pendiente'}`;
    } else {
      reply = `Resumen de administración:\n- **Verificaciones pendientes:** ${act.pendientes.verificaciones}\n- **Reportes pendientes:** ${act.pendientes.reportes}`;
    }
  } else if (pideCatalogo) {
    sendEvent({ type: 'status', message: TOOL_STATUS_LABELS.obtenerCatalogoPlataforma });
    const cat = await queryCatalog();
    reply = `En **Mis Chambitas** cubrimos **Tlapa de Comonfort** (${cat.colonias.join(', ')}) con estos oficios:\n${cat.categorias.map((c) => `- ${c.icono || '🔧'} **${c.nombre}**`).join('\n')}`;
  } else if (buscaChambas) {
    sendEvent({ type: 'status', message: TOOL_STATUS_LABELS.buscarChambas });
    let jobs = await queryJobs({ categoria: oficio || undefined, colonia: colonia || undefined });
    if (jobs.length === 0 && (oficio || colonia)) {
      jobs = await queryJobs({});
    }
    if (jobs.length > 0) {
      if (!skipCards) sendEvent({ type: 'cards', kind: 'jobs', data: jobs });
      reply = `Encontré **${jobs.length} chamba${jobs.length === 1 ? '' : 's'} activa${jobs.length === 1 ? '' : 's'}**${oficio ? ` de **${oficio}**` : ''}${colonia ? ` en **${colonia}**` : ''}. Puedes abrir cualquiera para ver detalles y postularte.`;
    } else {
      reply = 'Por ahora no hay chambas activas con esos filtros. Te recomiendo revisar más tarde en **Buscar trabajos**.';
    }
  } else if (quierePublicar && !norm.includes('busca') && !norm.includes('recomienda')) {
    sendEvent({ type: 'status', message: TOOL_STATUS_LABELS.prepararBorradorChamba });
    const draft = buildJobDraft({
      titulo: oficio ? `Servicio de ${oficio}${colonia ? ` en ${colonia}` : ''}` : 'Solicitud de servicio a domicilio',
      categoria: oficio || 'Plomería',
      descripcion: lastUserMessage.slice(0, 450),
      colonia,
      nivel_precio: norm.includes('urgente') ? 'moderado' : 'economico',
      urgencia: norm.includes('urgente') || norm.includes('hoy') ? 'urgente' : 'esta_semana',
    });
    if (!skipCards) sendEvent({ type: 'cards', kind: 'draft', data: draft });
    const workers = await queryWorkers({ oficio: draft.categoria, colonia: colonia || undefined });
    if (!skipCards && workers.length > 0) sendEvent({ type: 'cards', kind: 'workers', data: workers.slice(0, 3) });
    reply = `Preparé un borrador de chamba en la categoría **${draft.categoria}**${draft.colonia ? ` (${draft.colonia})` : ''}. Haz clic en **"Llenar formulario de chamba"** para revisarlo y publicarlo, o contacta directo a los especialistas sugeridos.`;
  } else if (oficio || colonia || /(trabajador|maestro|tecnico|recomienda|quien|busco|necesito|ayuda)/.test(norm)) {
    sendEvent({ type: 'status', message: TOOL_STATUS_LABELS.buscarTrabajadores });
    let workers = await queryWorkers({ oficio: oficio || undefined, colonia: colonia || undefined, soloVerificados });
    let note = '';
    if (workers.length === 0 && colonia) {
      workers = await queryWorkers({ oficio: oficio || undefined, soloVerificados });
      if (workers.length > 0) note = ` (no hubo coincidencias exactas en ${colonia}, así que amplié la búsqueda a todo Tlapa)`;
    }
    if (workers.length > 0) {
      if (!skipCards) sendEvent({ type: 'cards', kind: 'workers', data: workers });
      reply = `Aquí tienes **${workers.length} especialista${workers.length === 1 ? '' : 's'}**${oficio ? ` en **${oficio}**` : ''}${colonia && !note ? ` en **${colonia}**` : ''}${note}. Puedes abrir su perfil o escribirles directo por WhatsApp.`;
    } else {
      reply = 'No encontré trabajadores con esos criterios exactos. Prueba con otro oficio (Plomería, Electricidad, Albañilería, Pintura, Carpintería, Loseta, Herrería o Impermeabilización).';
    }
  } else {
    reply = '¡Hola! Soy **ChambiBot**, tu asistente en **Mis Chambitas** (Tlapa de Comonfort). Puedo ayudarte a:\n- 🔍 **Encontrar trabajadores verificados** por oficio y colonia\n- 📝 **Preparar el borrador** de tu solicitud de chamba\n- 💼 **Buscar chambas activas** si eres trabajador\n- 📊 **Consultar tu actividad** en la plataforma\n\nCuéntame qué necesitas, por ejemplo: *"Busco electricista en el Centro"* o *"Tengo una fuga en el baño"*.';
  }

  if (reason === 'missing_key') {
    reply += '\n\n_(Asistente en modo consulta local. Para respuestas conversacionales avanzadas con Gemini, configura `GEMINI_API_KEY` en el servidor.)_';
  }

  sendEvent({ type: 'meta', mode: 'fallback', model: 'local-assistant' });
  sendEvent({ type: 'text', delta: reply });
  sendEvent({ type: 'done' });
}

// ── Endpoints HTTP ──

// GET /api/chat/status
const getChatStatus = async (req, res) => {
  res.json({
    configured: Boolean(getApiKey()),
    model: getModelId(),
    provider: 'google-gemini',
  });
};

// POST /api/chat
const handleChat = async (req, res) => {
  const clientIp = req.ip || req.headers['x-forwarded-for'] || 'local';
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({ error: 'Demasiadas consultas al asistente. Espera unos minutos.' });
  }

  const { messages, context } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Se requiere un arreglo no vacío de mensajes' });
  }

  const sanitizedMessages = messages
    .slice(-20)
    .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 1000),
    }));

  if (sanitizedMessages.length === 0) {
    return res.status(400).json({ error: 'No se recibieron mensajes válidos' });
  }

  const lastUserMessage = [...sanitizedMessages].reverse().find((m) => m.role === 'user')?.content || '';
  const sendEvent = setupSse(res);
  const apiKey = getApiKey();

  if (!apiKey) {
    try {
      await runLocalFallback({ lastUserMessage, user: req.user, sendEvent, reason: 'missing_key' });
    } catch (err) {
      sendEvent({ type: 'error', error: err.message || 'Error procesando consulta' });
    } finally {
      if (!res.writableEnded) res.end();
    }
    return;
  }

  let streamedAnyText = false;
  let anyCardsSent = false;

  try {
    const [{ streamText, tool, isStepCount }, { createGoogleGenerativeAI }, { z }] = await Promise.all([
      import('ai'),
      import('@ai-sdk/google'),
      import('zod'),
    ]);

    const google = createGoogleGenerativeAI({ apiKey });
    const candidates = getCandidateModels();

    const tools = {
      buscarTrabajadores: tool({
        description: 'Busca trabajadores disponibles y activos en Tlapa de Comonfort en la base de datos real.',
        inputSchema: z.object({
          oficio: z.string().optional().describe('Oficio, categoría o especialidad (ej. Electricidad, Plomería, fuga, cableado)'),
          colonia: z.string().optional().describe('Colonia o zona de Tlapa (ej. Centro, San Francisco, El Alto)'),
          soloVerificados: z.boolean().optional().describe('Filtrar solo trabajadores verificados'),
          precioMax: z.number().optional().describe('Precio máximo de visita en MXN'),
          calificacionMin: z.number().optional().describe('Calificación mínima (1 a 5)'),
          soloDisponibles: z.boolean().optional().describe('Solo disponibles ahora (por defecto true)'),
        }),
        execute: async (args) => {
          const workers = await queryWorkers(args);
          return { kind: 'workers', total: workers.length, workers };
        },
      }),
      buscarChambas: tool({
        description: 'Busca solicitudes de trabajo (chambas) activas publicadas por clientes.',
        inputSchema: z.object({
          categoria: z.string().optional().describe('Categoría o palabra clave del trabajo'),
          colonia: z.string().optional().describe('Colonia de Tlapa'),
          urgencia: z.enum(['urgente', 'esta_semana', 'programada']).optional(),
          presupuestoMin: z.number().optional(),
          presupuestoMax: z.number().optional(),
        }),
        execute: async (args) => {
          const jobs = await queryJobs(args);
          return { kind: 'jobs', total: jobs.length, jobs };
        },
      }),
      obtenerCatalogoPlataforma: tool({
        description: 'Obtiene las categorías de oficios registradas en la BD y las colonias de Tlapa de Comonfort.',
        inputSchema: z.object({}),
        execute: async () => queryCatalog(),
      }),
      prepararBorradorChamba: tool({
        description: 'Genera un borrador estructurado de solicitud de trabajo para prellenar el formulario de Publicar Chamba.',
        inputSchema: z.object({
          titulo: z.string().describe('Título corto y claro de la chamba'),
          categoria: z.string().describe('Una de las categorías válidas de Mis Chambitas'),
          descripcion: z.string().describe('Descripción detallada del problema o trabajo requerido'),
          colonia: z.string().optional().describe('Colonia si el usuario la mencionó'),
          nivel_precio: z.enum(['cotizar', 'whatsapp', 'economico', 'moderado', 'abierto']).optional(),
          urgencia: z.enum(['urgente', 'esta_semana', 'programada']).optional(),
          monto_estimado: z.string().optional().describe('Referencia opcional de presupuesto, ej. 500'),
        }),
        execute: async (args) => {
          const draft = buildJobDraft(args);
          return { kind: 'draft', draft };
        },
      }),
      consultarMiActividad: tool({
        description: 'Consulta las estadísticas y actividad real en la BD del usuario autenticado actual.',
        inputSchema: z.object({}),
        execute: async () => queryMyActivity(req.user),
      }),
    };

    for (const candidateModel of candidates) {
      let emittedCardsInAttempt = false;
      let emittedTextInAttempt = false;
      let emittedMeta = false;
      try {
        const result = streamText({
          model: google(candidateModel),
          system: buildSystemPrompt(req.user, context?.path),
          messages: sanitizedMessages,
          tools,
          stopWhen: isStepCount(4),
          maxRetries: 1,
          abortSignal: AbortSignal.timeout(20000),
        });

        const ensureMeta = () => {
          if (!emittedMeta) {
            emittedMeta = true;
            sendEvent({ type: 'meta', mode: 'gemini', model: candidateModel });
          }
        };

        for await (const part of result.stream) {
          if (part.type === 'start-step') {
            ensureMeta();
          } else if (part.type === 'tool-call') {
            ensureMeta();
            sendEvent({
              type: 'status',
              message: TOOL_STATUS_LABELS[part.toolName] || 'Consultando información...',
            });
          } else if (part.type === 'tool-result') {
            ensureMeta();
            const out = part.output;
            if (out?.kind === 'workers' && Array.isArray(out.workers) && out.workers.length > 0) {
              emittedCardsInAttempt = true;
              anyCardsSent = true;
              sendEvent({ type: 'cards', kind: 'workers', data: out.workers });
            } else if (out?.kind === 'jobs' && Array.isArray(out.jobs) && out.jobs.length > 0) {
              emittedCardsInAttempt = true;
              anyCardsSent = true;
              sendEvent({ type: 'cards', kind: 'jobs', data: out.jobs });
            } else if (out?.kind === 'draft' && out.draft) {
              emittedCardsInAttempt = true;
              anyCardsSent = true;
              sendEvent({ type: 'cards', kind: 'draft', data: out.draft });
            }
          } else if (part.type === 'text-delta') {
            if (part.text) {
              ensureMeta();
              emittedTextInAttempt = true;
              streamedAnyText = true;
              sendEvent({ type: 'text', delta: part.text });
            }
          } else if (part.type === 'error') {
            throw part.error instanceof Error ? part.error : new Error(String(part.error || 'Error en Gemini'));
          }
        }

        if (emittedTextInAttempt) break;
      } catch (modelErr) {
        console.warn(`⚠️ Modelo ${candidateModel} falló en /api/chat:`, modelErr.message || modelErr);
        if (emittedTextInAttempt) {
          throw modelErr;
        }
        // Si ya emitió tarjetas en el paso 1 pero falló el paso 2, cerramos con texto local sin duplicar tarjetas.
        if (emittedCardsInAttempt) {
          throw modelErr;
        }
      }
    }

    if (!streamedAnyText) {
      await runLocalFallback({ lastUserMessage, user: req.user, sendEvent, reason: 'empty_stream', skipCards: anyCardsSent });
    } else {
      sendEvent({ type: 'done' });
    }
  } catch (err) {
    console.error('❌ Error en /api/chat:', err.message || err);
    if (!streamedAnyText) {
      try {
        await runLocalFallback({ lastUserMessage, user: req.user, sendEvent, reason: 'gemini_error', skipCards: anyCardsSent });
      } catch (fbErr) {
        sendEvent({ type: 'error', error: fbErr.message || 'No se pudo procesar tu consulta' });
        sendEvent({ type: 'done' });
      }
    } else {
      sendEvent({ type: 'text', delta: '\n\n_(La respuesta se cerró anticipadamente por saturación temporal del proveedor.)_' });
      sendEvent({ type: 'done' });
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
};

module.exports = { getChatStatus, handleChat };
