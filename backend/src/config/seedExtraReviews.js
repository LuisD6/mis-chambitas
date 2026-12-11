require('dotenv').config();
const pool = require('./db');

const SENTINEL_COMMENT =
  'Excelente servicio, dejó los contactos bien identificados y probados uno por uno.';

const EXCELLENT_WORKERS = new Set([
  'trabajador@mischambitas.mx',
  'juan@test.com',
  'pedro@test.com',
  'ana@test.com',
  'miguel@test.com',
  'sofia@test.com',
  'luis@test.com',
  'jose@test.com',
  'daniel.ac@test.com',
  'jorge.cerrajero@test.com',
  'rodrigo.t@test.com',
  'rosaura@test.com',
  'carlos.ortiz@test.com',
  'maria@test.com',
  'raul@test.com',
  'sergio@test.com',
]);

const LOW_TIER_WORKERS = new Set([
  'tomas@test.com',
  'raul.c@test.com',
  'noe@test.com',
  'fidel@test.com',
  'saul@test.com',
  'brayan@test.com',
  'adrian.b@test.com',
]);

const MIXED_TIER_WORKERS = new Set([
  'ruben.g@test.com',
  'ignacio@test.com',
  'efren@test.com',
  'pedro.cruz@test.com',
  'vicente@test.com',
  'mateo@test.com',
  'esteban@test.com',
  'gildardo@test.com',
  'andres@test.com',
  'marcos@test.com',
  'kevin@test.com',
  'ismael@test.com',
]);

const COMMENTS_BY_RATING = {
  5: [
    'Excelente servicio, dejó los contactos bien identificados y probados uno por uno.',
    'Muy puntual desde temprano, explicó lo que iba a hacer antes de cobrar y dejó todo limpio.',
    'Trabajo impecable y precio justo conforme a lo cotizado desde el inicio. Lo volvería a contratar.',
    'Traía toda su herramienta completa y resolvió el problema en la primera visita sin rodeos.',
    'Súper recomendable en Tlapa, terminó antes de lo esperado y con muy buen acabado.',
    'Muy honesto con el diagnóstico, no inventó fallas extra y la reparación quedó firme.',
    'Excelente trato y mucha paciencia para aclarar dudas. Quedamos muy satisfechos en casa.',
    'Se notan los años de experiencia, cuidó cada detalle y respetó el presupuesto acordado.',
    'Atendió rápido por WhatsApp y llegó a la hora acordada. Trabajo de primera calidad.',
    'Dejó funcionando todo al 100 % y todavía nos dio recomendaciones para el mantenimiento.',
    'Muy responsable, usó material adecuado y limpió el área antes de retirarse.',
    'Trabajo garantizado, ya pasaron varias semanas y sigue funcionando sin ningún detalle.',
  ],
  4: [
    'Buen trabajo en general, cumplió con lo acordado aunque llegó unos 20 minutos después de la hora.',
    'Resultado muy bueno y prolijo; únicamente faltó avisar con tiempo que se requería una pieza extra.',
    'Muy atento y trabajador, el acabado quedó bien y el precio fue razonable para la zona.',
    'Resolvió la chamba sin problemas, solo tardó un poco más de lo planeado porque se complicó el acceso.',
    'Buena mano de obra y trato respetuoso, lo recomiendo si buscan algo bien hecho.',
    'Trabaja limpio y ordenado. Hubo que hacer un pequeño ajuste al final pero lo corrigió enseguida.',
    'Quedó bien instalado y funcionando; la comunicación por mensaje pudo ser un poco más rápida.',
    'Cumplió con todo lo que pedimos en el presupuesto, buena relación calidad y precio.',
    'Maestro serio y cumplidor, solo le pediría confirmar el material exacto un día antes.',
    'Trabajo sólido y funcional; dejó un poco de polvo en el pasillo pero el servicio fue muy bueno.',
  ],
  3: [
    'El trabajo cumple su función, aunque los acabados pudieron quedar un poco más finos.',
    'Terminó la reparación pero reprogramó la cita una vez y el costo final subió ligeramente.',
    'Aceptable para salir del apuro, aunque tuve que estar pendiente para que quedara nivelado.',
    'Funciona bien lo que instaló, pero dejó algo de escombro y tuve que limpiarlo aparte.',
    'Trato amable, sin embargo se tardó dos días más de lo que había estimado al principio.',
    'Cumplió parcialmente con los detalles estéticos; funcionalmente sí resolvió el problema.',
    'Precio regular; llegó tarde el primer día aunque al menos avisó y luego sí terminó.',
    'La calidad es estándar, ni sobresaliente ni mala. Sirvió para resolver la urgencia en casa.',
    'Tuvo que regresar una segunda vez para ajustar una fuga menor, después ya quedó bien.',
    'Faltó un poco de organización con los tiempos, pero al final entregó el trabajo funcionando.',
  ],
  2: [
    'Llegó con casi dos horas de retraso y no traía completa la herramienta para avanzar rápido.',
    'Tuvo que venir otra persona después a corregir detalles porque quedó floja la instalación.',
    'Subió el precio a mitad de la chamba argumentando cosas que ya estaban visibles en las fotos.',
    'Contestó lento los mensajes y dejó cables/materiales sueltos sin terminar de detallar.',
    'El acabado no quedó como se había acordado y se molestó un poco al pedirle el ajuste.',
    'Hizo el trabajo a las carreras, funcionó unos días y empezó a dar lata otra vez.',
    'Poca puntualidad; canceló la primera visita ya estando cerca de la hora.',
    'No protegió los muebles alrededor y manchó parte del piso durante la reparación.',
    'Cobró caro para el tiempo y detalle que le dedicó; apenas quedó regular.',
    'Prometió mandar garantía por mensaje y nunca volvió a responder cuando le consulté una duda.',
  ],
  1: [
    'No se presentó en la hora acordada ni avisó con anticipación; hizo perder todo el día.',
    'Dejó el trabajo inconcluso después de recibir adelanto y ya no contestó para terminarlo.',
    'Muy mala experiencia: dañó una pieza existente por no revisar bien antes de desarmar.',
    'Cobró mucho más de lo presupuestado originalmente sin haber acordado ese extra conmigo.',
    'El problema regresó al día siguiente y no quiso hacerse responsable de la revisión.',
    'Trato poco profesional y dejó todo regado en el patio sin terminar lo pactado.',
    'Faltó totalmente a la cita programada; tuve que buscar a otro trabajador de urgencia.',
    'Trabajo mal hecho desde el inicio, no siguió indicaciones básicas y hubo que rehacerlo.',
    'Pidió dinero para material y regresó mucho después con piezas usadas que no servían.',
    'Pésima comunicación y cero puntualidad, no lo recomiendo para trabajos formales.',
  ],
};

