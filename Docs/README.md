# Tienda — Sistema de Gestión y Punto de Venta (POS)

Aplicación full-stack desacoplada para la administración integral y punto de venta de una tienda de abarrotes (en español de México `es-MX`, moneda `MXN`).

## Stack tecnológico

- **Backend:** Node.js + Express + Mongoose (MongoDB), CORS restringido y manejo centralizado de errores (`400` / `409` / `422`).
- **Frontend:** React + Vite + Tailwind CSS + `react-router-dom` + `axios`.

## Estructura del proyecto

```text
proyecto_tienda/
├── backend/
│   ├── .env.example
│   ├── src/
│   │   ├── config/        # Variables de entorno y conexión MongoDB
│   │   ├── controllers/   # Controladores REST
│   │   ├── middlewares/   # Middleware global de errores y auth/RBAC
│   │   ├── models/        # Schemas Mongoose
│   │   ├── routes/        # Rutas de la API (/api/...)
│   │   └── services/      # Lógica de negocio e integraciones (IA)
│   └── tests/             # Pruebas automatizadas de endpoints
└── frontend/
    ├── .env.example
    └── src/
        ├── components/    # Layout responsivo y componentes reutilizables
        ├── pages/         # Vistas base por módulo (RF-1 a RF-12)
        └── services/      # Cliente HTTP Axios
```

## Configuración inicial

1. **Variables de entorno**
   - Copia `backend/.env.example` a `backend/.env` y configura `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` y opcionalmente `ANTHROPIC_API_KEY`.
   - Copia `frontend/.env.example` a `frontend/.env` y verifica `VITE_API_URL`.
   - Nunca subas archivos `.env` al repositorio (ya están excluidos en `.gitignore`).

2. **Backend**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   - Endpoint de salud: `GET http://localhost:4000/api/health`
   - Pruebas automatizadas: `npm test`

3. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   - Compilación de producción: `npm run build`

## Flujo de ramas (GitFlow + Jira)

- `main`: versión estable / entrega final.
- `develop`: rama de integración donde convergen los avances del sprint.

### Ramas por integrante (creadas desde `develop`)

- **Integrante IRVING (Scrum Master + Dev | E1 apoyo + E2 | RF-1, RF-12)**
  - `feature/e1-env-error-handling` — Arquitectura base, `.env`, CORS y middleware de errores (`T1-1`, `T1-3`)
  - `feature/e2-auth-jwt-rbac` — Login `bcrypt`, JWT, bloqueo de 5 intentos y middlewares `jwt.verify` / RBAC (`S2-1`, `T2-2`)
  - `feature/e2-users-management` — Gestión de usuarios solo admin y bloqueo `403` para cajero (`S2-3`)
- **Integrante DIEGO (E1 + E3 | RF-7, RF-8, RF-9)**
  - `feature/e1-mongoose-schemas` — Schemas Mongoose e índices únicos (`T1-2`)
  - `feature/e3-categories-providers` — Categorías y proveedores (`S3-1`)
  - `feature/e3-inventory-catalog` — Catálogo de inventario y cálculo de precio (`S3-2`)
- **Integrante SAUL (E4 | RF-3, RF-4, RF-5)**
  - `feature/e4-pos-checkout` — POS y descuento atómico de stock (`S4-1`)
  - `feature/e4-sales-history` — Historial de ventas (`S4-2`)
- **Integrante ALEX (E5 + E6 parcial | RF-6, RF-10)**
  - `feature/e5-debtors-fiado` — Gestión de deudores (`S5-1`)
  - `feature/e6-shift-closure` — Corte de turno en 2 modales (`S6-1`)
- **Integrante JESUS (E6 parcial + E7 | RF-2, RF-11)**
  - `feature/e6-dashboards-metrics` — Dashboard financiero/operativo (`S6-2`)
  - `feature/e6-anthropic-ai-resilience` — Análisis IA, predicción y resiliencia (`S6-3`)
  - `feature/e7-qa-tests-build` — Suite de pruebas y build de producción (`T7-1`, `T7-2`)
