# Plan de Trabajo por Integrante, Ramas de GitHub y Entregables Diarios

Documento de contexto operativo para el proyecto **Tienda — Sistema de Gestión y Punto de Venta (POS)**, alineado a [Spec.md](./Spec.md) y al backlog de Jira ([backlog_tienda_jira-v3.csv](./backlog_tienda_jira-v3.csv)).

- **Repositorio:** `https://github.com/IrvingMartinez27/TiendaReact.git`
- **Ramas base:**
  - `main`: versión estable / entrega final.
  - `develop`: rama de integración donde convergen los avances diarios del sprint.
- **Reglas generales del equipo:**
  - Todas las ramas `feature/...` salen de `develop` y se integran mediante Pull Request o merge hacia `develop`.
  - Nunca subir archivos `.env` ni credenciales al repositorio (usar `.env.example` como plantilla).
  - Interfaz y mensajes de API en español de México (`es-MX`) y montos en `MXN`.

---

## Resumen rápido del equipo (ordenado alfabéticamente por nombre)

| Integrante | Rol / Número | Requisitos Funcionales | Épicas Jira | Ramas asignadas |
| :--- | :--- | :--- | :--- | :--- |
| **Alex** | Integrante 4 | `RF-6`, `RF-10` | `E5`, `E6` (parcial) | `feature/e5-debtors-fiado`, `feature/e6-shift-closure` |
| **Diego** | Integrante 2 | `RF-7`, `RF-8`, `RF-9` | `E1` (BD/errores), `E3` | `feature/e1-mongoose-schemas`, `feature/e3-categories-providers`, `feature/e3-inventory-catalog` |
| **Irving** | Integrante 1 (Scrum Master + Dev) | `RF-1`, `RF-12` | `E1` (apoyo), `E2` | `feature/e1-env-error-handling`, `feature/e2-auth-jwt-rbac`, `feature/e2-users-management` |
| **Jesus** | Integrante 5 | `RF-2`, `RF-11` | `E6` (parcial), `E7` | `feature/e6-dashboards-metrics`, `feature/e6-anthropic-ai-resilience`, `feature/e7-qa-tests-build` |
| **Saul** | Integrante 3 | `RF-3`, `RF-4`, `RF-5` | `E4` | `feature/e4-pos-checkout`, `feature/e4-sales-history` |

---

## 1. Alex (Integrante 4 — Deudores y Corte de Turno)

### Alcance asignado
- **Requisitos Funcionales:**
  - `RF-6`: Gestión de Deudores (Fiado).
  - `RF-10`: Corte de turno en dos pasos y predicción con IA (flujo de corte, métricas y dos modales).
- **Requisitos No Funcionales:**
  - Rendimiento e idioma: paginación en listados y formato de montos en `MXN` / `es-MX`.

### Épicas, Historias y Subtareas (Jira)
- **Épica `E5` — Control de Deudores (Fiado)**
  - `S5-1` (RF-6): Gestión de Deudores
    - `ST5-1-1`: `[BE]` Endpoints `/api/debtors` (listado con total pendiente por cobrar, alta validando monto mínimo `$0.01` y liquidación de deuda).
    - `ST5-1-2`: `[FE]` Ruta **Deudores** (panel total por cobrar, tabla nombre/fecha/cantidad, modal *Nueva persona deudora* y botón marcar pagada).
- **Épica `E6` (parcial) — Cortes de Turno, Dashboards e Inteligencia Artificial**
  - `S6-1` (RF-10): Corte de turno en dos pasos y predicción con IA
    - `ST6-1-1`: `[BE]` Previsualización y guardado de corte consolidando desde el último corte (o `00:00` del día actual) sin duplicar ventas.
    - `ST6-1-2`: `[FE]` Ruta **Corte** con flujo de 2 modales (resumen completo + Top 3 → *Siguiente* → efectivo siguiente turno → *Finalizar turno* y mostrar predicción IA).

### Ramas de GitHub
- `feature/e5-debtors-fiado`
- `feature/e6-shift-closure`

