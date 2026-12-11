---
title: "Mundo-3D - Tienda de impresión 3D con demo interactiva"
description: "Tienda de piezas impresas en 3D con demo interactiva: entrás como comprador o como taller en una sesión aislada, probás el flujo completo sin pagos reales y los cambios se reinician al salir."
link: "https://mundo-3d.pages.dev"
github: "https://github.com/GinoL221/Mundo-3D"
image: "mundo-3d.webp"
order: 2
tags:
  - astro
  - typescript
  - node
  - express
  - jwt
tagline: "Tienda de piezas impresas en 3D que se puede probar sin registrarse: sesiones demo aisladas, roles de comprador, taller y administrador, y ningún pago real."
---

## Qué es

Mundo-3D es una tienda de piezas impresas en 3D con catálogo, búsqueda y filtros, carrito, pedidos simulados y solicitudes de encargos personalizados. Se puede probar en [mundo-3d.pages.dev](https://mundo-3d.pages.dev) sin crear una cuenta.

## Cómo empezó y qué hice yo

Nació como proyecto final en equipo de un curso de Digital House: corría solo en local y el carrito era una vista estática. Después lo tomé por mi cuenta y lo convertí en un producto publicado:

- Rediseñé la identidad visual: logo y colores.
- Migré el backend a TypeScript, con arquitectura hexagonal y autenticación con JWT.
- Reemplacé las vistas EJS por un frontend en Astro.
- Hice funcional el carrito y agregué roles y la demo interactiva.
- Lo publiqué: el frontend en Cloudflare Pages y la API en mi propio VPS.

## La decisión técnica: una demo que no toca datos reales

Cada visitante recibe una sesión aislada sobre una base de prueba propia. Puede comprar como cliente, gestionar pedidos y stock como taller, o entrar como administrador con acceso completo dentro de esa sesión: confirmar o cancelar pedidos y eliminar piezas, categorías o usuarios. Al salir, la base se restaura; el catálogo real no se modifica.

## Resultados

- La demo pública funciona y se puede probar sin instalar nada.
- El CI corre pruebas de integración contra una base real y pruebas E2E con Playwright.
- Pasar la API a un VPS propio eliminó los arranques en frío del plan gratuito anterior.

**Stack:** Astro · TypeScript · Node.js · Express · Sequelize · TiDB (compatible con MySQL) · JWT · Playwright · Cloudflare Pages · Caddy
