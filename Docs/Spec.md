# Spec 001 — Sistema de Gestión y Punto de Venta para Tienda de Abarrotes (Tienda)

## Contexto y objetivo

Una tienda de abarrotes que lleva sus ventas, inventario, proveedores, deudores y cortes de caja de forma manual pierde control sobre sus existencias reales, sus ganancias netas y sus necesidades de resurtido. El objetivo de **Tienda** es centralizar y automatizar la gestión diaria mediante un punto de venta (POS) conectado al inventario, con control de acceso por roles (**administrador** y **cajero**) para resguardar la información financiera. El sistema administrará catálogo y precios automáticos, compras y ajustes de stock, clientes fiados y cortes de turno exactos, complementados con reportes visuales y análisis con IA para optimizar las decisiones comerciales.

---

## Usuarios / actores

* **Administrador:** Dueño de la tienda con acceso total a la aplicación y a todos los endpoints protegidos: dashboard financiero y análisis con IA, punto de venta (POS), historial de ventas, deudores, pantallas CRUD de productos, categorías, proveedores, promociones y usuarios, movimientos de inventario y cortes de turno con predicción de IA.
* **Cajero:** Personal de mostrador autenticado con acceso limitado a las tareas de caja: dashboard operativo, punto de venta (POS), historial y detalle de ventas, gestión de deudores y edición de su propio perfil.

---

## Historias de usuario

* **H1 (Administrador):** Como administrador, quiero iniciar sesión de forma segura, operar el punto de venta, administrar los catálogos de productos, categorías, proveedores, promociones y cuentas de usuario, registrar compras y ajustes de inventario, realizar cortes de turno y consultar métricas financieras junto con análisis y predicciones asistidas por IA, para mantener el control total operativo, comercial y financiero de la tienda.
* **H2 (Cajero):** Como cajero, quiero iniciar sesión, visualizar mi panel operativo diario (ventas del día, comportamiento de los últimos 7 días y alertas de existencias bajas o agotadas), buscar productos para cobrar ventas en efectivo, tarjeta o pago mixto, consultar el historial y detalle de los tickets, registrar y liquidar clientes con deuda pendiente (fiado) y editar los datos de mi propio perfil, para atender al cliente en mostrador de forma ágil y llevar el control operativo de mi turno sin acceder a costos ni información financiera confidencial.

---

## Requisitos funcionales (criterios de aceptación en EARS)

* **RF-1 (Inicio de sesión y autenticación JWT):** CUANDO un usuario (administrador o cajero) ingresa sus credenciales en la pantalla de login, EL SISTEMA validará que la cuenta esté activa y que la contraseña coincida (mediante `bcrypt`), emitiendo un token JWT firmado con tiempo de expiración para permitir el acceso a las rutas protegidas según su rol. SI el token falta, está alterado o expiró, ENTONCES EL SISTEMA responderá con `HTTP 401` y redirigirá al login.
* **RF-2 (Dashboard y análisis con IA):** CUANDO un usuario autenticado accede a la ruta **Dashboard**, EL SISTEMA mostrará:
  * **Para el administrador:** el botón **Analizar** (que invoca a la IA para generar alertas, sugerencias de proveedores y promociones sugeridas) y los paneles de ingresos brutos, costos, ganancias reales, ventas, transacciones, ticket promedio, ventas de la semana, ventas del mes, valor de inventario, efectivo, tarjeta, ventas de los últimos 7 días, producto estrella (más vendido) y alertas de stock.
  * **Para el cajero:** únicamente la vista operativa (ventas del día, ventas de los últimos 7 días y alertas de stock, sin mostrar costos, ganancias ni el análisis de IA).
  * **Periodos y reglas de cálculo de los paneles** (hora local del servidor, montos en `MXN` redondeados a 2 decimales):
    * **Del día** (desde las `00:00` de hoy): ingresos brutos, costos, ganancias reales, transacciones, ticket promedio, efectivo y tarjeta. Los paneles "ventas" e "ingresos brutos" corresponden al mismo monto (suma del total de las ventas del día) y se muestran una sola vez como **Ingresos brutos**.
    * **Costos:** suma de `cantidad × costo unitario` de cada producto vendido, usando el costo registrado en la venta. **Ganancias reales** = ingresos brutos − costos. **Ticket promedio** = ingresos brutos ÷ transacciones (`$0.00` si no hay transacciones).
    * **Efectivo / tarjeta:** montos aplicados al total de cada venta (en pago mixto se suma cada parte a su método; el cambio entregado no se cuenta como efectivo).
    * **Ventas de la semana:** desde el **lunes** `00:00` de la semana actual. **Ventas del mes:** desde el **día 1** `00:00` del mes actual.
    * **Ventas de los últimos 7 días:** 7 días incluyendo hoy, uno por día; los días sin ventas se muestran en `$0.00`.
    * **Producto estrella:** el producto con más unidades vendidas en el **mes actual**.
    * **Valor de inventario:** suma de `costo × stock` de los productos activos. **Alertas de stock:** productos activos con `stock <= stock mínimo`.
