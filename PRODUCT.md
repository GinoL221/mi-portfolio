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

Desarrollador Full Stack con foco en Java, Spring Boot y React. El portfolio muestra proyectos y decisiones técnicas concretas, además de las tecnologías utilizadas.

## Capacidades y límites

- Presentar experiencia laboral, educación, habilidades, certificaciones y proyectos.
- Permitir el acceso al código y a los casos de estudio cuando estén disponibles.
- Ofrecer contacto por correo y enlaces a perfiles profesionales.
- Ofrecer un CV en PDF generado desde los mismos datos del portfolio.
- Ofrecer, por propuesta de trabajo, una página privada sin enlaces públicos (`/para/<slug>`) con un mensaje propio y un CV reordenado, sin agregar datos nuevos.
- Mantener el contenido profesional verificable y procurar su coherencia con el CV y LinkedIn.
- Presentar información importante como texto HTML legible por personas y herramientas automáticas, sin depender de que un ATS visite o interprete el sitio. No se garantiza compatibilidad con todos los ATS.

## Evidencia disponible

- Proyectos en `src/content/projects/`.
- Casos de estudio de Dental Clinic, Clara y Mundo-3D en `src/content/projects/dental-clinic.md`, `src/content/projects/clara.md` y `src/content/projects/mundo-3d.md`, con páginas de detalle generadas por `src/pages/projects/[slug].astro`.
- Experiencia laboral en `src/data/experience.ts`.

## Principios de producto

1. Priorizar la evaluación del perfil por reclutadores, sin excluir a potenciales clientes.
2. Respaldar las afirmaciones profesionales con evidencia y no inventar experiencia ni resultados.
3. Mostrar el problema, las decisiones y los resultados de los proyectos, no solo su stack.
4. Usar términos profesionales relevantes de forma natural, sin repetir palabras clave artificialmente.
5. Facilitar la lectura y el contacto tanto a personas como a herramientas automáticas.

## Accesibilidad e inclusión

El sitio debe facilitar su uso en dispositivos móviles y con teclado. La comprobación completa de teclado, contraste y rendimiento sigue pendiente; no debe presentarse como realizada.
