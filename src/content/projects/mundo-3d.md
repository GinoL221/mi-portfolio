---
title: "Mundo-3D - Tienda de impresión 3D con demo interactiva"
description: "Permite comprar piezas impresas en 3D y gestionar pedidos sin pagos reales: demo interactiva donde se explora como comprador, taller o administrador en una sesión aislada que se restaura al salir. Nació como proyecto final en equipo y después lo rehice y publiqué por mi cuenta."
link: "https://mundo-3d.pages.dev"
github: "https://github.com/GinoL221/Mundo-3D"
image: "mundo-3d.webp"
order: 3
tags:
  - astro
  - typescript
  - node
  - express
  - jwt
tagline: "Permite probar una tienda de piezas impresas en 3D sin registrarse: sesiones demo aisladas, tres roles y ningún pago real."
metrics:
  - label: "Roles demo"
    value: "3"
  - label: "Sesiones demo"
    value: "Aisladas"
  - label: "Pagos reales"
    value: "0"
  - label: "Deploy"
    value: "Pages + VPS"
---

## Qué es

Mundo-3D es una tienda de piezas impresas en 3D con catálogo, búsqueda y filtros, carrito sincronizado, checkout y pago QR simulado (incluso entre dos dispositivos), gestión de pedidos y solicitudes de encargos personalizados. Se puede probar en [mundo-3d.pages.dev](https://mundo-3d.pages.dev) sin crear una cuenta.

## Cómo empezó y qué hice yo

Nació como proyecto final en equipo de un curso de Digital House: corría solo en local con vistas EJS y un carrito estático. Después lo tomé por mi cuenta para rehacer su arquitectura y publicarlo: rediseñé la identidad visual, migré el backend a TypeScript con arquitectura hexagonal y pruebas automatizadas, reemplacé el frontend por Astro, construí el carrito funcional, los tres roles y la demo interactiva aislada, y llevé la API detrás de Caddy en un VPS propio.

## Arquitectura

Es un monorepo `pnpm` con frontend en Astro + Nanostores (organizado en cinco dominios y desplegado en Cloudflare Pages) y backend en Express + TypeScript compilado en un VPS detrás de Caddy. El backend sigue una arquitectura hexagonal pragmática (`routes → controllers → use cases → domain/ports → Sequelize adapters`) sobre MySQL 8 con migraciones en Umzug y un plano de control que asigna esquemas aislados por visitante para la demo.

<figure class="architecture-diagram">
  <div class="diagram-scroll">
    <img
      src="/diagrams/mundo-3d-arquitectura.svg"
      alt="Diagrama de arquitectura de Mundo-3D: Astro con Nanostores en Cloudflare Pages se comunica por HTTPS a través de Caddy con el backend Express y TypeScript de arquitectura hexagonal, que aplica rate limiting, JWT en cookie httpOnly con CSRF firmado y RBAC antes de operar con Sequelize y Umzug sobre MySQL 8 con esquemas aislados por slot, plano de control de leases y adaptador de imágenes Cloudflare R2 o disco local."
      width="920"
      height="474"
      loading="lazy"
    />
  </div>
  <figcaption>Frontend estático en Pages, backend hexagonal en VPS y esquemas MySQL aislados por visitante.</figcaption>
</figure>

## Decisiones técnicas y tradeoffs

| Decisión | Por qué se eligió | Tradeoff aceptado |
| --- | --- | --- |
| **Espacios demo con esquema MySQL por slot** | Cada visitante alterna entre comprador, taller y administrador (incluso borrando piezas o cancelando pedidos) sobre su propio esquema con reinicio automático al salir, sin tocar datos de otros. | La concurrencia simultánea en la demo queda acotada a la cantidad de slots configurados y exige gestionar leases y limpieza. |
| **Arquitectura hexagonal verificada en CI (`architecture:check`)** | Separa reglas de dominio (stock, pedidos, roles) de Express, Sequelize y almacenamiento (R2 en producción, disco local en dev/test), evitando deriva con un chequeo automático. | Más indirección y adaptadores que un CRUD directo, justificado por la migración progresiva desde el monolito EJS y los tests sin MySQL. |
| **Checkout idempotente y pago QR simulado en dos dispositivos** | Valida que el carrito coincida con lo visto, descuenta stock en transacción (*Unit of Work*), evita duplicados por clave de idempotencia y vincula el QR simulado al mismo *lease* e intento bloqueado. | Si se corta la red y el comprador modifica el carrito antes de reintentar, la nueva confirmación genera un pedido distinto. |
| **Sesión en cookie `httpOnly` (`m3d_auth`) + CSRF HMAC (`m3d_csrf`)** | Elimina tokens en `localStorage` y `Authorization: Bearer`, protege cada escritura autenticada con doble envío firmado y aplica rate limiting por IP y por cuenta. | `SameSite=Lax` requiere que frontend y API compartan dominio registrable en producción (p. ej. dominio raíz y subdominio `api.`). |
| **Migraciones estrictas con Umzug + VPS propio** | El servidor frena el arranque si detecta migraciones pendientes (sin `sequelize.sync({ alter: true })`) y correr la API en VPS detrás de Caddy eliminó los arranques en frío del plan gratuito anterior. | Exige operar despliegues y migraciones explícitas (`env-preflight.js`, TLS a MySQL y runbooks) en lugar de un PaaS sin mantenimiento. |

## Qué cambiaría si creciera 10x

- **Pasarela de pagos real y webhooks idempotentes:** reemplazar el gateway manual/QR simulado por un procesador real con verificación de firma, conciliación asíncrona y expiración de reservas de stock.
- **Rate limiting y caché compartidos en Redis:** sacar los contadores de frecuencia de la memoria del proceso para permitir múltiples réplicas detrás del proxy sin perder límites por IP y cuenta.
- **Separación física del entorno demo y producción:** correr los slots de demostración en una instancia MySQL dedicada con límites de recursos estrictos para aislar completamente el ruido de pruebas del tráfico productivo.

## Resultados

- La demo pública está operativa en [mundo-3d.pages.dev](https://mundo-3d.pages.dev) con tres roles (`comprador`, `taller` y `administrador`), sesiones aisladas y checkout/QR simulado sin instalación.
- El CI corre en modo *fail-closed* con cinco jobs obligatorios (`quality`, `integration`, `sandbox-mysql`, `e2e` con Playwright sobre MySQL/Mailpit descartables y `verification-gate`), además de verificar `architecture:check`, contrato OpenAPI (`backend/openapi.json`) y `pnpm audit`; no reporto porcentaje de cobertura actual.
- Migrar la API al VPS propio detrás de Caddy eliminó los arranques en frío del plan gratuito anterior.

## Alcance de la demo

Es una demo: los pedidos y los pagos (incluido el QR entre dos dispositivos) son simulados y no se procesan compras reales. El proyecto original fue grupal; el rediseño, la migración, el carrito, los roles, la demo aislada y la publicación descritos arriba los hice yo.
