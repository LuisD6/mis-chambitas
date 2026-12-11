// Envuelve handlers async para que cualquier promesa rechazada llegue al
// manejador de errores global de Express 4 (que por sí solo no captura
// rechazos de funciones async). Sin esto, un fallo de query deja la
// petición colgada en vez de responder 500.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
