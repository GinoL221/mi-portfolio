---
name: Portfolio de Gino Lencina
description: Un portfolio claro y cercano, con un abanico de tarjetas como gesto visual distintivo.
colors:
  paper: "#ffffff"
  ink: "#18181b"
  ink-2: "#3f3f46"
  ink-3: "#5b5b66"
  violet: "#6d5dfc"
  violet-ink: "#4f3fe0"
  violet-soft: "#f1effc"
  peach: "#ffb4a2"
  mint: "#c6f6d5"
  line: "#e7e5ee"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable, sans-serif"
    fontWeight: 800
  body:
    fontFamily: "Onest Variable, sans-serif"
rounded:
  card: "18px"
  action: "14px"
  chip: "9px"
spacing:
  page-max: "1200px"
  desktop-gutter: "32px"
  mobile-gutter: "20px"
  mobile-gutter-wide: "24px"
  control-min: "44px"
---

# Design System: Portfolio de Gino Lencina

## Overview

**Creative North Star: "Abanico de tarjetas"**

La presentación personal se entiende antes de interactuar. Las tarjetas le dan personalidad al saludo y reúnen foto, disponibilidad, stack y ubicación. Debajo del saludo, una frase de posicionamiento resume qué busca construir Gino; luego, los proyectos demuestran el trabajo con capturas y enlaces reales.

**Key Characteristics:**
- Tema claro único, con tinta oscura sobre blanco.
- Tipografía expresiva en títulos y tranquila en la lectura.
- Tarjetas táctiles en menta, durazno y violeta.

## Colors

`paper` e `ink` sostienen la lectura. `violet` marca el foco y `violet-ink` se usa donde el acento necesita más contraste, como en el nombre y la tarjeta de ubicación. Menta, durazno y violeta suave distinguen tarjetas sin sustituir los rótulos.

## Typography

Bricolage Grotesque Variable da voz a títulos y encabezados de tarjetas; Onest Variable se usa para texto y controles. Las fechas de experiencia y formación usan cifras tabulares. El caso de estudio limita la medida de lectura a 70 caracteres tipográficos (`70ch`).

## Layout

La portada comparte un eje de lectura con las demás páginas. Los márgenes laterales son de 32 px en escritorio y de 20 px (hasta 399 px) o 24 px (desde 400 px) en móvil. El menú muestra cinco enlaces directos en una fila en escritorio y colapsa en un botón `Menú` con popover nativo dentro de un encabezado de una fila en pantallas angostas (`360–390 px`). El abanico pasa a una grilla de dos columnas a 760 px o menos; Proyectos y los grupos de habilidades pasan a una columna en móvil. El caso de estudio y la 404 mantienen una salida visible antes del contenido largo.

## Elevation & Depth

Las sombras difusas con desplazamiento separan tarjetas y capturas del fondo. En el abanico, la tarjeta interactuada se levanta y endereza; en móvil el gesto es más corto. Con movimiento reducido, el abanico permanece estático y el foco sigue visible.

## Shapes

Las tarjetas tienen esquinas suaves, las acciones esquinas menores y las etiquetas curvas más pequeñas. El avatar es circular; la foto principal se mantiene rectangular dentro del abanico.

## Components

- **Navegación:** avatar y nombre como enlace a inicio, más Proyectos, Experiencia, Formación, Sobre mí y Contacto.
- **Saludo:** nombre, rol («Desarrollador de software orientado a producto»), frase de posicionamiento, disponibilidad y ubicación.
- **Acciones:** fondo oscuro para la acción principal; fondo violeta suave para la secundaria de portada. Los enlaces de retorno nombran su destino.
- **Abanico:** cuatro tarjetas que no requieren interacción para leer su contenido. En la 404, una versión breve ofrece volver a Proyectos.
- **Proyectos y habilidades:** capturas reales y etiquetas de tecnologías; TuHospedaje lidera Proyectos, sin ocupar el saludo. El proyecto destacado es el de menor `order`.

## Do's and Don'ts

- Usá foco visible, contraste suficiente y blancos táctiles amplios en controles independientes.
- Conservá la lectura y las acciones aunque no haya movimiento.
- No uses el color como única señal ni reemplaces capturas reales por decoración.
- No presentes capturas ni un chequeo puntual como una auditoría completa de accesibilidad.