const WORKER_RESPONSES = {
  5: [
    'Muchas gracias por la confianza, quedo a la orden en Tlapa cuando necesite.',
    'Un gusto trabajar con ustedes, gracias por recomendar mi trabajo.',
    'A la orden siempre, saludos cordiales.',
  ],
  4: [
    'Gracias por su reseña, tomo nota del tiempo para mejorar en el siguiente servicio.',
    'Muchas gracias, con gusto seguimos mejorando cada detalle.',
    'Agradecemos la oportunidad y la recomendación.',
  ],
  3: [
    'Gracias por el comentario, seguimos mejorando tiempos y limpieza en cada obra.',
    'Tomo en cuenta las observaciones para dar un mejor servicio la próxima vez.',
  ],
  2: [
    'Ofrezco una disculpa por el retraso, quedo pendiente si requiere algún ajuste.',
    'Lamento los inconvenientes en la entrega; ya reforzamos nuestro control de tiempos.',
  ],
  1: [
    'Lamento mucho la mala experiencia, quedo dispuesto a revisar y aclarar el detalle.',
    'Una disculpa por lo ocurrido, estamos corrigiendo la atención y seguimiento.',
  ],
};

const WORKER_TO_CLIENT_FEEDBACK = {
  5: [
    'Cliente muy puntual y con los materiales listos desde temprano. Pago inmediato.',
    'Excelente trato, indicaciones claras y mucha disposición durante todo el servicio.',
    'Muy amable y respetuoso, dio todas las facilidades para trabajar en casa.',
    'Todo claro desde el principio y pago conforme a lo acordado. Muy recomendable.',
  ],
  4: [
    'Buen cliente, aunque faltó confirmar una medida al inicio todo se resolvió bien.',
    'Trato amable y pago cumplido al finalizar la chamba.',
    'Buena comunicación por WhatsApp, solo tuvimos que esperar un poco el material.',
  ],
  3: [
    'Se cambiaron las indicaciones sobre la marcha, aunque al final se liquidó el trabajo.',
    'Comunicación algo lenta para confirmar el horario de entrada, fuera de eso todo bien.',
  ],
};

