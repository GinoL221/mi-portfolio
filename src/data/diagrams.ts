export interface DiagramNodeDetail {
  title: string;
  role: string;
  why: string;
  failure: string;
  edges: readonly string[];
}

export interface DiagramFlow {
  id: string;
  label: string;
  summary: string;
  nodes: readonly string[];
  edges: readonly string[];
}

export interface ArchitectureDiagramData {
  svgFile: string;
  title: string;
  hint: string;
  nodes: Record<string, DiagramNodeDetail>;
  flows: readonly DiagramFlow[];
}

export const ARCHITECTURE_DIAGRAMS: Record<string, ArchitectureDiagramData> = {
  tuhospedaje: {
    svgFile: "tuhospedaje-arquitectura.svg",
    title: "Arquitectura de TuHospedaje",
    hint: "Selecciona un recorrido arriba o haz clic en cualquier componente para ver su rol, la decisión técnica y cómo responde ante fallos.",
    nodes: {
      client: {
        title: "React 19 + Vite",
        role: "Interfaz SPA para huéspedes y panel de administración en escritorio; envía cookies httpOnly y cabecera XSRF-TOKEN.",
        why: "Renueva la sesión automáticamente solo ante respuestas 401 y consulta el historial antes de reintentar una reserva tras un corte de red.",
        failure: "Si se pierde la conexión durante una reserva o un inicio de sesión, verifica si el cambio se guardó antes de permitir otro intento y avisa si no puede comprobarlo.",
        edges: ["client-proxy"],
      },
      proxy: {
        title: "Caddy (Reverse proxy VPS)",
        role: "Termina HTTPS con TLS automático y reenvía /api/* al backend dentro de la red interna de Docker.",
        why: "Mantiene el backend sin puertos públicos expuestos al host y propaga la IP real del cliente para aplicar rate limiting por visitante.",
        failure: "Si el backend está reiniciándose o no responde, Caddy corta el paso sin exponer puertos internos y el cliente recibe un error controlado.",
        edges: ["client-proxy", "proxy-backend"],
      },
      backend: {
        title: "Spring Boot 4 · Java 17",
        role: "API REST en capas con filtros de seguridad previos a la base: Rate Limit, JWT + CSRF y DemoModeFilter.",
        why: "Aplicar rate limiting antes de validar JWT o consultar la base evita trabajo innecesario bajo abuso; separar 401 (sin sesión) de 403 (permisos o CSRF) permite renovación limpia en el cliente.",
        failure: "Responde contratos JSON uniformes ({error, status}) desde la frontera de seguridad (401/403/429) y desde GlobalExceptionHandler (400/404/409).",
        edges: ["proxy-backend", "backend-db", "backend-storage"],
      },
      db: {
        title: "MariaDB 10.11 + Flyway",
        role: "Persiste alojamientos, reservas, familias de refresh tokens (HMAC) y la cola email_outbox con migraciones versionadas.",
        why: "Bloquea la fila del alojamiento padre (SELECT … FOR UPDATE) al reservar para impedir superposiciones incluso sin reservas previas, mientras las búsquedas del catálogo se mantienen lock-free.",
        failure: "Dos escrituras simultáneas sobre el mismo registro devuelven 409 Conflict (@Version) y una reutilización de refresh token revoca toda la familia de sesión.",
        edges: ["backend-db", "db-outbox"],
      },
      outbox: {
        title: "Worker Outbox",
        role: "Despachador asíncrono dentro del backend que procesa correos pendientes fuera del camino crítico de la reserva.",
        why: "Evita operar un broker externo (RabbitMQ/Kafka) a esta escala usando FOR UPDATE SKIP LOCKED, lease de 5 minutos y resultados en transacciones REQUIRES_NEW.",
        failure: "Si el worker cae tras tomar un lote, el lease expira y otro ciclo lo retoma; los fallos transitorios reintentan con backoff (1m / 5m / 15m / 1h) bajo semántica at-least-once.",
        edges: ["db-outbox", "outbox-smtp"],
      },
      smtp: {
        title: "SMTP (opcional)",
        role: "Transporte externo configurable para entregar correos de bienvenida y confirmación de reserva.",
        why: "Al estar desacoplado detrás de email_outbox, el flujo de reserva no depende de la latencia ni de la disponibilidad del servidor de correo.",
        failure: "Si SMTP falla o está deshabilitado (como en la demo pública), la reserva igual queda confirmada y el correo permanece pendiente para reintento o inspección.",
        edges: ["outbox-smtp"],
      },
      storage: {
        title: "Imágenes locales",
        role: "Sirve las 190 fotografías canónicas del seed y las cargas administrativas desde /uploads y /canonical-lodging-images.",
        why: "Valida contenido real por magic bytes (JPEG, PNG, WebP, GIF hasta 5 MB, sin SVG) sin sumar dependencias externas de almacenamiento en este despliegue.",
        failure: "Rechaza archivos inválidos antes de escribir en disco; en modo demo las subidas quedan bloqueadas y al escalar a múltiples réplicas migraría a S3/R2 + CDN.",
        edges: ["backend-storage"],
      },
      demo: {
        title: "Límites activos en la demo pública (VPS)",
        role: "DemoModeFilter restringe escrituras a una lista blanca: huésped completo, panel admin de solo lectura y reinicio nocturno a las 05:00 ART.",
        why: "Todo endpoint nuevo nace bloqueado en modo demo, evitando mantener una rama separada y acotando el abuso con 20 cambios/min por IP y estadías de hasta 14 noches.",
        failure: "Cualquier escritura fuera de la lista (registro, subida de fotos, edición admin) se rechaza en el servidor; si falla el reset nocturno, el cron reintenta a los 10 minutos.",
        edges: ["proxy-backend"],
      },
    },
    flows: [
      {
        id: "reserva",
        label: "1. Reserva concurrente",
        summary:
          "El pedido viaja por HTTPS a través de Caddy y los filtros de Spring Boot. Al confirmar, MariaDB bloquea la fila del alojamiento padre (SELECT … FOR UPDATE) para serializar intentos simultáneos y evitar reservas superpuestas, mientras las búsquedas siguen sin bloqueos.",
        nodes: ["client", "proxy", "backend", "db"],
        edges: ["client-proxy", "proxy-backend", "backend-db"],
      },
      {
        id: "outbox",
        label: "2. Correo por outbox",
        summary:
          "La reserva y el aviso en email_outbox se guardan en la misma transacción. Fuera de la respuesta HTTP, el worker toma lotes con FOR UPDATE SKIP LOCKED, asigna un lease de 5 minutos, registra resultados en REQUIRES_NEW y reintenta con backoff si falla SMTP.",
        nodes: ["backend", "db", "outbox", "smtp"],
        edges: ["backend-db", "db-outbox", "outbox-smtp"],
      },
      {
        id: "sesion",
        label: "3. Sesión y renovación (401)",
        summary:
          "React envía cookies httpOnly y XSRF-TOKEN. Spring aplica rate limiting antes de tocar JWT o la base, responde 401 si expiró el acceso para que el cliente renueve una vez rotando el refresh token por familia (hash HMAC), y revoca la familia completa si detecta reuso.",
        nodes: ["client", "proxy", "backend", "db"],
        edges: ["client-proxy", "proxy-backend", "backend-db"],
      },
    ],
  },
  clara: {
    svgFile: "clara-arquitectura.svg",
    title: "Arquitectura de Clara",
    hint: "Selecciona un recorrido arriba o haz clic en cualquier componente para ver su rol, el tradeoff técnico y cómo degrada ante fallos.",
    nodes: {
      browser: {
        title: "Svelte 5 + shared/scamCore",
        role: "Interfaz WCAG 2.2 AA resultado-primero con fuentes autoalojadas. Evalúa texto pegado en el dispositivo y solo guarda preferencias de accesibilidad.",
        why: "Compartir el núcleo determinista (shared/scamCore.ts) con el backend garantiza paridad exacta (180/180 sin diferencias) y evita transmitir mensajes por defecto.",
        failure: "Si falla la segunda opinión con IA o el audio de Polly, el veredicto local se conserva intacto y la lectura cae a la voz natural del navegador.",
        edges: ["browser-edge"],
      },
      edge: {
        title: "CloudFront + S3 privado + API Gateway",
        role: "Sirve la aplicación estática desde un bucket S3 privado con OAC y expone cinco rutas HTTP API detrás de throttling por ruta.",
        why: "Acota el riesgo de denial-of-wallet en una API pública sin cuentas (1 req/s y ráfaga 3 en rutas de IA/voz) y restringe CORS al dominio de CloudFront.",
        failure: "Ante ráfagas abusivas, API Gateway rechaza el exceso con 429 antes de invocar Lambda o consumir cuota de Bedrock y Polly.",
        edges: ["browser-edge", "edge-lambda"],
      },
      lambda: {
        title: "AWS Lambda · Node.js 20 + TS",
        role: "Orquesta OCR, análisis con Bedrock, validación Zod y síntesis con Polly en memoria (512 MB, timeout 29 s), definida con AWS SAM.",
        why: "Una sola función serverless mantiene el despliegue simple y el costo proporcional al uso (~USD 0,06 por 1.000 análisis), imponiendo el piso determinista antes de responder.",
        failure: "Si un servicio de IA devuelve un formato inválido o falla, Zod rechaza la salida no estructurada y la respuesta cae de forma controlada sin bajar nunca una alerta.",
        edges: ["edge-lambda", "lambda-textract", "lambda-bedrock", "lambda-polly"],
      },
      textract: {
        title: "Amazon Textract",
        role: "Primer intento de OCR (DetectDocumentText) para extraer texto de capturas o documentos fotografiados.",
        why: "Separa la lectura de texto de la clasificación de riesgo cuando el servicio está disponible en la cuenta.",
        failure: "Si Textract responde error (por ejemplo AccessDeniedException por una política SCP) o devuelve menos de 20 palabras, Lambda deriva automáticamente a Bedrock multimodal.",
        edges: ["lambda-textract", "textract-bedrock"],
      },
      bedrock: {
        title: "Amazon Bedrock · Nova Lite",
        role: "Actúa como OCR multimodal de respaldo, análisis estructurado de fotos y segunda opinión opt-in para texto (POST /api/analyze-text).",
        why: "IAM limita el permiso únicamente al ARN de amazon.nova-lite-v1:0; la salida se fuerza a enums cerrados validados con Zod que solo pueden elevar el riesgo, nunca degradarlo.",
        failure: "Ante timeout, caída o error de esquema, el cliente conserva el resultado determinista local y nunca renderiza prosa libre del modelo en pantalla ni en el PDF.",
        edges: ["lambda-bedrock", "textract-bedrock"],
      },
      polly: {
        title: "Amazon Polly",
        role: "Sintetiza la guía en voz alta en español (Lupe) e inglés (Joanna) con velocidad ajustable mediante SSML <prosody rate> (0,8×, 1× y 1,25×).",
        why: "Recibe únicamente la orientación general fija, nunca el texto del mensaje analizado, protegiendo la privacidad del usuario.",
        failure: "Si Polly o la red fallan, la interfaz muestra un aviso claro y cambia automáticamente a la síntesis de voz del navegador (selectBestBrowserVoice).",
        edges: ["lambda-polly"],
      },
      ops: {
        title: "CloudWatch + AWS Budgets",
        role: "Registra logs estructurados con retención de 7 días, una alarma de errores de Lambda (≥ 3 en 5 minutos) y presupuesto de alerta en USD 10.",
        why: "Los logs guardan solo metadatos operativos (event, route, statusCode, durationMs, errorCode) para depurar fallos sin almacenar jamás el contenido del mensaje ni la foto.",
        failure: "AWS Budgets envía alerta pero no corta tráfico automáticamente; por eso la contención activa depende del throttling por ruta en API Gateway.",
        edges: ["edge-lambda"],
      },
      privacy: {
        title: "Privacidad por diseño (sin base de datos)",
        role: "Procesamiento efímero en memoria: sin cuentas, sin historial persistido y PDF/compartir acotados a la guía fija sin datos personales.",
        why: "Pensado para computadoras compartidas: se descartó 'retomar progreso' para no dejar mensajes sensibles guardados en el dispositivo ni en la nube.",
        failure: "Un veredicto 'Sin señales claras' no garantiza autenticidad; la interfaz instruye verificar por un canal oficial conocido fuera del mensaje.",
        edges: ["browser-edge"],
      },
    },
    flows: [
      {
        id: "texto",
        label: "1. Texto (local + opt-in)",
        summary:
          "Por defecto, el texto pegado se analiza 100 % en el navegador con shared/scamCore. Solo si la persona solicita la segunda opinión (tras revisar y borrar datos sensibles en una caja editable) se llama a POST /api/analyze-text en Bedrock con enums cerrados.",
        nodes: ["browser", "edge", "lambda", "bedrock", "privacy"],
        edges: ["browser-edge", "edge-lambda", "lambda-bedrock"],
      },
      {
        id: "foto",
        label: "2. Foto con OCR y respaldo",
        summary:
          "El navegador reduce la imagen y pide tapar datos sensibles antes de subirla. Lambda intenta Textract primero; ante error o menos de 20 palabras cae a Bedrock Nova Lite multimodal, aplica el piso determinista compartido y valida con Zod que la IA solo pueda elevar el riesgo.",
        nodes: ["browser", "edge", "lambda", "textract", "bedrock"],
        edges: ["browser-edge", "edge-lambda", "lambda-textract", "textract-bedrock", "lambda-bedrock"],
      },
      {
        id: "audio",
        label: "3. Audio sin PII",
        summary:
          "Al escuchar la guía, Clara envía a Amazon Polly solo el texto fijo de orientación (nunca el mensaje original) con velocidad SSML ajustable. Si Polly o la red fallan, avisa en pantalla y usa la voz del navegador.",
        nodes: ["browser", "edge", "lambda", "polly", "ops"],
        edges: ["browser-edge", "edge-lambda", "lambda-polly"],
      },
    ],
  },
  "mundo-3d": {
    svgFile: "mundo-3d-arquitectura.svg",
    title: "Arquitectura de Mundo-3D",
    hint: "Selecciona un recorrido arriba o haz clic en cualquier componente para ver su rol, el tradeoff técnico y cómo responde ante fallos.",
    nodes: {
      frontend: {
        title: "Astro + Nanostores (Cloudflare Pages)",
        role: "Interfaz organizada en cinco dominios (auth, cart, products, orders y commissions) con carrito local optimista y sincronización contra la API.",
        why: "Migrar de vistas EJS monolíticas a Astro en Pages separa el despliegue estático de la API y obliga en build a definir PUBLIC_API_URL para evitar apuntar a localhost por error.",
        failure: "Si se pierde la respuesta de un pedido y el comprador mantiene el carrito sin cambios, el reintento usa la misma clave de idempotencia; si modifica el carrito, cuenta como un pedido nuevo.",
        edges: ["frontend-proxy"],
      },
      proxy: {
        title: "Caddy (VPS propio)",
        role: "Termina HTTPS con TLS automático delante de la API y expone /health/live y /health/ready sin caché para comprobaciones de estado.",
        why: "Pasar la API desde un plan gratuito con suspensión a un VPS propio detrás de Caddy eliminó los arranques en frío durante la evaluación de la demo.",
        failure: "Si el backend falla al arrancar (por ejemplo por migraciones pendientes), /health/ready no pasa a saludable y el tráfico no entra a una instancia incompleta.",
        edges: ["frontend-proxy", "proxy-backend"],
      },
      backend: {
        title: "Express · TypeScript (Arquitectura Hexagonal)",
        role: "Monorepo pnpm con flujo routes → controllers → use cases → domain/ports → Sequelize adapters, más rate limiting, JWT httpOnly, CSRF HMAC y RBAC (ADMIN, STAFF, USER).",
        why: "El script architecture:check verifica automáticamente los límites hexagonales en CI y check:openapi mantiene sincronizado backend/openapi.json con las rutas.",
        failure: "En producción corre compilado desde dist/ (RUN_COMPILED=true) sin ts-node; ante errores de dominio traduce conflictos de stock, claves duplicadas y permisos en códigos HTTP consistentes.",
        edges: ["proxy-backend", "backend-control", "backend-db", "backend-storage"],
      },
      control: {
        title: "Plano de control (Sesiones demo aisladas)",
        role: "Asigna a cada visitante un espacio demo aislado con lease temporal para alternar entre comprador, taller y administrador, y lo reinicia al salir.",
        why: "Separar el plano de control de los datos de negocio permite probar borrados, stock y pedidos completos sin contaminar el catálogo de otros visitantes.",
        failure: "La concurrencia simultánea queda acotada a los slots configurados; los intentos de escritura vinculados a un lease expirado o ajeno se rechazan.",
        edges: ["backend-control", "control-db"],
      },
      db: {
        title: "MySQL 8 + Sequelize + Umzug",
        role: "Persiste catálogo, carritos, pedidos, encargos y esquemas independientes por slot demo con credenciales dedicadas y Unit of Work transaccional.",
        why: "Se abandonó sequelize.sync({ alter: true }) por migraciones explícitas con Umzug y transacciones que bloquean filas activas al descontar stock.",
        failure: "El backend aborta el arranque antes de escuchar si detecta migraciones pendientes, evitando correr sobre un esquema desfasado.",
        edges: ["backend-db", "control-db"],
      },
      storage: {
        title: "Cloudflare R2 / Disco local",
        role: "Almacena imágenes de productos mediante un puerto intercambiable: adaptador S3 para Cloudflare R2 en producción y disco local en desarrollo y tests.",
        why: "Desacoplar el almacenamiento detrás de un puerto hexagonal permite testear sin credenciales cloud y exigir las variables R2 en el preflight de producción.",
        failure: "env-preflight.js bloquea despliegues de producción si faltan DB_CA_CERT, CORS_ORIGIN o las variables del bucket R2.",
        edges: ["backend-storage"],
      },
      ci: {
        title: "CI fail-closed (5 jobs obligatorios)",
        role: "Ejecuta en paralelo quality (architecture:check, OpenAPI, lint, type-check, tests y coverage), integration, sandbox-mysql y e2e, cerrando con verification-gate.",
        why: "Ningún paso usa continue-on-error y pnpm audit es fail-closed; sandbox-mysql verifica aislamiento real en contenedores MySQL 8 descartables.",
        failure: "Cualquier fallo en un job o una vulnerabilidad en auditoría bloquea verification-gate; en E2E, tras el retry final se guardan traces y videos durante 14 días.",
        edges: ["proxy-backend"],
      },
      checkout: {
        title: "Checkout y QR simulado (2 dispositivos)",
        role: "Permite completar un pedido con clave de idempotencia, descuento de stock y un pago QR simulado escaneable desde otro dispositivo ligado al mismo intento.",
        why: "Demuestra el recorrido completo de compra y confirmación sin cobrar dinero real ni depender de pasarelas externas.",
        failure: "Si se reintenta con la misma clave de idempotencia devuelve el pedido original sin duplicar el descuento de stock; cancelar repone el stock.",
        edges: ["backend-db"],
      },
    },
    flows: [
      {
        id: "sandbox",
        label: "1. Sesión demo aislada",
        summary:
          "El visitante inicia la demo sin registrarse. El plano de control asigna un slot con esquema MySQL propio para explorar como comprador, taller o administrador sin afectar a otros visitantes, y reinicia el espacio al terminar.",
        nodes: ["frontend", "proxy", "backend", "control", "db"],
        edges: ["frontend-proxy", "proxy-backend", "backend-control", "control-db", "backend-db"],
      },
      {
        id: "checkout",
        label: "2. Checkout idempotente y QR",
        summary:
          "El carrito en Nanostores se sincroniza con la API. Al confirmar, el backend verifica que coincida con lo visto, descuenta stock en transacción con clave de idempotencia y habilita un pago QR simulado entre dos dispositivos ligado al mismo lease.",
        nodes: ["frontend", "proxy", "backend", "db", "checkout"],
        edges: ["frontend-proxy", "proxy-backend", "backend-db"],
      },
      {
        id: "seguridad",
        label: "3. Seguridad HTTP y CI",
        summary:
          "Las sesiones usan cookie httpOnly (m3d_auth) más CSRF de doble envío firmado (m3d_csrf), Helmet con CSP y rate limiting por IP/cuenta. En CI, cinco jobs fail-closed validan límites hexagonales, OpenAPI, MySQL real, sandboxes y E2E.",
        nodes: ["frontend", "proxy", "backend", "storage", "ci"],
        edges: ["frontend-proxy", "proxy-backend", "backend-storage"],
      },
    ],
  },
  cineradar: {
    svgFile: "cineradar-arquitectura.svg",
    title: "Arquitectura de CineRadar",
    hint: "Selecciona un recorrido arriba o haz clic en cualquier componente para ver cómo resuelve concurrencia en cliente, estado local y límites de una SPA sin backend.",
    nodes: {
      router: {
        title: "React 19 + React Router v8",
        role: "Enruta /, /pelicula/:id y /coleccion manteniendo búsqueda y filtros sincronizados en query params (q, genre, year, rating, sort, discover=1) con restauración de scroll.",
        why: "Usar la URL como fuente de verdad vuelve compartibles las búsquedas y conserva filtros al volver desde una ficha; el ErrorBoundary raíz evita pantallas en blanco ante errores inesperados.",
        failure: "En Netlify, public/_redirects resuelve recargas directas en /pelicula/:id y /coleccion; si ocurre un fallo de renderizado, ErrorBoundary muestra una recuperación controlada.",
        edges: ["router-catalog", "router-store"],
      },
      catalog: {
        title: "Catálogo y control de concurrencia",
        role: "Coordina filas de descubrimiento, búsqueda con debounce de 300 ms (o Enter inmediato), contador de generación y AbortController para peticiones de metadatos.",
        why: "Separar debounce (menos tráfico), contador de generación (descartar respuestas tardías fuera de orden) y AbortController (cancelar trabajo en vuelo) evita race conditions al escribir o cambiar de película rápido.",
        failure: "Si una respuesta o error llega fuera de orden para una búsqueda anterior, el contador de generación lo descarta sin pisar los resultados vigentes.",
        edges: ["router-catalog", "catalog-tmdb"],
      },
      tmdb: {
        title: "TMDB API v3 (+ JustWatch)",
        role: "Única fuente externa para catálogo, créditos, recomendaciones, tráilers bilingües (include_video_language con es-MX,es-AR) y disponibilidad watch/providers.",
        why: "Se evaluaron y descartaron OMDb, Trakt, Watchmode, YouTube Data API y Wikidata para no duplicar datos, sumar claves en cliente ni exigir OAuth.",
        failure: "La disponibilidad de streaming depende exclusivamente de lo que reporte JustWatch vía TMDB para el país elegido; ante error de red se muestra estado recuperable sin romper la colección local.",
        edges: ["catalog-tmdb", "tmdb-quickview"],
      },
      store: {
        title: "useCollection + collectionStore (v1)",
        role: "Store normalizado (moviesById, entriesById, lists) que gestiona Quiero ver, Vistas, Favoritas, puntuación (1–10), notas y listas personalizadas.",
        why: "Persiste en localStorage de forma síncrona dentro de cada mutación para evitar pérdidas frente a efectos pasivos en React 19, imponiendo que puntuar una película la marca como Vista y la retira de Quiero ver.",
        failure: "Al importar respaldos JSON o leer datos corruptos, el store valida el esquema y ofrece modo Fusionar por defecto para evitar sobrescribir la colección por accidente.",
        edges: ["router-store", "store-local"],
      },
      local: {
        title: "localStorage + respaldo JSON",
        role: "Guarda cineRadarCollection, país elegido y notas personales con auto-guardado tras 400 ms (con volcado al perder foco o cambiar de película) y migración desde cineRadarFavorites.",
        why: "Evita cuentas, backend y costos de servidor manteniendo portabilidad manual mediante exportación e importación JSON.",
        failure: "Vive acotado al navegador (~5 MB de cuota) y no sincroniza entre dispositivos ni pestañas automáticamente; el respaldo JSON mitiga pérdidas al limpiar el navegador.",
        edges: ["store-local"],
      },
      quickview: {
        title: "Vista rápida (<dialog>) y Ficha completa",
        role: "Permite inspeccionar películas sobre el catálogo sin perder scroll ni filtros, ver tráilers en idioma original y español latino, y pasar a la ficha completa de tres zonas.",
        why: "Usar <dialog> nativo entrega foco y cierre por teclado sin librerías; pasar es-MX,es-AR explícito evita que TMDB devuelva solo español de España (es-ES).",
        failure: "Si se cierra la vista rápida o se abre otra película antes de completar la carga, AbortController cancela los metadatos anteriores para evitar actualizaciones cruzadas.",
        edges: ["tmdb-quickview"],
      },
      hosting: {
        title: "Netlify SPA + 33 pruebas Playwright",
        role: "Sirve el bundle de Vite 6 con public/_redirects y cabeceras de seguridad HTTP; tests/search.spec.js valida 33 escenarios con TMDB simulado.",
        why: "Simular TMDB en Playwright vuelve deterministas las pruebas de condiciones de carrera, debounce, deep links, migración y respaldo JSON sin depender de red externa.",
        failure: "Las pruebas simulan respuestas de TMDB, por lo que no detectan cambios de contrato del servicio remoto en tiempo real.",
        edges: ["router-catalog"],
      },
      limits: {
        title: "Frontera explícita de SPA sin backend",
        role: "Declara conscientemente qué queda fuera: sin cuentas, sin sincronización cloud, sin reseñas de comunidad y con clave de cliente hacia TMDB.",
        why: "Mantener el alcance en una SPA pura elimina infraestructura innecesaria hoy y deja claro en qué punto introducir un proxy/BFF.",
        failure: "Si creciera el tráfico o hiciera falta ocultar la API key y cachear respuestas compartidas, el siguiente paso natural es un proxy ligero en el borde.",
        edges: ["catalog-tmdb"],
      },
    },
    flows: [
      {
        id: "busqueda",
        label: "1. Búsqueda sin carreras",
        summary:
          "La URL guarda q, genre, year, rating y sort. Al buscar se aplica debounce de 300 ms y un contador de generación descarta respuestas tardías; en vista rápida y ficha completa, AbortController cancela peticiones obsoletas de TMDB.",
        nodes: ["router", "catalog", "tmdb", "quickview"],
        edges: ["router-catalog", "catalog-tmdb", "tmdb-quickview"],
      },
      {
        id: "coleccion",
        label: "2. Colección local y respaldo",
        summary:
          "useCollection actualiza el store normalizado v1 y persiste de forma síncrona en localStorage (evitando pérdidas con efectos en React 19), migra favoritos previos, auto-guarda notas a los 400 ms y exporta/importa JSON en modo Fusionar o Reemplazar.",
        nodes: ["router", "store", "local", "limits"],
        edges: ["router-store", "store-local"],
      },
      {
        id: "fuente",
        label: "3. Única fuente y resiliencia",
        summary:
          "Todo el catálogo, tráilers es-MX/es-AR y proveedores por país salen de TMDB v3 (tras descartar cinco APIs redundantes). ErrorBoundary raíz, cabeceras de seguridad, _redirects y 33 pruebas Playwright con TMDB simulado cubren fallos y rutas.",
        nodes: ["router", "tmdb", "quickview", "hosting", "limits"],
        edges: ["catalog-tmdb", "tmdb-quickview"],
      },
    ],
  },
  "dental-clinic": {
    svgFile: "dental-clinic-arquitectura.svg",
    title: "Arquitectura de Dental Clinic",
    hint: "Haz clic en cualquier bloque para ver qué decide y qué ocurre si falla, o elige un recorrido arriba.",
    nodes: {
      browser: {
        title: "Svelte 5 (Cliente)",
        role: "Interfaz para tres perfiles (ADMIN, DENTIST, PATIENT) con escape por defecto contra XSS, carga server-side y cero tokens expuestos en localStorage.",
        why: "Al eliminar el almacenamiento del JWT en el navegador y no llamar a Spring Boot directamente, se reduce la superficie frente a XSS y se evita exponer la API interna.",
        failure: "Si una acción requiere cambiar la clave temporal, hooks.server.js fuerza el flujo mustChangePassword y sanea redirectTo antes de permitir navegar.",
        edges: ["browser-bff"],
      },
      bff: {
        title: "Caddy + SvelteKit 3 BFF",
        role: "Caddy termina HTTPS (HSTS y CSP estricta) y SvelteKit 3 con adapter-node resuelve apiFetch desde el servidor, guarda authToken en cookie httpOnly y valida /api/auth/me en hooks.server.js.",
        why: "Un BFF fino desacopla la vista del contrato interno de Spring Boot, oculta el puerto del backend y centraliza cabeceras de seguridad y timeouts acotados.",
        failure: "Si el backend no responde o agota el timeout, api.js y sessionGuard.js degradan con 503 recuperable preservando las cookies de sesión en lugar de desloguear al usuario.",
        edges: ["browser-bff", "bff-backend"],
      },
      backend: {
        title: "Spring Boot 4.1 (Java 21)",
        role: "API REST interna protegida con Spring Security 7: AuthRateLimitFilter (con X-BFF-Auth y X-Client-IP), JWT validado con tokenVersion, RBAC (@PreAuthorize) + pertenencia y contrato único ErrorResponse.",
        why: "Validar rol y pertenencia desde el principal autenticado (nunca desde el body) frena casos de IDOR, y unificar errores en camelCase evita contratos implícitos.",
        failure: "Exceder el límite de intentos de acceso responde 429 con Retry-After; un token revocado por tokenVersion o un secreto JWT inválido en arranque falla de forma cerrada.",
        edges: ["bff-backend", "backend-domain", "backend-demo"],
      },
      domain: {
        title: "Turnos, Caché y Contratos",
        role: "Servicios transaccionales para pacientes, odontólogos, especialidades y turnos con máquina de estados, validación de colisión horaria, caché Caffeine del dashboard y exportación CSV.",
        why: "Centralizar validaciones en la capa de servicios y cachear el snapshot del dashboard en memoria evita infraestructura extra mientras la operación vive en una sola instancia.",
        failure: "Hoy los horarios se ofrecen sobre una grilla común según turnos existentes (no agendas individuales por odontólogo) y la caché Caffeine se reinicia con el contenedor.",
        edges: ["backend-domain", "domain-db"],
      },
      db: {
        title: "MySQL + Flyway (V1–V5)",
        role: "Persistencia relacional en red Docker interna (sin puertos expuestos al host), migraciones versionadas V1–V5 con Flyway y columna tokenVersion para revocación de sesiones.",
        why: "Versionar el esquema con Flyway garantiza reproducibilidad en el VPS, mientras que H2 en memoria acelera las pruebas unitarias, de integración y E2E full-stack.",
        failure: "Si una migración falla, Spring Boot detiene el arranque para evitar operar sobre un esquema inconsistente; el respaldo diario .sql.gz cubre recuperación de datos.",
        edges: ["domain-db"],
      },
      demo: {
        title: "DemoMode y Backups",
        role: "DemoModePolicy protege las tres cuentas compartidas contra cambio de clave, borrado o revocación cruzada en logout; DemoResetScheduler restaura el dataset cada día y cron genera backups .sql.gz (0600).",
        why: "Permite ofrecer una demo viva multi-rol en un VPS sin que un visitante bloquee a los demás ni requiera crear esquemas temporales por sesión.",
        failure: "Mientras no corra el reinicio diario, los cambios de prueba hechos por un visitante en cuentas demo son visibles para otros evaluadores.",
        edges: ["backend-demo"],
      },
      ci: {
        title: "CI multicapa en GitHub Actions",
        role: "Ejecuta Spotless, mvnw verify con Error Prone/NullAway/Checkstyle/JaCoCo (472 tests backend), npm audit, ESLint/Prettier/svelte-check/tsc, Vitest, builds Docker, 118 E2E full-stack en 3 motores y Gitleaks.",
        why: "Combinar análisis estático estricto en Java con E2E levantando Spring Boot y SvelteKit reales detecta regresiones de contrato y seguridad antes de desplegar.",
        failure: "Cualquier fallo de formato, tipos, vulnerabilidades altas, secretos o pruebas full-stack bloquea la integración del PR.",
        edges: ["bff-backend"],
      },
      security: {
        title: "Endurecimiento incremental",
        role: "Documenta decisiones concretas de auditoría: eliminación de eval() en el flujo de login hacia JSON tipado, controles XSS/IDOR, Swagger apagado en prod y DataInitializer restringido a dev.",
        why: "Corregir primero las superficies reales de riesgo aporta más valor que agregar piezas complejas innecesarias para el tamaño del sistema.",
        failure: "Al ser una demo pública con registro abierto para probar el alta, no sustituye los controles legales ni de privacidad de una clínica real.",
        edges: ["browser-bff", "bff-backend"],
      },
    },
    flows: [
      {
        id: "bff-auth",
        label: "1. Sesión BFF sin localStorage",
        summary:
          "El navegador envía credenciales por HTTPS a SvelteKit 3 BFF; Spring Boot devuelve JSON tipado, el BFF emite cookie httpOnly (SameSite=Lax) y valida cada ruta en hooks.server.js contra /api/auth/me preservando cookies ante 503.",
        nodes: ["browser", "bff", "backend", "db"],
        edges: ["browser-bff", "bff-backend", "backend-domain", "domain-db"],
      },
      {
        id: "turnos",
        label: "2. Turnos, estados y dashboard",
        summary:
          "Spring Security verifica rol y pertenencia antes de crear o cambiar el estado de un turno con validación de colisión horaria sobre MySQL (Flyway V1–V5); el dashboard administrativo lee un snapshot cacheado en Caffeine.",
        nodes: ["bff", "backend", "domain", "db"],
        edges: ["bff-backend", "backend-domain", "domain-db"],
      },
      {
        id: "demo-vps",
        label: "3. Demo segura y CI en VPS",
        summary:
          "DemoModePolicy protege las cuentas compartidas y evita revocar sesiones ajenas al cerrar sesión; un scheduler restaura el dataset cada día junto a backups .sql.gz (0600) y CI con 472 pruebas backend y 118 E2E.",
        nodes: ["backend", "demo", "ci", "security"],
        edges: ["backend-demo"],
      },
    ],
  },
};