* **RF-3 (Punto de Venta - POS):** CUANDO un usuario autenticado opera en la ruta **POS**, EL SISTEMA ofrecerá una barra para escanear o escribir el código de barras o el nombre del producto, mostrando debajo la lista de productos agregados y a la derecha el panel de cobro con el total a cobrar y la selección de método de pago (`efectivo`, `tarjeta` o `mixto`). CUANDO se selecciona pago en efectivo, EL SISTEMA solicitará el monto recibido y calculará automáticamente el cambio a entregar.
* **RF-4 (Registro de venta y descuento de inventario):** CUANDO se confirma un cobro en el POS con productos activos y stock disponible, EL SISTEMA registrará la venta en base de datos y descontará el inventario de forma atómica. SI algún producto está inactivo, no tiene stock suficiente o el pago mixto difiere del total en más de `$0.01`, ENTONCES EL SISTEMA cancelará el cobro devolviendo `HTTP 422` sin descontar existencias.
* **RF-5 (Historial de ventas):** CUANDO un usuario autenticado accede a la ruta **Historial**, EL SISTEMA mostrará un botón de **Nueva venta** que redirige a la ruta **POS**, junto con una tabla de ventas registradas con las columnas: **ID de venta/ticket**, **fecha**, **cajero** que realizó la transacción, **método de pago** y **total**.
* **RF-6 (Gestión de Deudores):** CUANDO un usuario autenticado accede a la ruta **Deudores**, EL SISTEMA mostrará un panel con el **total pendiente por cobrar**, una tabla con los deudores (**nombre**, **fecha** y **cantidad**) y un botón para abrir el modal **Nueva persona deudora** con los campos: **nombre**, **cantidad que debe** (mínimo `$0.01`) y **notas** (opcional), permitiendo además marcar deudas como pagadas para actualizar el saldo pendiente.
* **RF-7 (Catálogo de Inventario y cálculo de precio):** CUANDO el administrador accede a la ruta **Inventario**, EL SISTEMA mostrará la tabla del catálogo de productos con las columnas: **código**, **nombre**, **categoría**, **proveedor**, **costo**, **precio de venta**, **stock** y **estado**, junto con el botón **Nuevo producto**. Al abrir el modal, solicitará: **código de barras** (opcional), **nombre del producto**, **categoría** (lista desplegable), **proveedor** (lista desplegable), **costo de proveedor**, **tipo de ganancia** (lista desplegable: porcentaje o monto fijo), **valor de ganancia**, **stock actual**, **stock mínimo** y **unidad** (lista desplegable: pieza, kilo, litro o caja), calculando automáticamente el precio de venta redondeado a dos decimales.
* **RF-8 (Gestión de Categorías):** CUANDO el administrador accede a la ruta **Categorías**, EL SISTEMA permitirá registrar categorías ingresando su **nombre** y mostrará una tabla con la columna **nombre**. SI se intenta eliminar una categoría que tiene productos asociados, ENTONCES EL SISTEMA impedirá la eliminación respondiendo con `HTTP 409/422`.
* **RF-9 (Gestión de Proveedores):** CUANDO el administrador accede a la ruta **Proveedores**, EL SISTEMA mostrará una tabla con las columnas **nombre**, **teléfono**, **preventa** y **reparto**, y un modal de registro con los campos: **nombre del proveedor**, **teléfono** (opcional), **correo** (opcional), casillas de verificación (`checkbox`) de **días de preventa** (lunes a domingo) y casillas de verificación (`checkbox`) de **días de reparto** (lunes a domingo). SI se intenta eliminar un proveedor con productos asociados, ENTONCES EL SISTEMA impedirá la eliminación respondiendo con `HTTP 409/422`.
* **RF-10 (Corte de turno y predicción con IA):** CUANDO el administrador accede a la ruta **Corte** y abre el modal **Finalizar turno**, EL SISTEMA consolidará las ventas desde el último corte registrado (o desde las `00:00` del día actual si no hay cortes previos) mostrando: **ventas realizadas**, **productos vendidos**, **efectivo cobrado**, **tarjeta cobrada**, **total de ingresos**, **top 3 más vendidos del día**, **costo de productos**, **ganancia bruta** y **ganancia neta**. Al presionar **Siguiente**, EL SISTEMA abrirá un segundo modal solicitando la **cantidad de efectivo en caja para el siguiente turno**; al confirmar **Finalizar turno**, guardará el corte y generará una **predicción de ventas para el día siguiente con IA**.
* **RF-11 (Resiliencia de servicios de IA):** SI al ejecutar el análisis del Dashboard o la predicción del Corte falta la clave de API (`ANTHROPIC_API_KEY`), el historial de ventas es menor a 2 días o el servicio externo de IA falla, ENTONCES EL SISTEMA devolverá una respuesta JSON controlada sin interrumpir el cierre del corte ni el resto de la aplicación.
* **RF-12 (Gestión de Usuarios - Solo Administrador):** CUANDO un administrador accede a la ruta **Usuarios**, EL SISTEMA mostrará el botón **Nuevo usuario** (modal con **nombre**, **correo**, **contraseña** y **rol**: cajero o administrador) y una tabla con las columnas: **nombre**, **correo**, **rol**, **estado** (activo o inactivo) y **acciones** (para editar nombre, correo, contraseña, rol o desactivar la cuenta). MIENTRAS el usuario autenticado tenga rol **cajero**, EL SISTEMA bloqueará el acceso a esta ruta y a sus endpoints devolviendo `HTTP 403`.