### Entregables diarios
- [ ] **Día 1 (06/12/2026):** Diseño y estructura de rutas/vistas base de **Deudores** y **Corte**.
- [ ] **Día 2 (07/12/2026):** Backend y modal *Nueva persona deudora* (nombre, monto `>= $0.01`, notas opcionales), total pendiente por cobrar y liquidación de deuda (`feature/e5-debtors-fiado`).
- [ ] **Día 3 (08/12/2026):** Primer modal de *Finalizar turno* (ventas realizadas, productos vendidos, efectivo, tarjeta, ingresos, top 3, costo, ganancia bruta y ganancia neta) sin duplicar ventas (`feature/e6-shift-closure`).
- [ ] **Día 4 (09/12/2026):** Segundo modal de Corte (efectivo para siguiente turno, guardado del corte y disparo de predicción IA) + merge de Deudores y Corte a `develop`.
- [ ] **Día 5 (10/12/2026):** Validación en vivo de registro/liquidación de deudores y cierre de turno con predicción de IA.

---

## 2. Diego (Integrante 2 — Base de Datos, Inventario y Catálogos Comerciales)

### Alcance asignado
- **Requisitos Funcionales:**
  - `RF-7`: Catálogo de Inventario y cálculo automático de precio de venta.
  - `RF-8`: Gestión de Categorías.
  - `RF-9`: Gestión de Proveedores.
- **Requisitos No Funcionales:**
  - Modelado de datos (schemas Mongoose: `User`, `Product`, `Category`, `Provider`, `Sale`, `Debtor`, `ShiftClosure`, relaciones e índices únicos).
  - Manejo de errores e integridad (integración con middleware centralizado `400` / `409` / `422` e integridad referencial).

### Épicas, Historias y Subtareas (Jira)
- **Épica `E1` — Arquitectura Base, Base de Datos y Seguridad Global**
  - `T1-2`: Modelado de Schemas e Índices en Mongoose
    - `ST1-2-1`: `[DB]` Schemas principales: `User` (correo único, password, role `[admin|cajero]`, active) y `Product` (barcode opcional único, costo, tipo/valor ganancia, precio venta, stock, stock mínimo, unidad, refs).
    - `ST1-2-2`: `[DB]` Schemas complementarios: `Category` (nombre único), `Provider` (nombre, teléfono, correo, días preventa/reparto), `Sale`, `Debtor` (monto `>= $0.01`) y `ShiftClosure`.
  - `T1-3` *(en coordinación con Irving)*: Uso correcto de validaciones Mongoose e índices únicos para respuestas `400` / `409` / `422`.
- **Épica `E3` — Catálogos Comerciales e Inventario**
  - `S3-1` (RF-8 & RF-9): Gestión de Categorías y Proveedores
    - `ST3-1-1`: `[BE]` CRUD `/api/categories` y `/api/providers` con bloqueo `HTTP 409/422` si tienen productos asociados.
    - `ST3-1-2`: `[FE]` Ruta **Categorías** (alta por nombre y tabla con columna nombre).
    - `ST3-1-3`: `[FE]` Ruta **Proveedores** (tabla nombre, teléfono, preventa, reparto y modal con checkboxes lunes–domingo de preventa y reparto).
  - `S3-2` (RF-7): Catálogo de Inventario y cálculo automático de precio
    - `ST3-2-1`: `[BE]` CRUD `/api/products` con cálculo automático de precio de venta redondeado a 2 decimales (porcentaje o monto fijo) y búsqueda priorizando código de barras exacto.
    - `ST3-2-2`: `[FE]` Ruta **Inventario** (tabla completa y modal *Nuevo producto* con todos los campos y unidades `pieza`, `kilo`, `litro`, `caja`).

### Ramas de GitHub
- `feature/e1-mongoose-schemas`
- `feature/e3-categories-providers`
- `feature/e3-inventory-catalog`

### Entregables diarios
- [ ] **Día 1 (06/12/2026):** Schemas en Mongoose (`User`, `Product`, `Category`, `Provider`, `Sale`, `Debtor`, `ShiftClosure`) e índices únicos (`feature/e1-mongoose-schemas`).
- [ ] **Día 2 (07/12/2026):** Endpoints y vistas de **Categorías** (alta por nombre, tabla y bloqueo `409/422` con productos) y **Proveedores** (modal con checkboxes lunes–domingo de preventa y reparto, tabla) (`feature/e3-categories-providers`).
- [ ] **Día 3 (08/12/2026):** CRUD completo de **Inventario** (modal *Nuevo producto* con unidad pieza/kilo/litro/caja, porcentaje o monto fijo, cálculo automático a 2 decimales y tabla completa) (`feature/e3-inventory-catalog`).
- [ ] **Día 4 (09/12/2026):** Pruebas manuales de cálculo de precios, integridad referencial (`409/422`) y merge de catálogos/inventario a `develop`.
- [ ] **Día 5 (10/12/2026):** Carga de datos semilla limpios (categorías, proveedores y productos) y validación de catálogos en `develop`/`main`.

