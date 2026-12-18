export interface AboutPart {
  text: string;
  strong?: boolean;
}

export const PROFILE = {
  name: "Gino Lencina",
  givenName: "Gino",
  role: "Desarrollador Full Stack — Java, Spring Boot y React",
  jobTitle: "Desarrollador Full Stack",
  description: "Desarrollador Full Stack con foco en Java, Spring Boot y React.",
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
    { text: "Soy " },
    { text: "Gino Lencina", strong: true },
    { text: ", Desarrollador Web Full Stack orientado a la construcción de aplicaciones modernas y escalables. Mi stack principal es " },
    { text: "Java, Spring Boot, React, Node.js y MySQL", strong: true },
    { text: ", con foco en arquitecturas limpias y código de calidad." },
  ],
  [
    { text: "Me apasiona resolver problemas complejos mediante el uso de " },
    { text: "patrones de diseño", strong: true },
    { text: " y metodologías ágiles como " },
    { text: "Scrum", strong: true },
    { text: "." },
  ],
];
