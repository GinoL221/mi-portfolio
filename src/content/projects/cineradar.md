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

## Evolución y arquitectura

Evolucionó desde un buscador básico de películas hacia un producto organizado por dominio (`src/app/`, `src/services/tmdb.js`, `src/shared/`, `src/features/{catalog,movie-detail,collection}/`) con React 19, React Router v8, Vite 6 y CSS plano dividido por feature:

- **Descubrimiento y búsqueda:** filas de tendencias, mejor calificadas, próximas a estrenar y populares; búsqueda por título con espera de `300 ms`, envío inmediato con `Enter` o `Buscar` y filtros combinables (género, año o década, calificación mínima y orden) sincronizados en query params (`q`, `genre`, `year`, `rating`, `sort`, `discover=1`). Al limpiar filtros se conserva el título buscado.
- **Vista rápida unificada (`<dialog>` nativo):** permite inspeccionar y comparar películas sobre el catálogo sin perder el scroll, gestionar estado, puntuación y notas personales, abrir ambos tráilers, consultar IMDb o pasar a la ficha completa.
- **Ficha completa (`/pelicula/:id`):** diseño de tres zonas con sinopsis, votos, fecha de estreno, duración, dirección, guion, reparto con fotos, recomendaciones navegables y disponibilidad por país (**Dónde verla** vía TMDB `watch/providers`, con Argentina por defecto, selector recordado en `localStorage` y atribución a JustWatch). Incluye rutas SPA (`/`, `/coleccion`, `/pelicula/:id`) con fallback en `public/_redirects` para Netlify.
- **Mi colección personal:** store normalizado en `localStorage` (`cineRadarCollection`) con migración automática de favoritos previos (`cineRadarFavorites`). Incluye *Quiero ver*, *Vistas*, *Favoritas*, puntuación personal (1–10), notas personales con auto-guardado tras `400 ms` (hasta 500 caracteres), listas personalizadas (como *Para rever*) y respaldo JSON (exportar e importar en modo *Fusionar* por defecto o *Reemplazar*).

## Decisiones técnicas clave

- **Búsqueda y concurrencia sin respuestas obsoletas:** un contador de generación invalida resultados o errores tardíos en la búsqueda, mientras que `AbortController` cancela peticiones de metadatos en la vista rápida y en la ficha completa.
- **Tráilers en idioma original y español latino:** las peticiones pasan `include_video_language` explícito con `es-MX,es-AR` (porque `es` en TMDB v3 solo devuelve `es-ES`), priorizan versiones dobladas sobre subtituladas y evitan enlaces duplicados.
- **Persistencia local e invariantes claras:** `useCollection` persiste en `localStorage` de forma síncrona en cada mutación para evitar pérdidas frente a efectos pasivos en React 19. Además, *Quiero ver* queda reservado para películas nunca vistas: puntuar una película la marca como *Vista* y la retira de *Quiero ver*.
- **Alcance acotado a una sola fuente:** se evaluaron y descartaron integraciones externas con OMDb, Trakt, Watchmode, YouTube Data API y Wikidata para evitar duplicar capacidades ya cubiertas por TMDB, sumar claves de API en el cliente o requerir cuentas y OAuth.

## Resultados

- La demo pública está desplegada y operativa en [peliradar.netlify.app](https://peliradar.netlify.app/).
- La suite `tests/search.spec.js` reúne 33 pruebas Playwright con respuestas de TMDB simuladas que cubren búsqueda con debounce, condiciones de carrera, filtros, vista rápida, tráilers bilingües, sincronización de URL y deep links, proveedores por país, migración de favoritos, invariantes de colección, notas personales y respaldo JSON.
- La cantidad de pruebas corresponde al recuento del repositorio al escribir este caso; no es una medición de cobertura.

## Limitaciones

- No tiene cuentas ni sincronización en la nube: la colección y las notas viven en `localStorage`, con respaldo manual en JSON.
- La disponibilidad en streaming, alquiler y compra depende exclusivamente de lo que reporta TMDB `watch/providers` (JustWatch) para el país seleccionado.
- No incluye reseñas de comunidad ni puntuaciones editoriales propias.
