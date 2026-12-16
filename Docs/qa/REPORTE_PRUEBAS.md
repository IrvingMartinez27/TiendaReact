# Reporte de verificación — Tienda (POS)

- **Fecha:** 15/12/2026, 6:21:45 p.m.
- **Rama / commit:** feature/e7-qa-tests-build @ de03796
- **Resultado general:** ✅ Todo en orden

## Verificaciones automáticas

| Verificación | Resultado |
| :--- | :--- |
| Pruebas del backend (`node --test`) | ✅ 65 de 65 aprobadas |
| Build de producción (`npm run build`) | ✅ sin errores |
| Sin `.env` ni claves en el repositorio | ✅ sin hallazgos |

## Cobertura por requisito

| Requisito | Pruebas que lo mencionan | Resultado |
| :--- | :--- | :--- |
| RF-1 | 3 | ✅ |
| RF-2 | 3 | ✅ |
| RF-3 | 3 | ✅ |
| RF-4 | 4 | ✅ |
| RF-5 | 1 | ✅ |
| RF-6 | 1 | ✅ |
| RF-7 | 2 | ✅ |
| RF-8 | 1 | ✅ |
| RF-9 | 1 | ✅ |
| RF-10 | 3 | ✅ |
| RF-11 | 5 | ✅ |
| RF-12 | 3 | ✅ |

## Detalle de pruebas

