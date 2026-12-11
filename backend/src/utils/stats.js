// Helpers para mantener las estadísticas DERIVADAS de cada perfil.
// Se llaman dentro de una transacción/cliente ya abierto (pg client).

// Recalcula calificacion_promedio y total_resenas del receptor (sea cliente
// o trabajador) a partir de las reseñas recibidas. Solo afecta a la tabla de
// perfil que tenga la fila; la otra simplemente actualiza 0 filas.
async function recomputeUserRating(client, userId) {
  const agg = await client.query(
    `SELECT COALESCE(ROUND(AVG(calificacion)::numeric, 2), 0) AS promedio,
            COUNT(*) AS total
     FROM reviews WHERE receptor_id = $1`,
    [userId]
  );
  const { promedio, total } = agg.rows[0];

  await client.query(
    `UPDATE worker_profiles SET calificacion_promedio = $1, total_resenas = $2, updated_at = NOW()
     WHERE user_id = $3`,
    [promedio, total, userId]
  );
  await client.query(
    `UPDATE client_profiles SET calificacion_promedio = $1, total_resenas = $2
     WHERE user_id = $3`,
    [promedio, total, userId]
  );
}

// Recalcula la tasa de finalización del cliente: chambas finalizadas / chambas
// que ya tuvieron un desenlace (finalizadas + canceladas), en porcentaje.
async function recomputeClientFinalization(client, clienteId) {
  const agg = await client.query(
    `SELECT
        COUNT(*) FILTER (WHERE estado = 'finalizada') AS finalizadas,
        COUNT(*) FILTER (WHERE estado IN ('finalizada','cancelada')) AS cerradas
     FROM jobs WHERE cliente_id = $1`,
    [clienteId]
  );
  const { finalizadas, cerradas } = agg.rows[0];
  const tasa = Number(cerradas) > 0
    ? Math.round((Number(finalizadas) / Number(cerradas)) * 100)
    : 0;

  await client.query(
    `UPDATE client_profiles SET tasa_finalizacion = $1 WHERE user_id = $2`,
    [tasa, clienteId]
  );
}

module.exports = { recomputeUserRating, recomputeClientFinalization };
