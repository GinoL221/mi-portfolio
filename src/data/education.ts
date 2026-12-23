export interface Education {
  degree: string;
  institution: string;
  period: string;
  note?: string;
  certificateUrl?: string;
}

export const EDUCATION: Education[] = [
  {
    degree: "Licenciatura en Sistemas",
    institution: "Universidad Nacional de General Sarmiento (UNGS)",
    period: "2019 – 2024",
    note: "Sin completar",
  },
  {
    degree: "Professional Developer",
    institution: "Digital House · Certified Tech Developer",
    period: "2025 – 2026",
    note: "Finalizado · 202 horas",
    certificateUrl: "/professional-developer.pdf",
  },
];
