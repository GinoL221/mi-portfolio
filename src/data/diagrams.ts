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
};
