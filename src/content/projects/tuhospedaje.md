---
title: "TuHospedaje - Búsqueda y reserva de alojamientos"
description: "Permite buscar alojamientos por ciudad y fechas, reservar y opinar después de la estadía. Demo pública en mi VPS, con panel de administración, hecha con Spring Boot y React."
link: "https://tuhospedaje.ginolencina.com.ar"
github: "https://github.com/GinoL221/TuHospedaje"
image: "tuhospedaje-inicio.webp"
gallery:
  - image: "tuhospedaje-resultados.webp"
    alt: "Resultados de búsqueda de TuHospedaje para Buenos Aires: seis de 38 alojamientos, con foto, puntuación y precio por noche en pesos argentinos."
    caption: "Resultados por ciudad, con precio por noche y opiniones."
  - image: "tuhospedaje-calendario.webp"
    alt: "Detalle de un departamento en TuHospedaje con el calendario de dos meses abierto para elegir la entrada y la salida."
    caption: "Calendario de dos meses para elegir la estadía."
  - image: "tuhospedaje-reservas.webp"
    alt: "Pantalla Mis reservas de TuHospedaje con siete reservas, sus fechas, noches, total y la opción de cancelar la que todavía no empezó."
    caption: "Historial del huésped, con la opción de cancelar una reserva futura."
  - image: "tuhospedaje-administracion.webp"
    alt: "Panel de administración de TuHospedaje con totales de alojamientos, categorías, características, usuarios y reservas."
    caption: "Panel de escritorio para administrar el catálogo y las reservas."
order: 0
tags:
  - java
  - springboot
  - react
  - mariadb
  - jwt
  - playwright
tagline: "Permite buscar, reservar y valorar alojamientos turísticos por ciudad y fechas, sin reservas superpuestas."
metrics:
  - label: "Alojamientos en la demo"
    value: "38"
  - label: "Roles"
    value: "2"
  - label: "Configuraciones de navegador en CI"
    value: "4"
  - label: "Para entrar a la demo"
    value: "1 clic"
---

## Qué es

TuHospedaje es una aplicación web para descubrir y reservar alojamientos turísticos. Quien viaja busca por ciudad, fechas y categoría, consulta la disponibilidad, guarda favoritos, reserva, cancela y opina cuando termina la estadía. Quien administra gestiona alojamientos, categorías, características, políticas, usuarios y reservas desde un panel de escritorio.

## Cómo empezó y cómo siguió

Es mi proyecto final integrador de Digital House. Después de completar el alcance académico seguí trabajando en lo que ocurre cuando algo sale mal: respuestas que se pierden, sesiones abiertas en varias pestañas y reservas simultáneas.

## Arquitectura

El sistema separa la interfaz en React 19 + Vite del backend en Spring Boot 4 (Java 17) sobre MariaDB 10.11 con migraciones versionadas en Flyway, detrás de Caddy con TLS automático en un VPS propio. Las rutas críticas de reserva y sesión resuelven consistencia en base de datos, mientras las tareas lentas como el envío de correo quedan fuera del camino de respuesta.

<figure class="architecture-diagram">
  <div class="diagram-scroll">
    <img
      src="/diagrams/tuhospedaje-arquitectura.svg"
      alt="Diagrama de arquitectura de TuHospedaje: React 19 se comunica por HTTPS a través de Caddy con Spring Boot 4, que aplica rate limiting, autenticación JWT con cookies httpOnly, CSRF y DemoModeFilter antes de operar sobre MariaDB con bloqueo FOR UPDATE en el alojamiento y tabla email_outbox en la misma transacción; un worker asíncrono toma correos pendientes con FOR UPDATE SKIP LOCKED hacia SMTP opcional."
      width="920"
      height="474"
      loading="lazy"
    />
  </div>
  <figcaption>Flujo síncrono de reserva y seguridad frente al despacho asíncrono por outbox.</figcaption>
</figure>

## Decisiones técnicas y tradeoffs

