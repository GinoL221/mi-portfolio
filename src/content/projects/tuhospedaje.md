---
title: "TuHospedaje - Búsqueda y reserva de alojamientos"
description: "Permite buscar alojamientos por ciudad y fechas, ver la disponibilidad, reservar y opinar después de la estadía. Proyecto final de Digital House, con panel de administración y una demo local que se levanta con Docker."
link: "https://github.com/GinoL221/TuHospedaje"
github: "https://github.com/GinoL221/TuHospedaje"
image: "tuhospedaje-inicio.webp"
gallery:
  - image: "tuhospedaje-resultados.webp"
    alt: "Resultados de búsqueda de TuHospedaje para Buenos Aires: seis de 38 alojamientos, con foto, puntuación y precio por noche en pesos argentinos."
    caption: "Resultados por ciudad, con precio por noche y opiniones."
  - image: "tuhospedaje-calendario.webp"
    alt: "Detalle de un departamento en TuHospedaje con el calendario de dos meses abierto para elegir la entrada y la salida."
    caption: "Calendario de dos meses para elegir la estadía."
  - image: "tuhospedaje-reservas.webp"
    alt: "Pantalla Mis reservas de TuHospedaje con siete reservas, sus fechas, noches, total y la opción de cancelar la que todavía no empezó."
    caption: "Historial del huésped, con la opción de cancelar una reserva futura."
  - image: "tuhospedaje-administracion.webp"
    alt: "Panel de administración de TuHospedaje con totales de alojamientos, categorías, características, usuarios y reservas."
    caption: "Panel de escritorio para administrar el catálogo y las reservas."
order: 5
tags:
  - java
  - springboot
  - react
  - mariadb
  - jwt
  - playwright
tagline: "Permite buscar, reservar y valorar alojamientos turísticos por ciudad y fechas, sin reservas superpuestas."
metrics:
  - label: "Alojamientos en la demo"
    value: "38"
  - label: "Roles"
    value: "2"
  - label: "Configuraciones de navegador en CI"
    value: "4"
  - label: "Demo"
    value: "Local con Docker"
---

## Qué es

TuHospedaje es una aplicación web para descubrir y reservar alojamientos turísticos. Quien viaja busca por ciudad, fechas y categoría, consulta la disponibilidad, guarda favoritos, reserva, cancela y opina cuando termina la estadía. Quien administra gestiona alojamientos, categorías, características, políticas, usuarios y reservas desde un panel de escritorio.

## Cómo empezó y cómo siguió

Es mi proyecto final integrador de Digital House. Después de completar el alcance académico seguí trabajando en lo que ocurre cuando algo sale mal: respuestas que se pierden, sesiones abiertas en varias pestañas y reservas simultáneas.

El backend usa Java 17, Spring Boot 4, Spring Security con JWT, Flyway y MariaDB. El frontend está hecho con React 19 y Vite.

## Decisiones técnicas clave

- **Dos personas, las mismas fechas:** el calendario informa la disponibilidad, pero no la garantiza. Al reservar, el backend bloquea la fila del alojamiento (`SELECT … FOR UPDATE`) antes de buscar superposiciones, así que los intentos simultáneos se procesan de a uno. Una prueba de concurrencia lanza dos reservas superpuestas y exige que solo una quede confirmada.
- **Una respuesta perdida no es un rechazo:** si la conexión se corta al reservar, la reserva puede haberse guardado igual. La interfaz la busca en el historial antes de permitir otro intento. Si no puede comprobarlo, lo dice en lugar de mostrar un error genérico.
- **Reservar no depende del correo:** la reserva y el aviso pendiente se guardan en la misma transacción (*outbox*). Un proceso aparte envía los correos, por lo que una caída del servidor SMTP no impide reservar.
- **Sesiones que se pueden revocar:** los *refresh tokens* rotan en cada uso y se agrupan por familia. Si se reutiliza uno ya consumido fuera del margen de reintento, se revoca la familia completa.

## Resultados

La ejecución de CI del 24 de diciembre de 2026 sobre `main` terminó sin fallas:

- **Backend:** 931 pruebas, una de ellas omitida.
- **Frontend:** 1119 pruebas con Vitest.
- **Recorridos en navegador:** 308 ejecuciones aprobadas y 2 omitidas con Playwright, repartidas entre Chromium, Firefox y las versiones móviles de Chromium y WebKit.

Son mediciones propias y cuentan pruebas, no cobertura.

## Cómo probarlo

La demo se levanta con Docker Compose e incluye 38 alojamientos, reservas de ejemplo y una cuenta por rol. Los pasos están en el [README del repositorio](https://github.com/GinoL221/TuHospedaje#demo-local-inicio-rápido), y el [recorrido en imágenes](https://github.com/GinoL221/TuHospedaje/blob/main/docs/portfolio/README.md) muestra las pantallas principales sin instalar nada.

## Limitaciones

- No tiene una demo pública: por ahora hay que ejecutarla en una computadora propia.
- No procesa pagos. Las tarifas y las reservas de la demo son ficticias.
- El panel de administración está pensado solo para escritorio.
- El envío de correos necesita un servidor SMTP configurado; en la demo local los avisos quedan pendientes.