---

## Requisitos no funcionales

* **Arquitectura y stack tecnológico:** Backend API REST en Node.js con Express y ODM Mongoose conectado a MongoDB; frontend SPA responsivo en React con Vite, compatible con navegadores modernos en escritorio y móvil.
* **Modelado de datos (schemas Mongoose):** Definición de schemas tipados y validados para `User`, `Product`, `Category`, `Provider`, `Sale`, `Debtor` y `ShiftClosure`, con sus relaciones e índices únicos correspondientes (por ejemplo, correo único en `User` y nombre único en `Category`).
  * **Campos mínimos que consume el Dashboard (`RF-2`):**
    * `Sale`: `createdAt`, `total`, `payment.cash` y `payment.card` (montos aplicados al total, sin el cambio entregado) e `items[]` con `product` (ref a `Product`), `name`, `quantity`, `unitCost` (costo del producto al momento de la venta) y `subtotal`.
    * `Product`: `name`, `cost`, `stock`, `minStock`, `unit` y `active`.
* **Seguridad y autenticación:** Contraseñas hasheadas obligatoriamente con `bcrypt` (nunca en texto plano); credenciales de base de datos, secreto de firma JWT (`JWT_SECRET`), expiración (`JWT_EXPIRES_IN`) y claves de IA (`ANTHROPIC_API_KEY`) cargadas exclusivamente desde variables de entorno (`.env`). Verificación criptográfica de tokens en cada ruta privada mediante `jwt.verify`, CORS restringido al origen del frontend y límite de intentos fallidos en login (5 intentos).
* **Manejo de errores e integridad:** Middleware centralizado de errores en Express que traduzca errores de validación de Mongoose (`HTTP 422`), `CastError` de identificadores inválidos (`HTTP 400`) y claves duplicadas (`HTTP 409`) a respuestas JSON controladas; actualizaciones atómicas condicionales en MongoDB para evitar stock negativo ante concurrencia.
* **Rendimiento e idioma:** Búsquedas ágiles en POS e inventario priorizando coincidencia exacta de código de barras, paginación en listados, timeouts acotados en las peticiones a la API de IA e interfaz y mensajes completamente en español de México (`es-MX`) con montos en `MXN`.

---

## Casos límite

