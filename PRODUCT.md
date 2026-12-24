# Producto

<!-- impeccable:product-schema 1 -->

## Platform

web

## Usuarios

- **Principal:** reclutadores y responsables técnicos que evalúan el perfil de Gino Lencina para una oportunidad laboral.
- **Secundario:** potenciales clientes que buscan desarrollar una aplicación web.

## Propósito

Presentar el perfil profesional, la experiencia y los proyectos de Gino para facilitar oportunidades laborales y consultas de potenciales clientes. Una visita exitosa permite entender su perfil, revisar evidencia de su trabajo y encontrar una forma de contacto.

## Posicionamiento

Desarrollador de software orientado a producto: le interesa entender problemas y construir aplicaciones web, desde la idea inicial hasta su implementación y despliegue. La experiencia es de proyectos propios o de formación desde enero de 2024, sin implicar trabajo comercial. El portfolio muestra casos con el problema, las decisiones técnicas y sus límites, y declara el uso de herramientas de IA en el proceso de desarrollo. Las habilidades se listan sin calificaciones de dominio.

## Capacidades y límites

- Presentar experiencia laboral, educación, habilidades, certificaciones y proyectos.
- Permitir el acceso al código y a los casos de estudio cuando estén disponibles.
- Ofrecer contacto por correo y enlaces a perfiles profesionales.
- Ofrecer un CV en PDF generado desde los mismos datos del portfolio.
- Ofrecer, por propuesta de trabajo, una página no listada (`/para/<slug>`: sin enlaces públicos, `noindex` y fuera del sitemap; no es privada, cualquiera con la URL puede abrirla) con un mensaje propio y un CV reordenado, sin agregar datos nuevos.
- Mantener el contenido profesional verificable y procurar su coherencia con el CV y LinkedIn.
- Presentar información importante como texto HTML legible por personas y herramientas automáticas, sin depender de que un ATS visite o interprete el sitio. No se garantiza compatibilidad con todos los ATS.

## Evidencia disponible

- Proyectos en `src/content/projects/`.
- Casos de estudio de Dental Clinic, Clara, Mundo-3D, CineRadar y TuHospedaje en `src/content/projects/dental-clinic.md`, `src/content/projects/clara.md`, `src/content/projects/mundo-3d.md`, `src/content/projects/cineradar.md` y `src/content/projects/tuhospedaje.md`, con páginas de detalle generadas por `src/pages/projects/[slug].astro`.
- Proyectos propios y de formación en `src/data/experience.ts`.
- Las demos son públicas (p. ej. en un VPS propio), salvo la de TuHospedaje, que se ejecuta en local con Docker; todas usan datos ficticios; las cifras de pruebas y evaluaciones se presentan como mediciones propias, no como auditorías.

## Principios de producto

1. Priorizar la evaluación del perfil por reclutadores, sin excluir a potenciales clientes.
2. Respaldar las afirmaciones profesionales con evidencia y no inventar experiencia ni resultados.
3. Mostrar el problema, las decisiones y los resultados de los proyectos, no solo su stack.
4. Usar términos profesionales relevantes de forma natural, sin repetir palabras clave artificialmente.
5. Facilitar la lectura y el contacto tanto a personas como a herramientas automáticas.

## Accesibilidad e inclusión

El sitio debe facilitar su uso en dispositivos móviles y con teclado. La comprobación completa de teclado, contraste y rendimiento sigue pendiente; no debe presentarse como realizada.