| Decisión | Por qué se eligió | Tradeoff aceptado |
| --- | --- | --- |
| **Locking pesimista sobre el alojamiento padre (`SELECT … FOR UPDATE`)** | Bloquear el alojamiento al reservar serializa intentos simultáneos incluso cuando aún no hay reservas previas; las búsquedas del catálogo siguen *lock-free* (`NOT EXISTS`, solo lectura). | Serializa escrituras concurrentes sobre un mismo alojamiento para garantizar cero reservas superpuestas sin frenar lecturas. |
| **Recuperación ante respuestas inciertas** | Si se corta la red al reservar o iniciar sesión, la interfaz consulta el historial antes de habilitar otro intento y avisa si no puede comprobarlo. | Más estados explícitos en el cliente en lugar de un mensaje genérico que empuje a duplicar envíos. |
| **Outbox transaccional en MariaDB (`FOR UPDATE SKIP LOCKED`)** | Guarda reserva y correo en la misma transacción; un despachador interno procesa lotes con *lease* de 5 min, `REQUIRES_NEW` y *backoff* (`1m / 5m / 15m / 1h`), sin operar un broker aparte. | Semántica *at-least-once* si el proceso cae entre el envío SMTP y el registro del resultado. |
| **Refresh tokens por familia (HMAC) + frontera `401`/`403`** | Cookies `httpOnly` con CSRF para SPA, ventana idempotente (`retryGrace`) para pestañas simultáneas, detección de reuso antes del rate limit y `401` uniforme para renovar automáticamente (reservando `403` a permisos o CSRF). | Cada refresh consulta y bloquea estado en base de datos, perdiendo *statelessness* puro a cambio de revocación inmediata por familia. |
| **Demo cerrada por defecto (`DemoModeFilter`)** | Lista blanca de escrituras en servidor: el panel admin queda de solo lectura y cualquier endpoint nuevo nace bloqueado hasta habilitarlo. | Evita mantener un fork paralelo; los cambios de cuentas compartidas son visibles hasta el reinicio nocturno. |

## Qué cambiaría si creciera 10x

- **Rate limiting distribuido:** migrar los contadores en memoria (`ConcurrentHashMap`) a Redis para compartir cuotas por IP, correo y familia de sesión entre múltiples réplicas del backend.
- **Almacenamiento de imágenes y CDN:** mover `/uploads` del volumen local a almacenamiento de objetos (S3/R2) detrás de CDN para que el backend quede completamente *stateless* al escalar horizontalmente.
- **Observabilidad y desacople del outbox:** sumar métricas y trazas estructuradas sobre latencia de bloqueos y reintentos del outbox, y extraer el despachador a un worker o cola dedicada solo si el volumen de correos compite con las reservas en MariaDB.

## Resultados

La ejecución de CI del 29 de diciembre de 2026 sobre `main` (`51dcf73`) terminó sin fallas:

- **Backend:** 952 pruebas, una de ellas omitida.
- **Frontend:** 1179 pruebas con Vitest (más 17 pruebas de los scripts de ejecución E2E).
- **Recorridos en navegador:** 313 ejecuciones aprobadas y 2 omitidas con Playwright, repartidas entre Chromium, Firefox y las versiones móviles de Chromium y WebKit.

Son mediciones propias y cuentan pruebas, no cobertura.

## Cómo probarlo

La demo pública está desplegada en mi VPS en [tuhospedaje.ginolencina.com.ar](https://tuhospedaje.ginolencina.com.ar). Desde «Iniciar sesión» se entra con un clic a cualquiera de las dos cuentas:

| Cuenta | Alcance en la demo |
| --- | --- |
| Huésped | Buscar, guardar favoritos, reservar, cancelar y opinar sobre una estadía terminada |
| Admin | Recorrer todo el panel, en modo de solo lectura |

Las dos cuentas son compartidas: lo que carga una persona lo ven las demás hasta el reinicio diario de los datos. No ingreses datos personales reales.

También se puede levantar en una computadora propia con Docker Compose. Los pasos están en el [README del repositorio](https://github.com/GinoL221/TuHospedaje#demo-local-inicio-rápido), y el [recorrido en imágenes](https://github.com/GinoL221/TuHospedaje/blob/main/docs/portfolio/README.md) muestra las pantallas principales sin instalar nada.

## Limitaciones

- La demo pública tiene el registro cerrado, no permite subida de imágenes, limita cada estadía a 14 noches, aplica un tope de 20 cambios por minuto por IP y se reinicia automáticamente cada noche a las 05:00 ART (alrededor de un minuto fuera de servicio).
- No procesa pagos. Las tarifas y las reservas de la demo son ficticias.
- El panel de administración está pensado solo para escritorio.
- El envío de correos necesita un servidor SMTP configurado; la demo no envía correos.
