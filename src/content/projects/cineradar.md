---
title: "CineRadar - Descubrimiento y colección personal de películas"
description: "Ayuda a elegir qué película ver, evaluar si vale la pena, saber dónde verla y organizar una colección personal con datos reales de TMDB. Aplicación web en React 19, React Router y Vite, sin cuentas ni backend propio."
link: "https://peliradar.netlify.app/"
github: "https://github.com/GinoL221/Buscador_Peliculas"
image: "cineradar-inicio.webp"
gallery:
  - image: "cineradar-quickview.webp"
    alt: "Vista rápida de Dune: Parte dos en diálogo nativo sobre el catálogo de CineRadar, con controles de colección, puntuación personal, notas, listas y tráilers bilingües."
    caption: "Comparar una película sin perder el scroll ni los filtros del catálogo."
  - image: "cineradar-detalle.webp"
    alt: "Ficha completa de Dune: Parte dos en CineRadar con diseño de tres zonas, reparto, recomendaciones y panel Dónde verla para Argentina."
    caption: "Ficha completa con reparto, recomendaciones y disponibilidad por país."
  - image: "cineradar-coleccion.webp"
    alt: "Vista Mi colección de CineRadar con pestañas Quiero ver, Vistas y Favoritas, puntuación personal de 1 a 10, listas personalizadas y respaldo JSON."
    caption: "Colección local con reglas claras, listas personalizadas y respaldo en JSON."
order: 4
tags:
  - react
  - javascript
  - vite
  - playwright
tagline: "Permite descubrir, evaluar y organizar películas con TMDB: filtros, vista rápida, disponibilidad por país y colección local."
metrics:
  - label: "Preguntas de producto cubiertas"
    value: "4"
  - label: "Pruebas Playwright (TMDB simulado)"
    value: "33"
  - label: "Cuentas o backend requeridos"
    value: "0"
  - label: "Deploy"
    value: "Netlify"
---

## Qué es