---

## 3. Irving (Integrante 1 — Scrum Master + Dev | Seguridad, Acceso y Usuarios)

### Alcance asignado
- **Requisitos Funcionales:**
  - `RF-1`: Inicio de sesión y autenticación JWT.
  - `RF-12`: Gestión de Usuarios (Solo Administrador).
- **Requisitos No Funcionales:**
  - Seguridad y autenticación (`bcrypt`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `jwt.verify`, CORS restringido, límite de 5 intentos en login).

### Épicas, Historias y Subtareas (Jira)
- **Épica `E1` (apoyo transversal) — Arquitectura Base, Base de Datos y Seguridad Global**
  - `T1-1`: Configuración de entorno y arquitectura base (Backend & Frontend)
    - `ST1-1-1`: `[BE]` Estructura modular Express y `/api/health`.
    - `ST1-1-2`: `[BE]` `.env`, `.env.example` y CORS restringido.
    - `ST1-1-3`: `[FE]` SPA responsivo en React + Vite, `react-router-dom` y cliente HTTP base.
  - `T1-3`: Middleware centralizado de errores en Express
    - `ST1-3-1`: `[BE]` Middleware global de errores en `es-MX`.
    - `ST1-3-2`: `[BE]` Mapeo `CastError` (`400`), `ValidationError` (`422`) y Mongo `11000` (`409`).
- **Épica `E2` — Autenticación JWT, Control de Roles (RBAC) y Usuarios**
  - `S2-1` (RF-1): Inicio de sesión seguro con JWT y bloqueo por intentos fallidos
    - `ST2-1-1`: `[BE]` `POST /api/auth/login` validando cuenta activa, contraseña con `bcrypt` y emitiendo JWT con expiración.
    - `ST2-1-2`: `[BE]` Límite de 5 intentos fallidos en login con bloqueo temporal.
    - `ST2-1-3`: `[FE]` Pantalla **Login**, almacenamiento de JWT e interceptor Axios (`Authorization: Bearer` y redirección en `HTTP 401`).
  - `T2-2`: Middlewares de verificación JWT (`jwt.verify`) y autorización por rol (RBAC)
    - `ST2-2-1`: `[BE]` Middleware de autenticación con `jwt.verify()` (`HTTP 401`).
    - `ST2-2-2`: `[BE]` Middleware `requireRole(['admin'])` (`HTTP 403` para cajero).
    - `ST2-2-3`: `[FE]` Protección de rutas y navegación condicional en React según rol (`admin` vs `cajero`).
  - `S2-3` (RF-12): Gestión de Usuarios (Solo Administrador)
    - `ST2-3-1`: `[BE]` Endpoints CRUD `/api/users` protegidos solo para `admin` (`HTTP 403` para cajero), hash `bcrypt` y desactivación lógica.
    - `ST2-3-2`: `[FE]` Ruta **Usuarios** (modal *Nuevo usuario* y tabla con nombre, correo, rol, estado y acciones de edición/desactivación).

### Ramas de GitHub
- `feature/e1-env-error-handling` *(completada e integrada en `develop`)*
- `feature/e2-auth-jwt-rbac` *(completada e integrada en `develop`)*
- `feature/e2-users-management` *(completada e integrada en `develop`)*

### Entregables diarios
- [x] **Día 1 (06/12/2026):** Estructura base del backend/frontend, `.env` / `.env.example`, CORS restringido, conexión a MongoDB Atlas y middleware centralizado de errores (`400/409/422`) (`feature/e1-env-error-handling`).
- [x] **Día 2 (07/12/2026):** `POST /api/auth/login` con `bcrypt`, emisión de JWT, bloqueo tras 5 intentos fallidos, middlewares `jwt.verify` (`401`) y rol (`403`) + pantalla Login (`feature/e2-auth-jwt-rbac`).
- [x] **Día 3 (08/12/2026):** Módulo completo de **Usuarios** (solo admin: modal *Nuevo usuario*, tabla con nombre/correo/rol/estado y acciones de edición/desactivación; `403` para cajero) (`feature/e2-users-management`).
- [x] **Día 4 (09/12/2026):** Verificación de protección de rutas, expiración JWT (`401`), bloqueo de cajero (`403`) y merge limpio de sus ramas a `develop`.
- [ ] **Día 5 (10/12/2026):** Revisión final de `.env` (sin secretos en el repo), permisos de roles y coordinación del cierre como Scrum Master.

