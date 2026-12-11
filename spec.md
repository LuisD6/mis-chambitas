# Spec — Completar el MVP de “Mis Chambitas”

> Plataforma para conectar clientes con trabajadores locales (oficios) en Tlapa de
> Comonfort, Guerrero. Stack: React 18 + Vite (frontend), Node + Express (backend),
> PostgreSQL (Neon en producción, local en desarrollo).

Fecha: 2026-06-21 · Estado: el proyecto arranca y muestra datos, pero el **bucle
central del marketplace está a medias**. Este documento analiza qué falta y define
las correcciones, tomando como referencia cómo funcionan marketplaces de servicios
reales (Thumbtack, TaskRabbit, Workana, Mercado Libre Servicios).

---

## 1. Diagnóstico del estado actual

### Lo que YA funciona
- **Auth**: registro/login con JWT + bcrypt, guard de rutas por rol, `/auth/me`.
- **Esquema de BD completo**: `users`, `worker_profiles`, `client_profiles`,
  `categories`, `evidences`, `jobs`, `applications`, `reviews`, `favorites`.
  (No requiere migraciones nuevas — todas las tablas necesarias ya existen.)
- **Seed realista**: 10 clientes, 24 trabajadores, chambas, postulaciones y reseñas.
- **Lectura**: home con destacados, búsqueda de trabajadores, búsqueda de chambas,
  perfil público de trabajador y de cliente, dashboard de cliente (solo lectura),
  panel del trabajador (este último sí es totalmente funcional: editar perfil,
  oficio/tarifas, disponibilidad, contraseña, eliminar cuenta).
- **Publicar chamba** y **postularse** a una chamba (worker) ya funcionan.

### Lo que está ROTO o INCOMPLETO (el “marketplace” no cierra el ciclo)

**Backend — endpoints faltantes** (las tablas existen pero nadie las escribe/lee):
1. **Gestión de postulaciones**: no hay forma de que el cliente vea los postulantes
   de una chamba ni de **aceptar/rechazar**. (`applications` solo se inserta.)
2. **Postulaciones del trabajador**: no hay endpoint para que el worker liste
   “mis postulaciones” (el link “Ver mis postulaciones” no apunta a nada).
3. **Estados de la chamba**: no se puede pasar a `en_proceso`, `finalizada` ni
   `cancelada`. El ciclo de vida del trabajo no avanza.
4. **Reseñas**: la tabla `reviews` solo se llena en el seed. No hay `POST /reviews`,
   así que los botones “Calificar” del dashboard no hacen nada.
5. **Favoritos**: tabla `favorites` sin endpoints (agregar/quitar/listar).
6. **Evidencias (portafolio)**: botón “Subir evidencia” sin endpoint.
7. **Stats no se recalculan**: `calificacion_promedio`, `total_resenas`,
   `trabajos_completados`, `tasa_finalizacion` quedan congelados (valores del seed);
   una reseña nueva no mueve el promedio.
8. **Bug de robustez (Express 4)**: los controladores `async` lanzan errores que
   **no** llegan al manejador global (Express 4 no captura promesas rechazadas).
   Un fallo de query deja la petición colgada en vez de responder 500.
9. **Bug en `getMyProfile`**: el `SELECT u.id, …, wp.*` colisiona la columna `id`
   (gana `wp.id`), por lo que la API devuelve el id del perfil, no el del usuario.

**Frontend — acciones “muertas” (botones sin handler):**
- Dashboard cliente: el menú lateral no cambia de sección; **Aceptar / Rechazar /
  Calificar / Gestionar / Contactar / Ver Perfil** no hacen nada.
- Perfil de trabajador: **Contactar por WhatsApp / Llamar** y **Favorito** muertos.
- WorkerCard y favoritos: botón **Contactar** muerto.
- SearchJobs: **Ver detalle**, **Guardar**, **Ver mis postulaciones** muertos.
- No existe **página de detalle/gestión de una chamba**.
- **Datos inconsistentes**: las listas de colonias del filtro (`La Cumbre`,
  `El Mirador`, …) no coinciden con las colonias del seed (`Aviación`, `Loma
  Bonita`, `Tepeyac`, …) → filtrar por colonia no devuelve resultados.
- Registro no captura `telefono` (necesario para el contacto por WhatsApp).

---

## 2. Patrón de referencia (marketplaces reales)

El ciclo de vida canónico de un marketplace de servicios:

```
Cliente publica  →  Trabajadores postulan  →  Cliente revisa postulantes
   (activa)            (application)              y ACEPTA a uno
        │                                              │
        ▼                                              ▼
   Reseñas mutuas  ←  Cliente FINALIZA  ←  Trabajo EN PROCESO
   (afectan rating)     (suma trabajo completado)
```

Reglas tomadas de plataformas reales que aplicaremos:
- Al **aceptar** una postulación, la chamba pasa a `en_proceso` y el resto de
  postulaciones de esa chamba se marcan `rechazada` (un trabajo, un asignado).
- Solo se puede **reseñar** una chamba `finalizada`, una sola vez por autor, y solo
  entre las dos partes que participaron.
- Las **estadísticas son derivadas**: el rating se recalcula como `AVG(calificacion)`
  sobre las reseñas recibidas; `trabajos_completados` sube al finalizar.
- **Privacidad de contacto**: el teléfono se usa para un enlace directo de WhatsApp
  (patrón típico en apps locales de México). Para este MVP se expone el teléfono del
  trabajador en su tarjeta/perfil (datos de demo).

---

## 3. Objetivos y alcance

