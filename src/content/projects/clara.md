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

La hice en solitario para la Hackathon AWS desde Cero (diciembre de 2026, reto «Impacto social»), pensando en Rosa, una usuaria de 68 años con baja visión leve. Me ocupé de todo el producto: el diseño accesible «primero el resultado» (alto contraste, tamaño de letra ajustable y pantallas desde 360 px), el núcleo de detección compartido, el despliegue serverless en AWS con SAM y el desarrollo guiado por pruebas (Vitest, Testing Library y Playwright con `axe-core`).

## Arquitectura

Clara combina una SPA en Svelte 5, Vite y TypeScript (servida desde un bucket S3 privado detrás de CloudFront con OAC) con una AWS Lambda en Node.js 20 expuesta por API Gateway HTTP API en `us-east-2`. El texto pegado se evalúa primero en el navegador sin enviar datos a AWS; las fotos confirmadas, la segunda opinión opt-in y el audio en voz alta orquestan Textract, Bedrock Nova Lite y Polly en memoria, sin base de datos y con logs en CloudWatch libres de PII.

<figure class="architecture-diagram">
  <div class="diagram-scroll">
    <img
      src="/diagrams/clara-arquitectura.svg"
      alt="Diagrama de arquitectura serverless de Clara: Svelte 5 ejecuta shared/scamCore en el navegador para texto pegado; las fotos confirmadas y la segunda opinión opt-in atraviesan CloudFront y API Gateway HTTP API con throttling hacia AWS Lambda en Node.js 20, que intenta OCR con Amazon Textract, cae a Amazon Bedrock Nova Lite multimodal ante fallo o menos de 20 palabras, aplica el piso determinista y valida enums con Zod, y utiliza Amazon Polly solo sobre la guía fija con respaldo en la voz del navegador."
      width="920"
      height="474"
      loading="lazy"
    />
  </div>
  <figcaption>Procesamiento local-first y pipeline serverless con respaldo de OCR, voz y contención de costos.</figcaption>
</figure>

## Decisiones técnicas y tradeoffs

| Decisión | Por qué se eligió | Tradeoff aceptado |
| --- | --- | --- |
| **Piso determinista compartido (`shared/scamCore.ts`) + Zod** | Mismas reglas en cliente y servidor (paridad `180/180`); Bedrock responde enums cerrados que solo elevan el riesgo y su prosa libre nunca llega al DOM ni al PDF. | Sin conversación abierta a cambio de previsibilidad y defensa frente a *prompt injection* o falsas garantías. |
| **Texto 100 % local por defecto + segunda opinión opt-in** | Pegar un mensaje se evalúa en el dispositivo (fuentes autoalojadas, sin red); solo si la persona confirma tras editar datos sensibles se llama a `POST /api/analyze-text`. | Las reglas locales solas detectan menos casos sutiles, pero protegen la privacidad por defecto y bajan el costo de IA. |
| **Degradación graciosa en OCR y audio** | En fotos intenta Amazon Textract y cae a Bedrock multimodal ante error (p. ej. SCP) o `< 20` palabras; en voz, Polly sintetiza solo la guía fija y cae a la voz del navegador si falla. | Mayor lógica de orquestación y fallbacks para que la persona usuaria nunca quede bloqueada. |
| **Contención de costos sin login (`throttling` por ruta)** | Pedir cuenta excluiría a mayores en una urgencia. API Gateway limita `1 req/s` (ráfaga `3`) en rutas de IA/voz, IAM acota Bedrock a Nova Lite, CloudWatch alerta errores y Budgets vigila `USD 10`. | El límite es global por ruta (no por usuario), a cambio de acceso inmediato sin registro. |
| **Cero base de datos (privacidad por diseño)** | Procesa documentos solo en memoria y guarda en el navegador únicamente preferencias WCAG (idioma, contraste, tamaño y velocidad). | Se descartó historial y «retomar progreso» para no dejar mensajes privados en equipos compartidos. |

## Qué cambiaría si creciera 10x

- **Throttling por IP y WAF en el borde:** sumar AWS WAF delante de CloudFront y API Gateway para limitar abuso por origen sin penalizar a todos los visitantes con un cupo global por ruta.
- **Reputación en vivo de dominios sanitizados:** consultar listas activas de phishing y antigüedad del dominio base (enviando solo el host normalizado, nunca el mensaje completo) para cubrir estafas sin señales léxicas claras.
- **Concurrencia reservada y trazas estructuradas:** activar `ReservedConcurrentExecutions` en SAM (ya parametrizado en `template.yaml`) junto con métricas separadas de fallback OCR y latencia por proveedor de IA.

## Resultados

- **Evaluación ciega (español e inglés, con segunda opinión activada):** 20/20 mensajes peligrosos alertados por idioma, 0/12 casos críticos en bajo riesgo y 2/12 falsas alarmas (sin la segunda opinión, las reglas locales dejaban pasar entre 5 y 8 de 12 casos críticos).
- **Costo y latencia medidos:** ~USD 0,06 cada 1.000 análisis y latencia p95 de 1,45 s.
- **Suite automatizada (`bbf9051`):** 227/227 pruebas de backend (Vitest), 260/260 de frontend (Vitest + Testing Library + `axe-core`), 180/180 de paridad exacta entre motores (`diffs: 0`) y 70/70 pruebas Playwright en Chromium y Firefox con 0 violaciones `axe-core` WCAG 2.2 AA.

Son mediciones propias sobre conjuntos reservados y acotados, no una validación independiente. `axe-core` detecta solo una parte de los problemas de accesibilidad: no sustituye una auditoría completa ni pruebas con personas usuarias.

## Limitaciones

- Analiza a pedido: no se conecta con WhatsApp ni funciona como extensión.
- No consulta la reputación de dominios en tiempo real, y no cubre audio, video, QR ni PDF de varias páginas.
- «Sin señales claras» no garantiza que un mensaje sea auténtico.
- El texto pegado se analiza localmente y, sin la segunda opinión, detecta menos.
