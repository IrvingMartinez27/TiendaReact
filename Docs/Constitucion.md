# Constitución del Proyecto — Tienda (POS y Gestión de Abarrotes)

Principios innegociables. Toda spec, plan, rama y tarea de Jira debe cumplirlos.

1. **Stack oficial y programación asíncrona:** Backend en **Node.js 24+ (`v24.20.0`, ESM) + Express `^4.21.2` + Mongoose `^8.13.2`** conectado a **MongoDB Atlas**; frontend SPA responsivo en **React `^19.0.0` + Vite `^6.2.4` + Tailwind CSS `^4.1.3` + `react-router-dom` `^7.4.1` + `axios` `^1.8.4`**. Toda operación de I/O, base de datos, hashing (`bcryptjs` `^3.0.3`) y firma/verificación JWT (`jsonwebtoken` `^9.0.3`) debe ser asíncrona (`async/await`, `Promise`, callbacks donde corresponda), evitando dependencias innecesarias y llamadas bloqueantes.
2. **La spec manda:** Ningún comportamiento, endpoint ni pantalla se implementa si no está definido en [Spec.md](./Spec.md) y vinculado a una Épica/Historia/Subtarea del backlog ([backlog_tienda_jira-v3.csv](./backlog_tienda_jira-v3.csv)). Si falta una decisión o hay una duda abierta, se detiene el trabajo y se pregunta antes de implementar.
3. **Lógica separada de interfaz y archivos principales limpios:**
   - **Backend:** `app.js` solo ensambla middlewares y rutas; la lógica de negocio vive en `services/`, el modelado en `models/` y la capa HTTP en `controllers/` y `routes/`, de modo que el núcleo sea testeable de forma aislada.
   - **Frontend:** `App.jsx` solo compone providers y rutas; la interfaz se divide en componentes reutilizables comunicados mediante `props` y callbacks, separados del cliente HTTP en `services/`.
4. **Tests y build como puerta:** Cada tarea termina con sus pruebas automatizadas en verde usando el runner nativo de Node (`node --test` vía `npm --prefix backend test`) y compilación limpia de producción (`npm --prefix frontend run build`). Prohibido avanzar o fusionar a `develop`/`main` con tests en rojo.
5. **Persistencia íntegra y seguridad por defecto:** Toda la persistencia reside en **MongoDB Atlas** con schemas Mongoose tipados, índices únicos y actualizaciones atómicas condicionales (sin stock negativo). Ningún secreto ni archivo `.env` se sube al repositorio (solo `.env.example`). Contraseñas siempre hasheadas con `bcryptjs`, rutas privadas verificadas con `jwt.verify` (`401`), control de acceso por rol (`403`), bloqueo tras 5 intentos fallidos (`429`), CORS restringido (`cors` `^2.8.5`), cabeceras seguras (`helmet` `^8.1.0`), sanitización global contra NoSQL Injection (`$` / `.` + `sanitizeFilter`) y middleware centralizado de errores (`400`/`409`/`422`) sin exponer trazas internas.
6. **Resiliencia ante servicios externos (IA):** Las llamadas a Anthropic deben usar timeouts acotados; si falta `ANTHROPIC_API_KEY`, el historial es menor a 2 días o el servicio falla, el sistema devuelve una respuesta JSON controlada sin bloquear el corte de turno ni el POS (`RF-11`).
7. **Idioma y formato:** Código e identificadores técnicos en inglés; interfaz de usuario, mensajes de error y documentación en español de México (`es-MX`) con montos en `MXN` a dos decimales.
8. **Flujo GitFlow y trazabilidad Jira:** Todo desarrollo se realiza en ramas `feature/...` creadas desde `develop`, integradas mediante Pull Request revisado hacia `develop` y promovidas a `main` únicamente en versiones estables.

---

## Estándar de programación asíncrona y optimización

- **`async / await` como patrón principal:** Todas las consultas a MongoDB (Mongoose), operaciones criptográficas (`bcryptjs.genSalt`, `bcryptjs.hash`, `bcryptjs.compare`), llamadas HTTP (`axios`) y scripts de datos semilla deben implementarse de forma asíncrona.
- **`Promise` y paralelismo (`Promise.all` / `Promise.allSettled`):**
  - Las APIs basadas en callbacks (como `jwt.sign` y `jwt.verify`) se encapsulan en `Promise` dentro de `backend/src/utils/jwt.js`.
  - Cuando existan consultas u operaciones independientes (por ejemplo, métricas de Dashboard o carga de catálogos), se ejecutan en paralelo con `Promise.all` para reducir latencia.
