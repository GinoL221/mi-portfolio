# 🌐 Portfolio - Gino Lencina

Bienvenido a mi portafolio personal.
Este sitio está diseñado para mostrar mis proyectos, habilidades y trayectoria como **desarrollador de software orientado a producto**: entiendo problemas y construyo aplicaciones web, desde la idea inicial hasta su implementación y despliegue.

## 📋 Descripción

El portfolio está construido con un enfoque moderno, priorizando el rendimiento, la accesibilidad y la experiencia de usuario.  
En él vas a encontrar una selección de mis proyectos destacados, mi perfil profesional y enlaces de contacto.

🔗 **Demo online**: [Ver Portfolio](https://ginolencina-dev.netlify.app/)

## 🛠️ Tecnologías utilizadas

- ⚡ [Astro 7](https://astro.build/) — Generación estática (SSG) con colecciones tipadas vía `astro/zod`
- 🎨 [Tailwind CSS 4](https://tailwindcss.com/) — Estilos utilitarios y tokens de diseño
- 🧪 [Playwright](https://playwright.dev/) + `axe-core` — Pruebas E2E, contraste, foco de teclado y verificación de contenido
- ☁️ Despliegue en [Netlify](https://www.netlify.com/)

## Arquitectura y decisiones de diseño

El sitio funciona como un **pipeline estático con una única fuente de datos**: la información del perfil, los cinco casos de estudio y las propuestas se validan en compilación con `astro/zod` (`src/content.config.ts`) y alimentan simultáneamente la portada, las páginas de cada proyecto, el CV web (`/cv`), el PDF descargable (`npm run cv:pdf`) y el resumen para crawlers (`llms.txt`).

```mermaid
flowchart LR
  Data["Datos y colecciones (src/data + src/content + Zod)"] --> Sync["propuestas:sync (fail-closed en Netlify)"]
  Sync --> Build["Astro 7 SSG (dist/ estático)"]
  Build --> Public["Portada + 5 casos (SVG interactivo + galería modal)"]
  Build --> CvWeb["/cv y /para/slug/cv (noindex + fuera de sitemap)"]
  CvWeb --> Pdf["Chromium PDF + guardia SHA-256 (cv:pdf / cv:local)"]
  Build --> Verify["CI: astro check + Playwright E2E + test:content"]
  Verify --> Deploy["Netlify CDN (public/_headers)"]
```

| Decisión | Por qué se eligió | Tradeoff aceptado |
| --- | --- | --- |
| **Astro 7 estático sin servidor en producción** | Cero costo de cómputo, carga rápida y JavaScript acotado solo a interacciones puntuales (`<dialog>` para diagramas y capturas, y el abanico de tarjetas). | Cualquier cambio de contenido o CV exige recompilar y desplegar. |
| **Una sola fuente de verdad para sitio y CV PDF** | `CvDocument.astro` consume los mismos datos que la portada; `tests/portfolio-content.test.mjs` compara el hash SHA-256 del texto del PDF contra `/cv` para evitar PDFs desactualizados en `public/`. | Regenerar el PDF requiere correr Chromium localmente (`npm run cv:pdf`) tras editar perfil o frontmatter. |
| **Divulgación progresiva en tres capas** | Portada y CV priorizan lectura rápida (reclutamiento); cada caso de estudio profundiza con diagrama interactivo, tabla de tradeoffs y evolución a 10x; los repositorios muestran código y CI. | Mantiene la portada breve a costa de mover el detalle de arquitectura un clic adentro. |
| **Controles nativos (`<dialog closedby="any">`, SVG inline)** | Evita librerías externas para modales, recorridos guiados y lightbox de capturas, conservando foco, cierre por teclado (`Esc`) y contraste verificado con `axe-core`. | Requiere un respaldo liviano de clic exterior para navegadores sin soporte nativo de `closedby` (Safari). |
| **Propuestas privadas en repo separado con sync fail-closed** | Deja los datos de postulaciones fuera del repo público y hace fallar el build en Netlify si falta `PROPOSALS_REPO_TOKEN`, evitando publicar el sitio incompleto. | Exige rotar el token fine-grained al expirar y coordinar dos repositorios al publicar propuestas online. |

## Pruebas en navegador

Astro 7 requiere Node.js 22.23.4 o superior. Instalá las dependencias y Chromium para Playwright una vez:

```bash
npm_config_cache="$PWD/.astro/npm-cache" npm ci
npm_config_cache="$PWD/.astro/npm-cache" PLAYWRIGHT_BROWSERS_PATH="$PWD/.astro/playwright-browsers" npx playwright install --only-shell chromium
```

Ejecutá `npm run test:e2e` para compilar el sitio y verificar navegación, paleta, foco de teclado y casos de estudio en varios tamaños de pantalla. Las pruebas inician una vista previa local en el puerto 4342 y requieren que esté libre.

## 📂 Secciones

- **Inicio** → Presentación, disponibilidad y abanico de tarjetas
- **Proyectos** → Caso de estudio destacado y otros proyectos
- **Experiencia y habilidades** → Proyectos propios o de formación desde enero de 2024, habilidades por capa y herramientas de IA, sin calificaciones
- **Formación** → Educación formal y certificaciones
- **Sobre mí** → Perfil profesional
- **Contacto** → Links a redes y email

## 🚀 Proyectos destacados en el portfolio

- 🏨 **[TuHospedaje](https://github.com/GinoL221/TuHospedaje)** — Búsqueda y reserva de alojamientos turísticos, con panel de administración y demo pública en un VPS propio (Java, Spring Boot, React, MariaDB, JWT, Playwright).
- 🦷 **[Dental Clinic](https://github.com/GinoL221/Dental-Clinic)** — Demo pública en un VPS propio de un sistema de gestión de clínica dental (Java, Spring Boot, SvelteKit, MySQL, JWT).
- 🛡️ **[Clara](https://github.com/GinoL221/clara-aws-hackathon)** — Asistente accesible para detectar mensajes de estafa, hecho para la Hackathon AWS desde Cero (Svelte 5, TypeScript, AWS Lambda, Bedrock, Polly).
- 🖨️ **[Mundo-3D](https://github.com/GinoL221/Mundo-3D)** — Tienda de piezas impresas en 3D con demo interactiva en sesiones aisladas (Astro, TypeScript, Node.js, Express, JWT).
- 🎬 **[CineRadar](https://github.com/GinoL221/Buscador_Peliculas)** — Aplicación web para descubrir, evaluar y organizar películas con datos reales de TMDB, vista rápida, disponibilidad por país y colección local (React, JavaScript, Vite, Playwright).

## CV

El PDF descargable se genera localmente con Chromium desde los mismos datos del portfolio y se versiona en `public/`; no hay generación en el deploy. Para regenerarlo después de cambiar el perfil, la experiencia o los proyectos:

```bash
npm run cv:pdf
```

Este comando regenera el PDF principal y el de cada propuesta (`public/para/<slug>/cv-gino-lencina.pdf`), genera todo en una carpeta temporal antes de reemplazar los archivos y borra las carpetas `public/para/<slug>/` sin propuesta. `public/_headers` pide a Netlify `X-Robots-Tag: noindex, nofollow` para `/para/*`. El test de contenido falla si algún PDF quedó desactualizado.

## CV personalizado local

Para una postulación sin publicar ni sincronizar archivos:

```bash
npm run cv:local -- draft "Empresa" "Puesto"
# Edita el archivo creado y ordena projects y skills. Quita REEMPLAZAR al aprobarlo.
# Sustituye abc123 por el nombre del archivo sin .md.
npm run cv:local -- render abc123
```

El borrador y el PDF quedan en `.local-cv/`, ignorado por Git y fuera del sitio. La carpeta usa permisos `700` y los archivos generados `600`; se rechazan enlaces simbólicos para la carpeta y el borrador, y también borradores que no sean archivos regulares o tengan enlaces duros (para no cambiar permisos de archivos ajenos). El PDF enlaza al portfolio público; antes de reemplazar el PDF anterior se verifica con `pdfinfo -url` (paquete Poppler, p. ej. `poppler-utils`) que el PDF final contenga ese enlace clicable; si falta el enlace o `pdfinfo`, la generación falla y conserva el PDF anterior. No envíes enlaces `/para/`.

La compilación usa solo fuentes locales y tiene un límite de 150 s. La verificación con `pdfinfo` tiene un límite de 30 s. Ctrl+C interrumpe ambas etapas y limpia los archivos temporales. Si Chromium no responde, un segundo Ctrl+C fuerza la salida del generador e intenta borrar su carpeta temporal sin esperar al navegador.

El flujo online anterior sigue disponible por separado; `npm run cv:pdf` y `propuestas:sync` no forman parte del flujo local.

## Propuestas

Cada propuesta de trabajo tiene una página no listada en `/para/<slug>` y su propio CV a medida. No hay enlaces desde el sitio público, las páginas llevan `noindex` y no figuran en el sitemap, pero no es privada: cualquiera con la URL puede abrirla. No pongas información confidencial. Para postular sin publicar nada usa el flujo local (`npm run cv:local`, abajo).

```bash
npm run propuesta -- "Empresa" "Puesto"
```

El comando crea `src/content/proposals/<slug>.md` con un slug aleatorio de 6 caracteres e imprime la URL. Después:

1. Reemplaza el mensaje de ejemplo (el cuerpo del archivo) por tu mensaje para ese puesto.
2. Ordena `projects` (ids de `src/content/projects`) y, si quieres, agrega `skills` con los nombres de categoría en el orden deseado. Un id inexistente rompe el build con un mensaje claro.
3. Corre `npm run cv:pdf` y confirma los PDFs generados.

`src/content/proposals/ejemplo.md` es una propuesta ficticia que usan los tests.

## Propuestas privadas

Las propuestas reales no viven en este repo público: están en el repo privado `GinoL221/portfolio-propuestas` (`proposals/<slug>.md` y `para/<slug>/cv-gino-lencina.pdf(.json)`). Aquí solo queda la propuesta ficticia `ejemplo`; `.gitignore` excluye todo lo demás.

Configuración:

1. Clona el repo privado junto a este: `/home/gino/Desarrollo/portfolio-propuestas` (o define `PROPOSALS_SOURCE` con otra ruta local).
2. Crea un token fine-grained de GitHub de solo lectura: resource owner `GinoL221`, acceso únicamente a `GinoL221/portfolio-propuestas` y permiso **Contents: Read-only**. Define una fecha de expiración: cuando el token expire, los deploys fallan hasta que lo rotes (crea uno nuevo y actualízalo en Netlify).
3. En Netlify, define `PROPOSALS_REPO_TOKEN` con ese token, marcada como variable secreta y con alcance solo para builds. `netlify.toml` ejecuta `npm run propuestas:sync && npm run build`: el build clona el repo privado, copia las propuestas y borra el clon temporal. El token nunca se imprime.

`npm run propuestas:sync` copia las propuestas de la fuente local (`PROPOSALS_SOURCE`, o `../portfolio-propuestas`, o un clon con `PROPOSALS_REPO_TOKEN` y opcionalmente `PROPOSALS_REPO_URL`) y elimina las propuestas sincronizadas antes. Sin fuente ni token avisa y sigue con solo `ejemplo` (local, CI y forks), pero un build de Netlify (`NETLIFY=true` o `CONTEXT` definido) falla sin `PROPOSALS_REPO_TOKEN` para no publicar el sitio sin las propuestas. Si hay propuestas locales que no están en la fuente y cambiaron desde la última sincronización (registro en `.proposals-synced.json`), la sincronización aborta sin tocar nada: muévelas al repo privado. Solo se copia `para/<slug>/` si existe `proposals/<slug>.md`.

Flujo de trabajo:

1. `npm run propuesta -- "Empresa" "Puesto"` crea el archivo en `<fuente>/proposals/`.
2. Edita el mensaje, `projects` y `skills`.
3. `npm run cv:pdf` sincroniza, genera los PDFs y copia los de cada propuesta a `<fuente>/para/<slug>/`.
4. Haz commit y push en el repo privado.
5. Vuelve a desplegar en Netlify.

Para preparar solo un PDF a partir de un aviso laboral pegado, usa [`skills/tailored-proposal/SKILL.md`](skills/tailored-proposal/SKILL.md) y el [flujo local](#cv-personalizado-local), no estos pasos de publicación. El borrador queda marcado con `REEMPLAZAR` para que lo revises antes de generar el PDF, sin scrapear LinkedIn ni inventar datos.

## 📫 Contacto

- 📧 Email: **<ginolencina@gmail.com>**  
- 💼 LinkedIn: [linkedin.com/in/ginolencina](https://www.linkedin.com/in/ginolencina/)  

---