* **JWT ausente, expirado o manipulado:** Si una petición a una ruta privada no incluye token, tiene firma inválida o expiró, el backend responde con `HTTP 401` y el frontend redirige al login → `RF-1`
* **Cuenta de usuario inactiva:** Si un usuario desactivado intenta iniciar sesión, el sistema rechaza el acceso al validar el estado de la cuenta → `RF-1`
* **Fuerza bruta en login:** Tras 5 intentos fallidos de inicio de sesión se aplica bloqueo temporal → `RF-1` / `RNF (Seguridad y autenticación)`
* **Acceso indebido de cajero a información financiera o gestión de usuarios:** El cajero solo visualiza el dashboard operativo (sin costos, ganancias ni IA) y recibe `HTTP 403` si intenta acceder a la ruta o endpoints de Usuarios → `RF-2`, `RF-12`
* **Venta con producto inactivo, stock insuficiente o concurrencia:** Si algún producto está inactivo o no tiene existencias suficientes (incluyendo dos cobros simultáneos por las últimas unidades mediante actualización atómica), se cancela la operación con `HTTP 422` sin descontar inventario → `RF-4` / `RNF (Manejo de errores e integridad)`
* **Descuadre en pago mixto:** Si la suma de efectivo y tarjeta difiere del total de la venta en más de `$0.01`, el sistema rechaza el cobro con `HTTP 422` → `RF-4`
* **Monto inválido en deudores:** Cantidades menores a `$0.01` son rechazadas en el registro de nuevas personas deudoras → `RF-6`
* **Eliminación con referencias activas:** Intentar eliminar una categoría o un proveedor que tiene productos asociados es bloqueado respondiendo con `HTTP 409/422` → `RF-8`, `RF-9`
* **Múltiples cortes el mismo día o primer corte histórico:** Varios cortes en una misma jornada consolidan únicamente desde la marca de tiempo del último corte sin duplicar ventas; si no hay cortes previos, el rango inicia a las `00:00` del día actual → `RF-10`
* **Indisponibilidad de la IA o historial insuficiente:** Si falta `ANTHROPIC_API_KEY`, el historial de ventas es menor a 2 días o el servicio externo falla, el sistema devuelve una respuesta JSON controlada sin interrumpir el cierre del corte ni el resto de la aplicación → `RF-11`
* **Identificadores `ObjectId` inválidos y datos duplicados:** Enviar un `:id` malformado devuelve `HTTP 400` (`CastError`) y registrar datos únicos repetidos (como correo o nombre de categoría) devuelve `HTTP 409`, todo gestionado por el middleware centralizado sin exponer trazas internas → `RNF (Manejo de errores e integridad)`
* **Búsquedas vacías y carrito vacío:** Una búsqueda sin texto en el POS devuelve una lista vacía `[]` sin error, mientras que intentar confirmar una venta sin productos o con cantidad menor a 1 es rechazado con `HTTP 400/422` → `RF-3`, `RF-4`
* **Efectivo insuficiente en POS:** Si el método de pago es efectivo y el monto recibido es menor al total a cobrar, el sistema impide confirmar la venta y notifica el faltante → `RF-3`

---

## Fuera de alcance

Autorregistro público de usuarios; cancelación, edición o devolución de ventas ya registradas; facturación electrónica (CFDI); pagos o abonos parciales en deudores; aplicación automática de descuentos o promociones en el POS; integración con terminales bancarias físicas o impresoras térmicas; exportación de reportes a PDF o Excel; esquemas avanzados de sesión (refresh tokens rotativos, cookies HttpOnly con CSRF u OAuth/SSO); notificaciones automáticas; modo offline con sincronización posterior; administración multi-sucursal.

---

## Criterios de finalización

* Todos los requisitos funcionales (`RF-1` a `RF-12`) cubiertos por al menos un test automatizado de endpoint (`npm test` en verde, verificando hash con `bcrypt`, emisión/expiración de JWT `401` y control de rol `403`).
* Demo manual del flujo principal en React sin errores: **Login → Catálogos/Inventario → Cobro en POS (con descuento de stock) → Historial → Deudores → Corte de turno con IA → Dashboard**.
* Variables de entorno (`.env`) configuradas sin secretos ni contraseñas expuestas en el repositorio, y compilación de producción del frontend (`npm run build`) finalizada sin errores.

---

## Dudas abiertas

* **[NECESITA ACLARACIÓN] Productos a granel:** ¿Cómo se manejará el registro y la venta en el POS de productos a granel (como frijol, gomitas o dulces sueltos)? Específicamente, ¿el sistema permitirá cantidades decimales (por ejemplo, `0.250 kg`) o cobro por monto fijo (ej. `"$10 de frijol"`) descontando la fracción equivalente del stock?
* **[NECESITA ACLARACIÓN] Reportes de Top proveedores y categorías:** ¿El cliente requerirá en el Dashboard un ranking (Top) de los proveedores y categorías con mayores ventas, y con qué periodicidad o filtro de tiempo (semanal, mensual o rango personalizado)?
* **[NECESITA ACLARACIÓN] Resurtido y ajustes de inventario (mermas):** En la ruta de Inventario se contempla el alta y edición de productos, pero ¿el resurtido de mercancía y el registro de mermas se harán editando directamente el stock del producto o mediante un modal dedicado de movimientos de inventario con motivo obligatorio?
* **[NECESITA ACLARACIÓN] Topología de MongoDB:** ¿El backend se conectará a **MongoDB Atlas** (que soporta transacciones multi-documento nativas para el cobro en el POS) o a una instancia local standalone utilizando actualizaciones atómicas condicionales por documento?