- ✅ POST /api/auth/login valida bcrypt, cuenta activa y emite JWT firmado sin exponer password (RF-1)
- ✅ POST /api/auth/login rechaza campos vacios con HTTP 422
- ✅ POST /api/auth/login rechaza cuenta inactiva con HTTP 403 sin emitir token (RF-1)
- ✅ POST /api/auth/login aplica bloqueo temporal HTTP 429 tras 5 intentos fallidos (ST2-1-2)
- ✅ Middleware authenticate responde HTTP 401 ante token ausente, manipulado o expirado (ST2-2-1)
- ✅ Middleware requireRole bloquea cajero con HTTP 403 y permite admin con HTTP 200 (ST2-2-2)
- ✅ Endpoints /api/categories y /api/providers exigen JWT (401) y rol admin (403)
- ✅ CRUD /api/categories valida duplicados (409), validaciones (422), IDs (400) y bloqueo con productos (409) (RF-8)
- ✅ CRUD /api/providers normaliza dias lunes-domingo, valida campos (422) y bloquea eliminacion con productos (409) (RF-9)
- ✅ GET /api/dashboard/metrics sin token responde HTTP 401 (RF-1, RF-2)
- ✅ GET /api/dashboard/metrics con rol desconocido responde HTTP 403
- ✅ Admin recibe todos los paneles financieros redondeados a 2 decimales (RF-2)
- ✅ Cajero recibe solo la vista operativa sin costos, ganancias ni datos financieros (RF-2)
- ✅ Últimos 7 días incluye hoy y rellena con ceros los días sin ventas
- ✅ Rangos de fecha: hoy desde 00:00, semana desde lunes y mes desde el día 1
- ✅ Ticket promedio es 0 cuando no hay transacciones (sin división entre cero)
- ✅ Sin modelos Sale/Product registrados responde HTTP 503 controlado en es-MX
- ✅ Análisis correcto: envía versión y modelo, sin temperature, y lee el bloque de texto
- ✅ RF-11: sin ANTHROPIC_API_KEY responde controlado sin llamar a la IA
- ✅ RF-11: historial menor a 2 días responde controlado
- ✅ RF-11: error HTTP, timeout, rechazo y JSON inválido no lanzan excepción
- ✅ POST /api/dashboard/analysis: 401 sin token, 403 cajero y 200 admin
- ✅ /api/debtors exige JWT (401) y permite admin y cajero (RF-6)
- ✅ POST /api/debtors registra deudor y rechaza montos menores a $0.01 (422)
- ✅ GET /api/debtors lista solo pendientes con total por cobrar y paginación
- ✅ PATCH /api/debtors/:id/pay liquida la deuda una sola vez (409) y valida el id (400/404)
- ✅ Mapea CastError de Mongoose a HTTP 400 en es-MX sin stack trace
- ✅ Mapea ValidationError de Mongoose a HTTP 422 con detalle de campos
- ✅ Mapea clave duplicada Mongo 11000 a HTTP 409 en es-MX
- ✅ Error no controlado responde HTTP 500 generico sin exponer trazas ni detalles internos
- ✅ Ruta inexistente responde HTTP 404 controlado en es-MX
- ✅ GET /api/health responde HTTP 200 con metadatos del servicio en es-MX
- ✅ CORS restringido rechaza origenes no permitidos con HTTP 403
- ✅ models/index.js exporta y registra los 7 modelos oficiales en Mongoose
- ✅ Category: valida nombre obligatorio y define índice único insensible a mayúsculas
- ✅ Provider: normaliza días de preventa/reparto (lunes-domingo) y valida correo opcional
- ✅ Product: calcula salePrice a 2 decimales (porcentaje y monto_fijo), barcode opcional único y refs
- ✅ Sale: cumple contrato de Dashboard/POS, autogenera ticketNumber y rechaza carrito vacío
- ✅ Debtor: valida monto mínimo de $0.01 y defaults para fiado
- ✅ ShiftClosure: valida periodo, top 3 productos, efectivo siguiente turno y fallback IA
- ✅ Integración con errorHandler: ValidationError real de Debtor responde HTTP 422 en es-MX
- ✅ Endpoints /api/products protegen CRUD solo para admin (401/403) y permiten /search al cajero sin costos
- ✅ CRUD /api/products calcula salePrice a 2 decimales (porcentaje y monto_fijo), permite barcode opcional y rechaza duplicados (409) (RF-7)
- ✅ Búsqueda de /api/products prioriza coincidencia exacta de código de barras y valida referencias (422) (RF-7)
- ✅ Expiracion y manipulacion de JWT devuelve HTTP 401 en todas las rutas privadas de /api/auth y /api/users
- ✅ Rol cajero recibe HTTP 403 FORBIDDEN en todos los metodos de /api/users y en /api/auth/admin-check (RF-12)
- ✅ Usuario desactivado con token previo recibe HTTP 403 ACCOUNT_INACTIVE en /api/auth/me
- ✅ POS, historial y búsqueda exigen JWT válido y aceptan admin y cajero (RF-3, RF-5)
- ✅ POST /api/sales cobra en efectivo, calcula cambio y descuenta stock (RF-3, RF-4)
- ✅ POST /api/sales acepta tarjeta y mixto, y une productos repetidos del carrito (RF-4)
- ✅ POST /api/sales rechaza carrito vacío, producto inactivo, stock insuficiente, efectivo insuficiente y mixto descuadrado sin descontar stock (RF-4)
- ✅ Dos cobros simultáneos por la última unidad: uno se registra y el otro recibe 422 sin stock negativo (RF-4)
- ✅ Búsqueda del POS devuelve [] sin texto, prioriza código de barras exacto y oculta costos (RF-3)
- ✅ Middleware sanitizeNoSql elimina operadores MongoDB ($ y .) y claves peligrosas en body y query
- ✅ POST /api/auth/login bloquea intento de NoSQL Injection con HTTP 422 sin emitir token
- ✅ /api/shift-closures exige JWT (401) y es solo para admin (403 cajero) (RF-10)
- ✅ Preview sin cortes previos consolida desde las 00:00 con métricas, ganancias y Top 3
- ✅ POST guarda el corte y varios cortes el mismo día no duplican ventas (RF-10)
- ✅ POST valida el efectivo del siguiente turno (422) y rechaza un periodo desactualizado (409)
- ✅ Si la IA falla el corte se guarda igual con respuesta controlada (RF-11)
- ✅ RF-10: predicción IA del día siguiente con el contrato del corte
- ✅ RF-11: predicción controlada sin clave, sin historial o con la IA caída
- ✅ GET /api/users rechaza peticiones sin token con HTTP 401 y de cajero con HTTP 403 (RF-12)
- ✅ CRUD completo de /api/users para administrador: listar, crear con bcrypt, editar y desactivar logicamente (RF-12)
- ✅ Validaciones de /api/users: ID malformado (400), datos invalidos (422) y bloqueo de autodesactivacion (422)

## Alcance de estas pruebas

Las pruebas usan repositorios en memoria y respuestas de IA simuladas: comprueban reglas de
negocio, códigos HTTP y permisos, pero **no** las consultas reales contra MongoDB.

## Demo manual (ST7-2-1) — marcar con una base de datos real

Preparación: `MONGO_URI` en `backend/.env`, `npm --prefix backend run seed:users`,
`npm --prefix backend run dev` y `npm --prefix frontend run dev`. Abrir http://localhost:5173.

- [ ] Login de administrador y de cajero (el cajero no ve Inventario, Corte ni Usuarios)
- [ ] Alta de categoría, proveedor y producto (precio de venta calculado)
- [ ] Cobro en POS: efectivo, tarjeta y mixto; el stock baja
- [ ] La venta aparece en Historial
- [ ] Alta y liquidación de un deudor
- [ ] Corte de turno en dos pasos con predicción de IA
- [ ] Dashboard con cifras reales y botón Analizar (requiere ventas de 2 días distintos)