- **`Callbacks` idiomáticos:**
  - En backend: cadena de middlewares de Express `(req, res, next)` y validación dinámica de CORS `origin(origin, callback)`.
  - En frontend: manejadores de eventos y comunicación hijo → padre (`onSubmit`, `onEdit`, `onToggleStatus`, `onClose`, `onLogout`) y registro de callbacks de sesión no autorizada (`registerUnauthorizedHandler`).
- **Propagación centralizada de errores asíncronos:** Todo controlador Express usa `asyncHandler` (`Promise.resolve(fn(req, res, next)).catch(next)`) para evitar `try/catch` repetitivos y garantizar que cualquier promesa rechazada llegue al middleware centralizado de errores.
- **Cero bloqueo del Event Loop:** Quedan prohibidas funciones síncronas bloqueantes (`*Sync`, `bcrypt.hashSync`, `bcrypt.compareSync`) dentro de rutas o servicios HTTP.

---

## Estándar de arquitectura Frontend (React, `props` y componentes)

- **`App.jsx` minimalista y declarativo:** Reservado exclusivamente para providers globales (`AuthProvider`), enrutamiento (`BrowserRouter`, `Routes`, `Route`) y composición de guards (`ProtectedRoute` con `allowedRoles` vía `props`). Sin lógica de negocio ni peticiones HTTP directas.
- **Separación por responsabilidades:**
  - **Páginas / Contenedores (`src/pages/`):** Orquestan estado, efectos asíncronos y llamadas a `src/services/`, pasando datos y callbacks a componentes presentacionales.
  - **Componentes reutilizables (`src/components/`):** Formularios, tablas, modales, barras y tarjetas construidos como **componentes funcionales puros** que reciben datos por **`props`** (flujo unidireccional) y notifican acciones mediante **callbacks por `props`**.
  - **Context API y Hooks personalizados (`src/context/`):** Estado global de autenticación y rol (`AuthContext` / `useAuth`) para evitar *prop drilling* innecesario.
  - **Servicios HTTP (`src/services/`):** Toda comunicación con la API pasa por el cliente `axios` centralizado (`api.js`), con interceptores de promesas para inyectar `Authorization: Bearer <token>` y redirigir a `/login` ante `HTTP 401`.
- **Optimización y limpieza de efectos:** Uso de `useMemo` y `useCallback` en valores de contexto y listas derivadas por rol, además de funciones de limpieza (`cleanup`) en `useEffect` (temporizadores y cancelación de actualizaciones asíncronas tras desmontar un componente).

---

## Versiones oficiales del stack

| Capa | Herramienta / Paquete | Versión |
| :--- | :--- | :--- |
| **Entorno** | Node.js (ESM) | `v24.20.0` (`20+` compatible) |
| **Entorno** | npm | `11.19.0` |
| **Control de versiones** | Git | `2.55.0` |
| **Base de datos** | MongoDB Atlas | Clúster remoto (`mongodb+srv`) |
| **Backend** | `express` | `^4.21.2` |
| **Backend** | `mongoose` | `^8.13.2` |
| **Backend** | `bcryptjs` | `^3.0.3` |
| **Backend** | `jsonwebtoken` | `^9.0.3` |
| **Backend** | `cors` | `^2.8.5` |
| **Backend** | `helmet` | `^8.1.0` |
| **Backend** | `dotenv` | `^16.4.7` |
| **Pruebas (Backend)** | `node:test` (nativo de Node.js) | Incluido en Node `v24.20.0` |
| **Frontend** | `react` / `react-dom` | `^19.0.0` |
| **Frontend** | `vite` | `^6.2.4` |
| **Frontend** | `@vitejs/plugin-react` | `^4.3.4` |
| **Frontend** | `tailwindcss` / `@tailwindcss/vite` | `^4.1.3` |
| **Frontend** | `react-router-dom` | `^7.4.1` |
| **Frontend** | `axios` | `^1.8.4` |
| **Frontend** | `lucide-react` | `^0.487.0` |