---

## 4. Jesus (Integrante 5 — Dashboards, IA con Anthropic y QA / Build Final)

### Alcance asignado
- **Requisitos Funcionales:**
  - `RF-2`: Dashboard y análisis con IA (vistas diferenciadas de admin y cajero + botón *Analizar*).
  - `RF-11`: Resiliencia de servicios de IA (fallback JSON controlado si falta `ANTHROPIC_API_KEY`, historial `< 2` días o error externo).
- **Requisitos No Funcionales:**
  - Arquitectura y stack tecnológico (API REST Node/Express + Mongoose y SPA React/Vite responsivo).
  - Rendimiento e idioma (timeouts acotados en peticiones a la API de IA).

### Épicas, Historias y Subtareas (Jira)
- **Épica `E6` (parcial) — Cortes de Turno, Dashboards e Inteligencia Artificial**
  - `S6-2` (RF-2 Parte A): Dashboards Operativo (Cajero) y Financiero (Admin)
    - `ST6-2-1`: `[BE]` Endpoint de métricas de Dashboard filtrando datos financieros sensibles si el rol es cajero.
    - `ST6-2-2`: `[FE]` Vista **Dashboard** con todos los paneles financieros/operativos para admin y vista operativa restringida para cajero.
  - `S6-3` (RF-2 Parte B & RF-11): Análisis IA en Dashboard y Resiliencia de servicios IA
    - `ST6-3-1`: `[BE]` Endpoints de análisis IA (Dashboard: alertas, proveedores y promociones sugeridas) y predicción IA (Corte) con timeouts acotados y manejo controlado de fallos.
    - `ST6-3-2`: `[FE]` Integración del botón *Analizar* y panel de resultados IA en Dashboard Admin con estados de carga y mensajes controlados.
- **Épica `E7` — Pruebas Automatizadas, QA y Despliegue de Entrega**
  - `T7-1`: Suite de pruebas automatizadas de endpoints (`RF-1` a `RF-12`)
    - `ST7-1-1`: `[QA]` Tests automatizados de autenticación `bcrypt`, JWT `401`, RBAC `403` y bloqueo por 5 intentos fallidos (`RF-1`, `RF-2`, `RF-12`).
    - `ST7-1-2`: `[QA]` Tests automatizados de POS atómico (`422`), CRUD catálogos (`409/422`), deudores, cortes sin duplicidad y fallback de IA (`RF-3` a `RF-11`).
  - `T7-2`: Verificación de Build de Producción y Demo Manual
    - `ST7-2-1`: `[FE]` Ejecutar `npm run build` en React + Vite sin errores y validar flujo manual completo (`Login → Catálogos/Inventario → POS → Historial → Deudores → Corte IA → Dashboard`).

### Ramas de GitHub
- `feature/e6-dashboards-metrics`
- `feature/e6-anthropic-ai-resilience`
- `feature/e7-qa-tests-build`

### Entregables diarios
- [ ] **Día 1 (06/12/2026):** Estructura de la ruta **Dashboard** (separación visual admin vs. cajero) y cliente/servicio base para Anthropic con timeout (`feature/e6-dashboards-metrics` / `feature/e6-anthropic-ai-resilience`).
- [ ] **Día 2 (07/12/2026):** Endpoint y paneles de Dashboard para cajero (ventas del día, últimos 7 días y alertas de stock) y métricas base para admin (`feature/e6-dashboards-metrics`).
- [ ] **Día 3 (08/12/2026):** Paneles completos de Dashboard para admin (ingresos brutos, costos, ganancias reales, transacciones, ticket promedio, semana, mes, valor inventario, efectivo, tarjeta, últimos 7 días, producto estrella y alertas) (`feature/e6-dashboards-metrics`).
- [ ] **Día 4 (09/12/2026):** Botón *Analizar* en Dashboard (alertas, sugerencias de proveedores y promociones sugeridas) + resiliencia IA (`RF-11` sin `ANTHROPIC_API_KEY`, `< 2` días o fallo externo) (`feature/e6-anthropic-ai-resilience`).
- [ ] **Día 5 (10/12/2026):** Ejecución de suite automatizada (`npm test` en verde), compilación `npm run build` sin errores y demo final ante el profesor (Product Owner) (`feature/e7-qa-tests-build`).

