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

## Pantallas implementadas (10)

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
