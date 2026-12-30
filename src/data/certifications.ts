export interface Certification {
  name: string;
  institution: string;
  date?: string;
  certificateUrl?: string;
}

export const CORE_CERTIFICATIONS: Certification[] = [
  {
    name: "Programación Web Full Stack",
    institution: "Digital House · 450 horas",
    date: "Mar 2024",
    certificateUrl: "/programacion-web-full-stack.pdf",
  },
  {
    name: "React Developer",
    institution: "Digital House · 118 horas",
    date: "Dic 2026",
    certificateUrl: "/react-developer.pdf",
  },
  {
    name: "Patrones de Diseño + Testing",
    institution: "Certified Tech Developer / Digital House + Globant + Mercado Libre",
    date: "Dic 2026",
    certificateUrl: "/patrones-diseno-testing.pdf",
  },
  {
    name: "DevOps Engineer",
    institution: "Digital House · 55 horas",
    date: "Abr 2026",
    certificateUrl: "/devops-engineer.pdf",
  },
  {
    name: "Bootcamp Fundamentos de AWS",
    institution: "Código Facilito · +18 horas",
    date: "Dic 2026",
    certificateUrl: "/bootcamp-fundamentos-aws.pdf",
  },
  {
    name: "Introduction to Linux (LFS101)",
    institution: "The Linux Foundation",
    date: "Ene 2026",
  },
  {
    name: "Testing Automatizado con Playwright",
    institution: "ProgramON / Coca-Cola Foundation / Chicos.net",
    date: "2026",
  },
  {
    name: "Testing Manual QA",
    institution: "ProgramON / Coca-Cola Foundation / Chicos.net",
    date: "2025",
  },
  {
    name: "Web Designer",
    institution: "Digital House · 50 horas",
    date: "Mar 2025",
    certificateUrl: "/web-designer.pdf",
  },
];

export const AI_CERTIFICATIONS: Certification[] = [
  {
    name: "Bootcamp GitHub Agentic AI Developer",
    institution: "Código Facilito · +12 horas",
    date: "Dic 2026",
    certificateUrl: "/bootcamp-github-agentic-ai.pdf",
  },
  {
    name: "Claude 101",
    institution: "Anthropic",
    date: "Jun 2026",
  },
  {
    name: "AI Fluency: Framework & Foundations",
    institution: "Anthropic",
    date: "Jun 2026",
  },
  {
    name: "AI Fluency: AI Capabilities & Limitations",
    institution: "Anthropic",
    date: "Jun 2026",
  },
  {
    name: "Introduction to Claude Cowork",
    institution: "Anthropic",
    date: "Jun 2026",
  },
  {
    name: "Introduction to Agent Skills",
    institution: "Anthropic",
    date: "Jun 2026",
  },
];