---

## 5. Saul (Integrante 3 — Punto de Venta (POS) e Historial de Tickets)

### Alcance asignado
- **Requisitos Funcionales:**
  - `RF-3`: Punto de Venta (POS).
  - `RF-4`: Registro de venta y descuento atómico de inventario.
  - `RF-5`: Historial de ventas.
- **Requisitos No Funcionales:**
  - Manejo de errores e integridad: actualizaciones atómicas condicionales en MongoDB para evitar stock negativo ante concurrencia.
  - Rendimiento e idioma: búsqueda ágil en POS priorizando coincidencia exacta de código de barras, interfaz en `es-MX` y montos en `MXN`.

### Épicas, Historias y Subtareas (Jira)
- **Épica `E4` — Punto de Venta (POS) e Historial de Ventas**
  - `S4-1` (RF-3 & RF-4): Punto de Venta (POS) y descuento atómico de inventario
    - `ST4-1-1`: `[BE]` `POST /api/sales` validando productos activos, stock disponible (actualización atómica condicional), carrito no vacío y cuadre pago mixto `<= $0.01` con `HTTP 422`.
    - `ST4-1-2`: `[FE]` Ruta **POS** (barra de búsqueda/escaneo con lista vacía `[]` si no hay texto, lista de productos abajo y panel derecho de cobro: efectivo con monto recibido/cambio y alerta de faltante, tarjeta, mixto).
  - `S4-2` (RF-5): Historial de ventas
    - `ST4-2-1`: `[BE]` `GET /api/sales` paginado devolviendo ID de ticket, fecha, datos del cajero, método de pago y total.
    - `ST4-2-2`: `[FE]` Ruta **Historial** con botón *Nueva venta* hacia POS y tabla con columnas requeridas.

### Ramas de GitHub
- `feature/e4-pos-checkout`
- `feature/e4-sales-history`

### Entregables diarios
- [ ] **Día 1 (06/12/2026):** Layout inicial de la ruta **POS** (barra de búsqueda/escaneo, lista de productos y panel derecho de cobro) (`feature/e4-pos-checkout`).
- [ ] **Día 2 (07/12/2026):** Búsqueda por código de barras/nombre (lista vacía `[]` sin texto) y cobro en POS (efectivo con cálculo de cambio/alerta de faltante, tarjeta y mixto) (`feature/e4-pos-checkout`).
- [ ] **Día 3 (08/12/2026):** `POST /api/sales` con descuento atómico de stock (`HTTP 422` si está inactivo, sin stock o mixto descuadrado `> $0.01`) y ruta **Historial** (botón *Nueva venta* hacia POS + tabla de tickets) (`feature/e4-pos-checkout` y `feature/e4-sales-history`).
- [ ] **Día 4 (09/12/2026):** Pruebas de concurrencia/stock insuficiente (`422`), pago mixto, historial y merge de POS/Historial a `develop`.
- [ ] **Día 5 (10/12/2026):** Validación en vivo del flujo de cobro, descuento real de existencias y consulta en **Historial**.

---

## Cronograma general (Daily Focus del Sprint)

| Día | Fecha | Daily Focus |
| :--- | :--- | :--- |
| **Día 1** | Domingo 06/12/2026 | Confirmar repositorio, ramas `feature/...` creadas desde `develop`, conexión a MongoDB y arranque de vistas base. |
| **Día 2** | Lunes 07/12/2026 | Fusionar base y autenticación a `develop` para que todos trabajen con tokens reales y modelos listos. |
| **Día 3** | Martes 08/12/2026 | Conectar ventas con descuento atómico de inventario e historial, y avanzar el corte en dos modales. |
| **Día 4** | Miércoles 09/12/2026 | Cerrar integración de IA y resiliencia, fusionar ramas pendientes a `develop` y dejar el sistema funcional de punta a punta. |
| **Día 5** | Jueves 10/12/2026 | Validar `npm test` en verde, `npm run build` sin errores, datos semilla listos y ensayo del flujo completo para el Product Owner. |
