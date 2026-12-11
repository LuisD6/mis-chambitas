# Mis Chambitas — MVP

Plataforma web para conectar clientes con trabajadores locales (Tlapa de Comonfort, Guerrero).

## Stack
- **Frontend:** React 18 + Vite + React Router v6
- **Backend:** Node.js + Express
- **Base de datos:** PostgreSQL
- **Estilos:** CSS Modules (sin frameworks externos)

## Estructura del proyecto

```
mis-chambitas/
├── frontend/          # React + Vite
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── hooks/
│       ├── context/
│       ├── services/
│       └── utils/
├── backend/           # Node.js + Express
│   └── src/
│       ├── controllers/
│       ├── routes/
│       ├── middleware/
│       ├── models/
│       └── config/
└── README.md
```

## Pantallas implementadas (11)

| # | Pantalla | Ruta | Rol |
|---|----------|------|-----|
| 1 | Selección de Rol | `/registro/rol` | Público |
| 2 | Login / Registro | `/login`, `/registro` | Público |
| 3 | Home | `/` | Público |
| 4 | Perfil Trabajador (público) | `/trabajador/:id` | Público |
| 5 | Perfil Cliente (para trabajadores) | `/cliente/:id` | Trabajador |
| 6 | Publicar Chamba | `/cliente/publicar` | Cliente |
| 7 | Dashboard Cliente | `/cliente/dashboard` | Cliente |
| 8 | Mi Perfil Trabajador | `/trabajador/perfil` | Trabajador |
| 9 | Buscar Trabajadores | `/buscar-trabajadores` | Cliente |
| 10 | Buscar Trabajos | `/buscar-trabajos` | Trabajador |
| 11 | Detalle / Gestión de Chamba | `/trabajo/:id` | Cliente / Trabajador |

## Bucle del marketplace (completo)

El ciclo de vida de una chamba funciona de punta a punta:

1. El **cliente publica** una chamba (`/cliente/publicar`).
2. Los **trabajadores se postulan** (`/buscar-trabajos`); ven "Ya postulado" si ya lo hicieron.
3. El cliente **revisa postulantes** y **acepta** uno (`/trabajo/:id`) → la chamba pasa a *en proceso* y el resto de postulaciones se rechazan.
4. El cliente **finaliza** la chamba → se suma un *trabajo completado* al trabajador.
5. El cliente **califica** al trabajador → su calificación se **recalcula** (promedio derivado de las reseñas).

Funciones de apoyo: **favoritos** (agregar/quitar con corazón), **contacto por WhatsApp**
(`wa.me`), **portafolio de evidencias** (alta por URL), y **"Mis Postulaciones"** del trabajador.

Ver [`spec.md`](spec.md) para el análisis completo y el detalle de la API.

## Mobile-first (máxima prioridad en celular)

La mayoría del público usa celular, así que la UI sigue patrones de apps de servicios:
- **Barra de navegación inferior** (bottom tab bar) en ≤768px, alcanzable con el pulgar,
  con destinos según el rol (en vez de esconder la navegación en un hamburguesa).
- **Filtros en hoja deslizante** (bottom sheet) en las búsquedas: un botón "Filtros"
  abre un panel que sube desde abajo, en vez de apilar los filtros sobre los resultados.
- **Barra de contacto fija** en el perfil del trabajador (WhatsApp/llamar siempre visible).
- **Dashboards**: el menú lateral se convierte en una barra de pestañas horizontal y el
  contenido ocupa todo el ancho.
- **Áreas de toque** de mínimo ~44px, inputs a 16px (evitan el zoom de iOS) y soporte de
  `safe-area-inset` para teléfonos con notch.
- Verificado **sin desbordamiento horizontal** en 320 / 375 / 414px en todas las pantallas.

## Recuperación de contraseña

Flujo de "¿Olvidaste tu contraseña?" (`/recuperar`) basado en un token JWT de 15 min
que se invalida tras un solo uso. **Sin servicio de correo configurado**, en
`NODE_ENV=development` el token se devuelve en la respuesta para poder continuar el
flujo. En **producción** debe enviarse por email (integrar un proveedor como Resend,
SendGrid o Nodemailer en `auth.controller.js → forgotPassword`).

## Cómo iniciar

### 1. Base de datos (PostgreSQL)
```bash
# Crear la base de datos
createdb mis_chambitas

# Ejecutar migraciones
cd backend
npm install
npm run migrate
npm run seed       # (opcional) datos de prueba
```

### 2. Backend
```bash
cd backend
cp .env.example .env    # configura DB_URL, JWT_SECRET
npm run dev             # corre en http://localhost:3001
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev             # corre en http://localhost:5173
```

## Variables de entorno (backend/.env)

```
PORT=3001
DATABASE_URL=postgresql://postgres:password@localhost:5432/mis_chambitas
JWT_SECRET=super_secreto_cambiar_en_produccion
JWT_EXPIRES_IN=7d
NODE_ENV=development
```
