---
title: "Dental Clinic - Sistema de Gestión Full Stack"
description: "Permite gestionar turnos y pacientes desde tres perfiles: administración, odontología y paciente. Demo pública en mi VPS, desarrollada con Spring Boot y SvelteKit."
link: "https://dental-clinic.ginolencina.com.ar"
github: "https://github.com/GinoL221/Dental-Clinic"
image: "home-dental-clinic.webp"
order: 1
tags:
  - java
  - springboot
  - sveltekit
  - mysql
  - jwt
tagline: "Gestión de turnos y pacientes para una clínica dental, con tres perfiles, en una demo pública en mi VPS."
metrics:
  - label: "Roles RBAC"
    value: "3"
  - label: "Capas de pruebas automatizadas"
    value: "4"
  - label: "Tokens en localStorage"
    value: "0"
  - label: "Demo en mi VPS + Caddy"
    value: "HTTPS"
---

## Qué es y cómo probarlo

Dental Clinic es una aplicación web full-stack para administrar la operación diaria de una clínica odontológica: alta y edición de pacientes, gestión de odontólogos y especialidades, reserva de turnos con máquina de estados, filtros con paginación y un dashboard analítico con exportación CSV de los próximos turnos.

La demo pública está desplegada en mi VPS en [dental-clinic.ginolencina.com.ar](https://dental-clinic.ginolencina.com.ar) con tres cuentas demo listas para explorar cada perfil:

| Rol | Email | Contraseña | Alcance en la aplicación |
| --- | --- | --- | --- |
| `ADMIN` | `admin@dentalclinic.com` | `admin123` | Operación completa y dashboard analítico |
| `DENTIST` | `maria.gonzalez@dentalclinic.com` | `maria123` | Agenda propia, turnos y perfil propio |
| `PATIENT` | `juan.perez@email.com` | `juan123` | Reserva y consulta de sus propios turnos |

En modo demo (`APP_DEMO_ENABLED=true`), `DemoModePolicy` protege estas tres cuentas compartidas contra borrado, cambio de clave y revocación cruzada al cerrar sesión, mientras que `DemoResetScheduler` (`APP_DEMO_RESET_ENABLED=true`) restaura los datos iniciales cada día.

## Arquitectura

El navegador nunca habla directamente con Spring Boot ni almacena tokens: **SvelteKit 3** (`adapter-node`) actúa como BFF server-side detrás de Caddy, mantiene el JWT en cookies `httpOnly` y concentra la validación de sesión en `hooks.server.js` contra la API interna en Docker.

<figure class="architecture-diagram">
  <div class="diagram-scroll">
    <img src="/diagrams/dental-clinic-arquitectura.svg" alt="Diagrama de arquitectura de Dental Clinic: Svelte 5 en el navegador hacia Caddy y SvelteKit 3 BFF con cookie httpOnly, API interna Spring Boot 4.1 con rate limiting, tokenVersion y RBAC/IDOR, servicios con Caffeine, MySQL con Flyway V1 a V5, DemoModePolicy y CI multicapa." width="920" height="474" loading="lazy" />
  </div>
  <figcaption>Flujo BFF server-side, cadena de seguridad por rol/pertenencia y operación en VPS sin exponer puertos internos.</figcaption>
</figure>

## Decisiones técnicas y tradeoffs

| Decisión | Por qué se eligió | Tradeoff aceptado |
| --- | --- | --- |
| **SvelteKit 3 como BFF con cookie `httpOnly`** | Mantiene el JWT fuera de `localStorage`, oculta Spring Boot en red Docker interna (`apiFetch` en `+page.server.js`) y valida la sesión en `hooks.server.js` (`/api/auth/me`) con degradación `503` preservando cookies ante caídas del backend. | Suma un salto server-side en Node (`adapter-node`) en cada petición protegida y requiere reenviar la IP real autenticada (`X-BFF-Auth` + `X-Client-IP`) para el rate limiting. |
| **Revocación JWT por `tokenVersion` en MySQL** | Permite invalidar sesiones previas al cambiar clave o cerrar sesión sin operar Redis en el VPS. | Exige validar el usuario contra `/api/auth/me` en el BFF en lugar de confiar solo en la firma stateless del token. |
| **Caché del dashboard y rate limiting con Caffeine** | Resuelve la lectura agregada del dashboard y el freno por IP (`429` + `Retry-After`) en memoria sin sumar servicios extra a Docker Compose. | El estado vive por instancia; para escalar horizontalmente habría que mover ambos a un almacén compartido. |
| **De `eval()` en login a contrato JSON tipado (`ErrorResponse`)** | Una auditoría inicial detectó y eliminó `eval()` sobre HTML devuelto por el servidor en el login; migrar a respuestas JSON unificadas en `camelCase` cerró esa superficie junto a controles XSS e IDOR por principal autenticado. | Requirió refactorizar formularios, manejo de errores y pruebas E2E para desacoplar completamente vista y API. |
| **`DemoModePolicy` sobre cuentas compartidas** | Permite probar los 3 perfiles al instante protegiendo las cuentas demo contra borrado o cierres de sesión cruzados, con reset diario y backups `.sql.gz` (`0600`). | Los visitantes de la demo comparten el mismo estado hasta el reinicio diario, a diferencia del aislamiento por slot implementado en Mundo-3D. |

## Qué cambiaría si creciera 10x

- **Agendas individuales y concurrencia fuerte:** reemplazar la grilla horaria común actual por calendarios configurables por odontólogo (franjas, licencias y feriados) con bloqueo pesimista o restricción única compuesta en MySQL para evitar reservas simultáneas bajo carga real.
- **Estado distribuido para múltiples réplicas:** mover `AuthRateLimitFilter` y la caché del dashboard de Caffeine en memoria a Redis, dejando las instancias de Spring Boot y SvelteKit BFF sin estado local.
- **Operación clínica real y trazabilidad:** cerrar el registro abierto sin verificación, incorporar consentimiento explícito, cifrado y auditoría de acceso a datos clínicos, y ampliar la exportación CSV a rangos históricos paginados de forma asíncrona.

## Testing, CI y operación en mi VPS

- **Suite multicapa automatizada (`76785b4`):** CI en GitHub Actions ejecuta `Spotless`, `mvnw verify` con `Error Prone`, `NullAway`, `Checkstyle`, `JaCoCo` y 472 pruebas backend (`JUnit 5` + `MockMvc`), `npm audit`, `ESLint`, `Prettier`, `svelte-check`, `tsc`, `Vitest`, builds Docker, 118 pruebas E2E full-stack con `Playwright` (Chromium, Firefox y Mobile WebKit levantando Spring Boot, SvelteKit y H2 descartable reales) y `Gitleaks`.
- **Despliegue propio en VPS:** corre en contenedores con Docker Compose sin puertos internos expuestos al host detrás de `Caddy` con TLS automático, `HSTS` y `CSP` estricta, acompañado de backups diarios de MySQL (`.sql.gz`, permisos `0600`) con copia externa.

## Alcance de la demo

Es una demo pública para explorar los tres perfiles, no un sistema de una clínica real. No ingreses datos personales ni clínicos reales. El formulario de registro público solicita campos de ejemplo (como DNI y dirección) solo para probar el alta de pacientes: usa siempre valores ficticios. La disponibilidad se calcula sobre una grilla común según los turnos cargados (sin calendarios individuales por profesional) y la exportación CSV descarga los próximos turnos. Las cantidades de pruebas provienen del CI del commit verificado; no son una medición de cobertura.