const JOB_TITLES_BY_CAT = {
  'Albañilería': [
    'Aplanado y resane de muro exterior',
    'Reparación de firme en patio trasero',
    'Construcción de registro y base para tinaco',
  ],
  'Plomería': [
    'Cambio de llave mezcladora y revisión de fuga',
    'Instalación de bomba presurizadora y flotador',
    'Destape de drenaje en tarja y baño',
  ],
  'Electricidad': [
    'Revisión de contactos e instalación de centro de carga',
    'Colocación de lámparas LED y apagadores de escalera',
    'Corrección de falso contacto en circuito de cocina',
  ],
  'Loseta': [
    'Colocación de piso cerámico en recámara',
    'Cambio de azulejo en regadera y boquilla',
    'Instalación de zoclo y loseta en entrada',
  ],
  'Pintura': [
    'Pintura vinílica de sala y fachada principal',
    'Sellado de humedad y pintura en recámaras',
    'Aplicación de esmalte en herrería y portón',
  ],
  'Carpintería': [
    'Ajuste de bisagras y cepillado de puertas de madera',
    'Reparación de cajones y rieles de cocina',
    'Instalación de repisas y mueble empotrado',
  ],
  'Herrería': [
    'Refuerzo de chapa y soldadura en portón',
    'Instalación de protección metálica en ventana',
    'Fabricación de base metálica para tinaco',
  ],
  'Impermeabilización': [
    'Impermeabilización acrílica en losa principal',
    'Sellado de grietas y chaflanes en azotea',
    'Revisión de filtraciones por lluvia en techo',
  ],
  'Aire Acondicionado y Refrigeración': [
    'Mantenimiento preventivo y lavado de minisplit',
    'Revisión de fuga y carga de gas en clima',
    'Instalación de soporte y desagüe de aire acondicionado',
  ],
  'Cerrajería': [
    'Cambio de cerradura residencial de alta seguridad',
    'Apertura de puerta principal y duplicado de llaves',
    'Ajuste de chapa y pasador en reja metálica',
  ],
  'Tablaroca y Yeso': [
    'Muro divisorio de tablaroca en estudio',
    'Reparación de plafón dañado por humedad',
    'Acabado en yeso y pasta lisa en sala',
  ],
  'Jardinería y Limpieza': [
    'Limpieza y desinfección de cisterna y tinaco',
    'Poda de árboles y deshierbe de patio',
    'Limpieza profunda post-remodelación en vivienda',
  ],
};

function getRatingSequence(email, index) {
  if (LOW_TIER_WORKERS.has(email)) {
    return index % 2 === 0 ? [1, 2, 1] : [2, 1, 3];
  }
  if (MIXED_TIER_WORKERS.has(email)) {
    const patterns = [
      [4, 3, 2],
      [3, 2, 1],
      [4, 2, 3],
    ];
    return patterns[index % patterns.length];
  }
  if (EXCELLENT_WORKERS.has(email)) {
    if (email === 'trabajador@mischambitas.mx') return [5, 5, 4];
    return index % 3 === 0 ? [5, 4, 5] : index % 3 === 1 ? [5, 5, 4] : [5, 4, 3];
  }
  // Tier muy bueno / sólido para el resto de trabajadores
  const solidPatterns = [
    [5, 4, 3],
    [4, 4, 3],
    [5, 3, 4],
    [4, 3, 2],
  ];
  return solidPatterns[index % solidPatterns.length];
}

