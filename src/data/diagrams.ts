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
};