### Objetivos (lo que este spec implementa)
1. Cerrar el bucle del marketplace de punta a punta.
2. Hacer funcionales todos los botones de acción ya presentes en la UI.
3. Recalcular estadísticas de forma derivada y consistente.
4. Corregir bugs de robustez (async/Express) y de datos (colonias, `id`).

### Fuera de alcance (se documenta, no se implementa ahora)
- Subida real de archivos a almacenamiento (S3/Cloudinary). Las evidencias y fotos
  de chamba se manejan por **URL** (campo de texto), no por upload binario.
- Chat en tiempo real, notificaciones push, pagos, login social (Google/Facebook).
- Tests automatizados (se hará verificación manual con `curl` + build).

---

## 4. API — endpoints a agregar

Base: `/api`. Auth = header `Authorization: Bearer <jwt>`.

### Postulaciones (`application.controller.js` + extensiones a jobs)
| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/jobs/:id/applications` | cliente (dueño) | Postulantes de una chamba con datos del trabajador |
| PATCH | `/applications/:id` | cliente (dueño) | `{ estado: 'aceptada' \| 'rechazada' }`. Aceptar → chamba `en_proceso`, resto `rechazada`, `trabajadores_contratados++` |
| GET | `/workers/me/applications` | trabajador | “Mis postulaciones” con datos de la chamba |

### Ciclo de vida de la chamba
| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| PATCH | `/jobs/:id/estado` | cliente (dueño) | `{ estado }`. `finalizada` → `trabajos_completados++` del worker aceptado + recálculo de `tasa_finalizacion` |
| GET | `/jobs/:id` (extendido) | público/auth | Incluye `aplicaciones` si el solicitante es el dueño; `mi_postulacion` si es worker |

### Reseñas (`review.controller.js`)
| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/reviews` | cliente o trabajador | `{ job_id, receptor_id, calificacion, comentario }`. Valida participación + chamba finalizada + no duplicada. Recalcula rating del receptor |
| POST | `/reviews/:id/respuesta` | receptor | `{ respuesta }` (opcional) |

### Favoritos (`favorite.controller.js`)
| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/favorites` | cliente | Lista de trabajadores favoritos |
| POST | `/favorites` | cliente | `{ worker_id }` (idempotente) |
| DELETE | `/favorites/:workerId` | cliente | Quitar favorito |

### Evidencias (extensión a worker.controller.js)
| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/workers/me/evidences` | trabajador | `{ titulo, descripcion, imagen_url, categoria }` |
| DELETE | `/workers/me/evidences/:id` | trabajador | Eliminar evidencia propia |

### Robustez transversal
- Nuevo `middleware/asyncHandler.js`; **todas** las rutas async se envuelven para que
  los errores lleguen al manejador global (responde 500 en vez de colgarse).
- `searchWorkers` / `getFeaturedWorkers` / `getWorkerProfile` incluyen `telefono`
  para habilitar el contacto por WhatsApp.

---

## 5. Frontend — cambios

1. **`services/api.js`**: helper `wa()` para construir enlaces de WhatsApp y un
   `getToken()` desde `localStorage` (las páginas ya pasan token; sin cambios mayores).
2. **Dashboard cliente** (`ClientDashboardPage`): menú lateral funcional por secciones;
   wire de Aceptar/Rechazar (refresca), modal **Calificar** (POST /reviews),
   Contactar (WhatsApp), enlaces a perfiles y a **detalle de chamba**.
3. **Nueva página `JobDetailPage`** (`/cliente/trabajo/:id`): el dueño ve postulantes,
   acepta/rechaza, cambia estado (en proceso / finalizar / cancelar) y reseña al
   trabajador al finalizar. Reutilizable para “Gestionar” y “Ver detalle”.
4. **Perfil de trabajador** (`WorkerProfilePage`): botones WhatsApp/Llamar reales,
   botón **Favorito** (si hay sesión de cliente).
5. **WorkerCard**: Contactar → WhatsApp; corazón de favorito.
6. **WorkerMyProfilePage**: nueva sección **Mis Postulaciones** (GET
   /workers/me/applications) y **Evidencias** con alta por URL (POST/DELETE).
7. **SearchJobsPage**: “Ver detalle” → JobDetail; tras postularse, marca la chamba
   como “Ya postulado”.
8. **Datos**: unificar la lista de **colonias** con las del seed en todos los filtros;
   `RegisterPage` captura `telefono`.

---

## 6. Plan de implementación (orden)

1. Backend robustez: `asyncHandler` + envolver rutas + fix `getMyProfile`/telefono.
2. Backend features: applications, jobs/estado + detalle, reviews, favorites, evidences.
3. Registrar rutas nuevas en `index.js`.
4. Frontend: api helpers → JobDetailPage → dashboard cliente → worker profile/card →
   worker my-profile (postulaciones + evidencias) → search jobs → colonias/registro.
5. Verificación: arrancar backend, probar endpoints con `curl`, `vite build` del
   frontend, smoke test del flujo completo.

---

## 7. Criterios de aceptación

- [ ] Un cliente publica una chamba, un trabajador se postula, el cliente ve al
      postulante, lo **acepta** (chamba → en proceso) y la **finaliza**.
- [ ] Tras finalizar, el cliente **califica** al trabajador y el promedio del
      trabajador **cambia** (stats derivadas).
- [ ] El trabajador ve sus **postulaciones** con su estado actual.
- [ ] Cliente puede **agregar/quitar favoritos**; aparecen en su dashboard.
- [ ] Botones de **Contactar por WhatsApp** abren `wa.me` con el teléfono.
- [ ] Un error de BD responde **500 con JSON** (no cuelga la petición).
- [ ] Filtrar por **colonia** existente devuelve resultados.
- [ ] `vite build` compila sin errores; backend arranca sin errores.
