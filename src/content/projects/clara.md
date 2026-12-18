---
title: "Clara - Asistente accesible para detectar mensajes de estafa"
description: "Ayuda a decidir si un mensaje o aviso es una estafa antes de actuar: muestra primero el nivel de riesgo y explica qué hacer. Aplicación web accesible en Svelte 5 y TypeScript sobre una arquitectura serverless en AWS, hecha en solitario para la Hackathon AWS desde Cero."
link: "https://d1azp2zk5c2nay.cloudfront.net"
github: "https://github.com/GinoL221/clara-aws-hackathon"
image: "clara-inicio.webp"
gallery:
  - image: "clara-resultado.webp"
    alt: "Resultado de Clara para un SMS de cuenta bloqueada: alerta roja de Peligro y pasos a seguir si ya se abrió el enlace, se dio una contraseña o se pagó."
    caption: "Primero el nivel de riesgo, después qué hacer."
  - image: "clara-movil.webp"
    alt: "El mismo resultado en un celular de 360 px: la alerta roja de Peligro y la pregunta sobre si ya se abrió el enlace siguen arriba de todo."
    caption: "En un celular de 360 px, la jerarquía se mantiene."
order: 2
tags:
  - svelte
  - typescript
  - aws
  - node
  - playwright
tagline: "Ayuda a una persona mayor con baja visión a decidir si un mensaje es una estafa antes de actuar: muestra primero el nivel de riesgo, explica qué hacer y lo lee en voz alta."
metrics:
  - label: "Mensajes peligrosos alertados (evaluación propia)"
    value: "20/20"
  - label: "Falsas alarmas (evaluación propia)"
    value: "2/12"
  - label: "Violaciones WCAG 2.2 AA detectadas por axe-core"
    value: "0"
  - label: "Deploy"
    value: "AWS serverless"
---

## Qué es

Clara es una aplicación web sin instalación ni cuenta. La persona sube la foto de un mensaje o aviso dudoso, o pega el texto, y Clara muestra primero el nivel de riesgo (`Peligro`, `Cuidado` o `Sin señales claras`). Después explica qué hacer ahora, incluso si ya abrió el enlace o pagó. La guía se puede escuchar en voz alta, en español o inglés, y exportar en PDF sin datos personales. Se puede probar en [la demo pública](https://d1azp2zk5c2nay.cloudfront.net) con ejemplos ficticios.

## Cómo empezó y qué hice yo

La hice en solitario para la Hackathon AWS desde Cero (diciembre de 2026, reto «Impacto social»), pensando en Rosa, una usuaria de 68 años con baja visión leve. Me ocupé de todo el producto:

- Diseñé el recorrido «primero el resultado» y el sistema de alertas, con alto contraste, tamaño de letra ajustable y pantallas desde 360 px.
- Construí el frontend en Svelte 5, Vite y TypeScript, servido desde S3 detrás de CloudFront.
- Armé el backend con una Lambda en Node.js y TypeScript detrás de API Gateway, con la infraestructura en SAM.
- Integré Textract y Bedrock Nova Lite para leer la imagen y analizar el mensaje, y Polly para el audio.
- Trabajé con TDD estricto: Vitest, Testing Library y Playwright con axe-core en Chromium y Firefox.

## La decisión técnica: la IA no puede bajar una alerta

Un núcleo de reglas deterministas, compartido entre frontend y backend, fija un piso de riesgo. La respuesta de Bedrock se fuerza a un esquema cerrado validado con Zod y solo puede subir ese nivel, nunca bajarlo. El texto del modelo se muestra como texto plano y el PDF no incluye ni el texto del mensaje ni la prosa del modelo. Además, Clara no tiene base de datos: solo guarda preferencias de accesibilidad, para que una computadora compartida no conserve el contenido de los mensajes.

## Resultados

- En una evaluación ciega sobre conjuntos reservados en español e inglés, con la segunda opinión de IA activada, alertó 20/20 mensajes peligrosos en cada idioma, con 0/12 casos críticos clasificados como bajo riesgo y 2/12 falsas alarmas.
- Las reglas locales solas no alcanzaban: dejaban pasar entre 5 y 8 de 12 casos críticos. Por eso la segunda opinión existe y se documenta como opcional.
- El costo medido fue de unos USD 0,06 cada 1.000 análisis, con una latencia p95 de 1,45 s.
- Las pruebas E2E pasan en Chromium y Firefox y axe-core no reporta violaciones WCAG 2.2 AA.
- Son mediciones propias sobre conjuntos reservados y acotados, no una validación independiente. axe-core detecta solo una parte de los problemas de accesibilidad: no sustituye una auditoría completa ni pruebas con personas usuarias.

## Limitaciones

- Analiza a pedido: no se conecta con WhatsApp ni funciona como extensión.
- No consulta la reputación de dominios en tiempo real, y no cubre audio, video, QR ni PDF de varias páginas.
- «Sin señales claras» no garantiza que un mensaje sea auténtico.
- El texto pegado se analiza localmente y, sin la segunda opinión, detecta menos.
