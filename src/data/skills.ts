export interface Skill {
  name: string;
  tag?: string;
}

export interface SkillCategory {
  name: string;
  skills: Skill[];
}

export const SKILLS: SkillCategory[] = [
  {
    name: "Backend",
    skills: [
      { name: "Java", tag: "java" },
      { name: "Spring Boot", tag: "springboot" },
      { name: "Spring Security" },
      { name: "Node.js", tag: "node" },
      { name: "Express.js", tag: "express" },
      { name: "REST API" },
      { name: "JWT", tag: "jwt" },
      { name: "Python" },
    ],
  },
  {
    name: "Frontend",
    skills: [
      { name: "React", tag: "react" },
      { name: "JavaScript (ES6+)", tag: "javascript" },
      { name: "TypeScript", tag: "typescript" },
      { name: "HTML5", tag: "html" },
      { name: "CSS3", tag: "css" },
      { name: "Tailwind CSS", tag: "tailwindcss" },
      { name: "Next.js", tag: "next" },
      { name: "Astro", tag: "astro" },
      { name: "SvelteKit", tag: "sveltekit" },
    ],
  },
  {
    name: "Bases de datos",
    skills: [{ name: "MySQL", tag: "mysql" }, { name: "Flyway" }],
  },
  {
    name: "Testing",
    skills: [
      { name: "Testing Manual QA" },
      { name: "Playwright" },
      { name: "JUnit 5" },
      { name: "Vitest" },
    ],
  },
  {
    name: "Herramientas y metodologías",
    skills: [
      { name: "Git" },
      { name: "GitHub", tag: "github" },
      { name: "Docker" },
      { name: "Linux" },
      { name: "AWS", tag: "aws" },
      { name: "Claude Code" },
      { name: "Codex" },
      { name: "OpenCode" },
      { name: "Pi" },
      { name: "Scrum" },
      { name: "Arquitectura MVC" },
      { name: "Arquitectura Hexagonal" },
      { name: "Patrones de Diseño" },
    ],
  },
];
