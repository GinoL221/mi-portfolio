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

Dental Clinic es una aplicación web full-stack para administrar la operación diaria de una clínica odontológica: alta y edición de pacientes, gestión de odontólogos y especialidades, reserva de turnos con máquina de estados, filtros con paginación y un dashboard analítico con exportación CSV.

La demo pública está desplegada en mi VPS en [dental-clinic.ginolencina.com.ar](https://dental-clinic.ginolencina.com.ar) con tres cuentas demo listas para explorar cada perfil:

| Rol | Email | Contraseña | Alcance en la aplicación |
| --- | --- | --- | --- |
| `ADMIN` | `admin@dentalclinic.com` | `admin123` | Operación completa y dashboard analítico |
| `DENTIST` | `maria.gonzalez@dentalclinic.com` | `maria123` | Agenda propia, turnos y perfil propio |
| `PATIENT` | `juan.perez@email.com` | `juan123` | Reserva y consulta de sus propios turnos |

En modo demo (`APP_DEMO_ENABLED=true`), `DemoModePolicy` protege estas tres cuentas compartidas contra borrado o cambio de clave, mientras que una tarea programada diaria (`APP_DEMO_RESET_ENABLED=true`) restaura los datos iniciales para que la demostración se mantenga limpia.

## Arquitectura y decisiones técnicas

- **Backend en Java 21 y Spring Boot 4.1:** arquitectura en capas (`controllers → services → repositories`), Spring Security 7 con `@PreAuthorize` por rol, Hibernate 7 sobre **MySQL + Flyway** (`V1`–`V5` en el VPS, H2 en memoria en desarrollo y tests), caché del dashboard y rate limiting con Caffeine, Swagger deshabilitado en `prod` y contrato de errores unificado (`ErrorResponse` + `fieldErrors`) en `camelCase` puro.
- **Frontend BFF en SvelteKit 2 + Svelte 5:** aplicación desacoplada con Vite 8 y `adapter-node` que resuelve las llamadas al backend desde el servidor (`apiFetch` en `+page.server.js` y `hooks.server.js`), sin exponer la API directamente al navegador ni depender de CDNs externos para Bootstrap o íconos.

## Seguridad y endurecimiento

- **Sesión JWT sin `localStorage`:** tras `POST /api/auth/login`, el servidor BFF de SvelteKit guarda el token en una cookie `httpOnly` (`SameSite=Lax`, `Secure` bajo HTTPS) y valida la sesión en `hooks.server.js` contra `/api/auth/me`. Incluye revocación por `tokenVersion`, validación fail-fast de `JWT_SECRET` (mínimo 32 bytes en Base64), generación de claves temporales de 14 caracteres con `mustChangePassword` y rate limiting por IP (`429` + `Retry-After`) en autenticación.
- **De contrato implícito a contrato tipado:** en una auditoría inicial se detectó y eliminó un `eval()` sobre HTML devuelto por el servidor en el flujo de login, reemplazándolo por respuestas JSON estructuradas. También se mitigó XSS en el renderizado de listados (`createElement`/`textContent`) y se reforzaron controles de pertenencia y rol contra IDOR en los endpoints de pacientes, odontólogos y citas.

## Testing, CI y operación en mi VPS

- **Suite multicapa automatizada:** más de 320 tests backend (`JUnit 5` + `MockMvc`), 200 tests unitarios de frontend (`Vitest`), 17 pruebas del runner de procesos y 49 E2E full-stack con `Playwright` en Chromium levantando Spring Boot, SvelteKit y base descartable reales. GitHub Actions ejecuta `Spotless`, `-Xlint:deprecation -Werror`, `Prettier`, `svelte-check`, `tsc`, builds Docker y la suite full-stack.
- **Despliegue propio en VPS:** corre en contenedores con Docker Compose sin puertos internos expuestos al host detrás de `Caddy` con TLS automático, `HSTS` y `CSP` estricta, acompañado de backups diarios de MySQL por cron cifrados con `age` y copia externa verificada por SHA-256.

## Alcance de la demo

Es una demo pública para explorar los tres perfiles, no un sistema de una clínica real. No ingreses datos personales ni clínicos reales. Las cantidades de pruebas de la sección anterior son el recuento del repositorio al escribir este caso; no son una medición de cobertura.