CineRadar es una aplicación web para descubrir, evaluar y organizar películas con datos reales de la API de TMDB, sin necesidad de cuentas ni backend propio. Está diseñada alrededor de cuatro preguntas concretas: **qué ver**, **si vale la pena**, **dónde verla** y **qué películas se vieron o quedan pendientes**. Se puede probar en [la demo pública](https://peliradar.netlify.app/).

## Evolución y capacidades

Evolucionó desde un buscador básico de películas hacia una SPA modular por dominio (`src/app/`, `src/services/tmdb.js`, `src/shared/`, `src/features/{catalog,movie-detail,collection}/`) construida con React 19, React Router v8, Vite 6 y CSS plano dividido por feature, con `ErrorBoundary` raíz y cabeceras de seguridad en Netlify.

- **Descubrimiento y búsqueda:** filas de tendencias, mejor calificadas, próximas a estrenar y populares; búsqueda por título con espera de `300 ms`, envío inmediato con `Enter` o `Buscar` y filtros combinables sincronizados en query params (`q`, `genre`, `year`, `rating`, `sort`, `discover=1`). Al limpiar filtros se conserva el título buscado.
- **Vista rápida unificada (`<dialog>` nativo) y ficha completa (`/pelicula/:id`):** permite comparar películas sobre el catálogo sin perder scroll ni filtros, abrir tráilers bilingües y consultar la ficha de tres zonas con reparto, recomendaciones y **Dónde verla** (vía TMDB `watch/providers`, con Argentina por defecto y atribución a JustWatch).
- **Mi colección personal (`/coleccion`):** store normalizado v1 en `localStorage` (`cineRadarCollection`) con migración automática de favoritos previos (`cineRadarFavorites`), puntuación personal (1–10), notas con auto-guardado tras `400 ms` (hasta 500 caracteres), listas personalizadas y respaldo JSON (*Fusionar* o *Reemplazar*).

## Arquitectura

La aplicación funciona 100 % en el navegador contra TMDB API v3 como única fuente externa, manteniendo los filtros en la URL y la colección normalizada en `localStorage`, con fallback SPA (`public/_redirects`) en Netlify.

<figure class="architecture-diagram">
  <div class="diagram-scroll">
    <img
      src="/diagrams/cineradar-arquitectura.svg"
      alt="Diagrama de arquitectura frontend de CineRadar: React 19 con React Router v8 sincroniza filtros en query params y protege la app con ErrorBoundary; el módulo de catálogo coordina debounce de 300 ms, contador de generación y AbortController contra TMDB API v3 para resultados, vista rápida en dialog nativo y ficha completa; useCollection persiste de forma síncrona un store normalizado v1 en localStorage con migración y respaldo JSON."
      width="920"
      height="474"
      loading="lazy"
    />
  </div>
  <figcaption>Estado en URL, control de concurrencia contra TMDB v3 y persistencia local síncrona sin backend.</figcaption>
</figure>

## Decisiones técnicas y tradeoffs

| Decisión | Por qué se eligió | Tradeoff aceptado |
| --- | --- | --- |
| **Contador de generación + `AbortController`** | El contador invalida resultados o errores tardíos en la búsqueda (`300 ms` de debounce), mientras `AbortController` cancela peticiones de metadatos en vista rápida y ficha completa. | Más estado explícito de ciclo de vida en cliente para eliminar respuestas fuera de orden sin depender de librerías externas de caché. |
| **Persistencia síncrona en `useCollection` + invariantes** | Escribir en `localStorage` dentro de cada mutación evita pérdidas frente a efectos pasivos en React 19; *Quiero ver* queda solo para películas no vistas (puntuar marca como *Vista* y la retira). | Las escrituras son síncronas y acotadas al tamaño de `localStorage` (~5 MB), priorizando integridad inmediata y migración limpia desde `cineRadarFavorites`. |
| **Tráilers con `include_video_language` explícito (`es-MX,es-AR`)** | En TMDB v3 pedir `es` a secas devuelve solo `es-ES`; pasar variantes latinoamericanas prioriza doblaje sobre subtítulos y evita enlaces duplicados frente al tráiler original. | Mayor lógica de selección y filtrado de videos por idioma para mejorar la relevancia local. |
| **Una sola fuente externa (TMDB v3) sin backend propio** | Se descartaron OMDb, Trakt, Watchmode, YouTube Data API y Wikidata para evitar duplicar datos ya cubiertos por TMDB, multiplicar claves o exigir cuentas/OAuth. | La clave pública de TMDB corre desde el cliente y no hay caché compartido ni sincronización en la nube (cubierto parcialmente con respaldo JSON). |
| **Resiliencia en SPA (`ErrorBoundary` + `_redirects` + headers)** | Cubre recargas directas en `/pelicula/:id` y `/coleccion`, errores de renderizado en raíz y cabeceras HTTP de seguridad en Netlify con costo operativo cero. | Sin SSR ni *meta tags* dinámicos por película para crawlers sin ejecución de JavaScript. |

## Qué cambiaría si creciera 10x

- **Proxy ligero en el borde (Edge Function / BFF):** mover la clave de TMDB al servidor para proteger cuotas, aplicar rate limiting propio y cachear respuestas calientes (tendencias y fichas populares) con `stale-while-revalidate`.
- **Sincronización opcional entre dispositivos:** incorporar cuentas opt-in manteniendo el modo local-first y el respaldo JSON para quien prefiera usar la app sin registrarse.
- **Caché de consultas en cliente con invalidación por TTL:** evitar re-consultar metadatos de la misma película al alternar entre vista rápida y ficha completa dentro de la misma sesión.

## Resultados

- La demo pública está desplegada y operativa en [peliradar.netlify.app](https://peliradar.netlify.app/).
- La suite `tests/search.spec.js` reúne 33 pruebas Playwright con respuestas de TMDB simuladas que cubren búsqueda con debounce, condiciones de carrera, filtros, vista rápida, tráilers bilingües, sincronización de URL y deep links, proveedores por país, migración de favoritos, invariantes de colección, notas personales y respaldo JSON.
- La cantidad de pruebas corresponde al recuento del repositorio al escribir este caso; no es una medición de cobertura.

## Limitaciones

- No tiene cuentas ni sincronización en la nube: la colección y las notas viven en `localStorage`, con respaldo manual en JSON.
- La disponibilidad en streaming, alquiler y compra depende exclusivamente de lo que reporta TMDB `watch/providers` (JustWatch) para el país seleccionado.
- No incluye reseñas de comunidad ni puntuaciones editoriales propias.
