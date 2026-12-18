export interface AboutPart {
  text: string;
  strong?: boolean;
}

export const PROFILE = {
  name: "Gino Lencina",
  givenName: "Gino",
  role: "Desarrollador de software orientado a producto",
  jobTitle: "Desarrollador de software",
  summary: "Me interesa entender problemas y construir aplicaciones web, desde la idea inicial hasta su implementación y despliegue.",
  description: "Desarrollador de software orientado a producto. Me interesa entender problemas y construir aplicaciones web, desde la idea inicial hasta su implementación y despliegue.",
  availability: "Disponible para trabajar",
  email: "ginolencina@gmail.com",
  github: {
    label: "GitHub",
    href: "https://github.com/GinoL221",
  },
  linkedin: {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/ginolencina/",
  },
  location: {
    locality: "San Miguel",
    region: "Buenos Aires",
    country: "AR",
    countryName: "Argentina",
  },
} as const;

export const ABOUT: readonly (readonly AboutPart[])[] = [
  [
    { text: "Empecé a programar con Python y Java durante mi formación universitaria. Más adelante me orienté al desarrollo web, aprendiendo JavaScript, React, Node.js y TypeScript. Con el tiempo descubrí que lo que más disfruto es construir " },
    { text: "aplicaciones completas", strong: true },
    { text: ": entender una necesidad, explorar distintas soluciones y ver cómo una idea se convierte en algo funcional." },
  ],
  [
    { text: "Actualmente integro herramientas de " },
    { text: "inteligencia artificial", strong: true },
    { text: " en mi proceso de desarrollo para investigar, discutir decisiones técnicas, implementar funcionalidades y validar resultados. Busco incorporarme a un equipo donde pueda aportar, aprender de otros desarrolladores y seguir creciendo tanto en la parte técnica como en la construcción de producto." },
  ],
];