async function ensureExtraReviews({ closePool = false } = {}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const already = await client.query(
      'SELECT 1 FROM reviews WHERE comentario = $1 LIMIT 1',
      [SENTINEL_COMMENT]
    );
    if (already.rows.length > 0) {
      await client.query('COMMIT');
      console.log('ℹ️ Reseñas variadas ya cargadas, omitiendo inserción.');
      return { insertedReviews: 0, skipped: true };
    }

    const clientsRes = await client.query(
      "SELECT id, email FROM users WHERE rol = 'cliente' ORDER BY created_at ASC"
    );
    const workersRes = await client.query(`
      SELECT u.id, u.email, wp.categoria, wp.colonia
      FROM users u
      JOIN worker_profiles wp ON wp.user_id = u.id
      WHERE u.rol = 'trabajador'
      ORDER BY u.created_at ASC
    `);

    const clients = clientsRes.rows;
    const workers = workersRes.rows;

    if (clients.length === 0 || workers.length === 0) {
      await client.query('COMMIT');
      console.log('⚠️ Sin clientes o trabajadores suficientes para agregar reseñas.');
      return { insertedReviews: 0, skipped: true };
    }

    const primaryClient = clients.find((c) => c.email === 'cliente@mischambitas.mx') || clients[0];
    const countsByStar = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let insertedWorkerReviews = 0;
    let insertedClientReviews = 0;

    for (let wIdx = 0; wIdx < workers.length; wIdx += 1) {
      const worker = workers[wIdx];
      const ratings = getRatingSequence(worker.email, wIdx);
      const catTitles = JOB_TITLES_BY_CAT[worker.categoria] || [
        'Servicio de mantenimiento residencial',
        'Reparación general a domicilio',
        'Revisión técnica en vivienda',
      ];
      const colonia = worker.colonia || 'Centro';

      for (let rIdx = 0; rIdx < ratings.length; rIdx += 1) {
        const star = ratings[rIdx];
        const usePrimaryClient =
          (worker.email === 'trabajador@mischambitas.mx' && rIdx === 0) ||
          (wIdx % 9 === 0 && rIdx === 1);

        const clientUser = usePrimaryClient
          ? primaryClient
          : clients[(wIdx * 3 + rIdx * 7 + 1) % clients.length];

        const title = catTitles[(wIdx + rIdx) % catTitles.length];
        const daysAgo = 3 + ((wIdx * 5 + rIdx * 13) % 82);

        const commentPool = COMMENTS_BY_RATING[star];
        const comment =
          worker.email === 'trabajador@mischambitas.mx' && rIdx === 0
            ? SENTINEL_COMMENT
            : commentPool[(wIdx * 3 + rIdx * 5) % commentPool.length];

        const hasResponse = (wIdx + rIdx) % 5 !== 0;
        const respPool = WORKER_RESPONSES[star];
        const response = hasResponse ? respPool[(wIdx + rIdx) % respPool.length] : null;

        const jobRes = await client.query(
          `
          INSERT INTO jobs (
            cliente_id, titulo, descripcion, categoria, colonia,
            presupuesto_min, presupuesto_max, nivel_precio, urgencia, estado,
            created_at, updated_at
          )
          VALUES (
            $1, $2, $3, $4, $5,
            350, 1400, 'moderado', 'esta_semana', 'finalizada',
            NOW() - make_interval(days => $6),
            NOW() - make_interval(days => $6)
          )
          RETURNING id
        `,
          [
            clientUser.id,
            title,
            `${title} en colonia ${colonia}, Tlapa de Comonfort.`,
            worker.categoria || 'Albañilería',
            colonia,
            daysAgo + 1,
          ]
        );
        const jobId = jobRes.rows[0].id;

        await client.query(
          `
          INSERT INTO applications (job_id, worker_id, precio, tiempo_est, mensaje, estado, created_at)
          VALUES ($1, $2, $3, '1 día', 'Servicio finalizado según acuerdo.', 'aceptada', NOW() - make_interval(days => $4))
          ON CONFLICT (job_id, worker_id) DO NOTHING
        `,
          [jobId, worker.id, 450 + ((wIdx + rIdx) % 7) * 150, daysAgo + 1]
        );

        await client.query(
          `
          INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, NOW() - make_interval(days => $7))
        `,
          [jobId, clientUser.id, worker.id, star, comment, response, daysAgo]
        );
        countsByStar[star] += 1;
        insertedWorkerReviews += 1;

        if (usePrimaryClient || (wIdx + rIdx) % 2 === 0) {
          const wStar = star >= 4 ? ((wIdx + rIdx) % 4 === 0 ? 4 : 5) : star === 3 ? 4 : 3;
          const wPool = WORKER_TO_CLIENT_FEEDBACK[wStar];
          const wComment = wPool[(wIdx + rIdx) % wPool.length];
          await client.query(
            `
            INSERT INTO reviews (job_id, autor_id, receptor_id, calificacion, comentario, respuesta, created_at)
            VALUES ($1, $2, $3, $4, $5, NULL, NOW() - make_interval(days => $6))
          `,
            [jobId, worker.id, clientUser.id, wStar, wComment, daysAgo]
          );
          countsByStar[wStar] += 1;
          insertedClientReviews += 1;
        }
      }
    }

    await client.query(`
      UPDATE jobs j SET postulaciones = COALESCE(sub.cnt, 0)
      FROM (SELECT job_id, COUNT(*)::int AS cnt FROM applications GROUP BY job_id) sub
      WHERE j.id = sub.job_id
    `);

    await client.query(`
      UPDATE worker_profiles wp SET
        calificacion_promedio = COALESCE(rsub.prom, 0),
        total_resenas = COALESCE(rsub.tot, 0),
        trabajos_completados = GREATEST(wp.trabajos_completados, COALESCE(jsub.fin, 0))
      FROM (
        SELECT receptor_id, ROUND(AVG(calificacion)::numeric, 2) AS prom, COUNT(*)::int AS tot
        FROM reviews GROUP BY receptor_id
      ) rsub
      LEFT JOIN (
        SELECT a.worker_id, COUNT(*)::int AS fin
        FROM applications a
        JOIN jobs j ON j.id = a.job_id
        WHERE a.estado = 'aceptada' AND j.estado = 'finalizada'
        GROUP BY a.worker_id
      ) jsub ON jsub.worker_id = rsub.receptor_id
      WHERE wp.user_id = rsub.receptor_id
    `);

    await client.query(`
      UPDATE client_profiles cp SET
        calificacion_promedio = COALESCE(rsub.prom, 0),
        total_resenas = COALESCE(rsub.tot, 0),
        trabajos_publicados = COALESCE(jsub.pub, 0),
        trabajadores_contratados = COALESCE(jsub.cont, 0),
        tasa_finalizacion = CASE WHEN COALESCE(jsub.cerr, 0) > 0
          THEN ROUND((jsub.fin::numeric / jsub.cerr::numeric) * 100)
          ELSE 100 END
      FROM (
        SELECT cliente_id,
               COUNT(*)::int AS pub,
               COUNT(*) FILTER (WHERE estado IN ('en_proceso','finalizada'))::int AS cont,
               COUNT(*) FILTER (WHERE estado = 'finalizada')::int AS fin,
               COUNT(*) FILTER (WHERE estado IN ('finalizada','cancelada'))::int AS cerr
        FROM jobs GROUP BY cliente_id
      ) jsub
      LEFT JOIN (
        SELECT receptor_id, ROUND(AVG(calificacion)::numeric, 2) AS prom, COUNT(*)::int AS tot
        FROM reviews GROUP BY receptor_id
      ) rsub ON rsub.receptor_id = jsub.cliente_id
      WHERE cp.user_id = jsub.cliente_id
    `);

    await client.query('COMMIT');
    const totalInserted = insertedWorkerReviews + insertedClientReviews;
    console.log(
      `✅ Reseñas variadas insertadas: ${totalInserted} (${insertedWorkerReviews} a trabajadores, ${insertedClientReviews} a clientes) | Distribución: 5★=${countsByStar[5]}, 4★=${countsByStar[4]}, 3★=${countsByStar[3]}, 2★=${countsByStar[2]}, 1★=${countsByStar[1]}`
    );
    return {
      insertedReviews: totalInserted,
      insertedWorkerReviews,
      insertedClientReviews,
      countsByStar,
      skipped: false,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error en seedExtraReviews:', err.message);
    throw err;
  } finally {
    client.release();
    if (closePool) {
      await pool.end();
    }
  }
}

if (require.main === module) {
  ensureExtraReviews({ closePool: true }).catch(() => process.exit(1));
}

module.exports = { ensureExtraReviews };
