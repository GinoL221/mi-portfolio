import { AI_CERTIFICATIONS, CORE_CERTIFICATIONS, type Certification } from "../data/certifications.ts";
import { EDUCATION, type Education } from "../data/education.ts";
import { EXPERIENCE, type Experience } from "../data/experience.ts";
import { ABOUT, PROFILE, type AboutPart } from "../data/profile.ts";
import { SKILLS, type SkillCategory } from "../data/skills.ts";

export interface CvProjectInput {
  id: string;
  title: string;
  description: string;
  tagline?: string;
  link: string;
  github: string;
  order: number;
  draft?: boolean;
  tags: readonly string[];
  metrics?: readonly { label: string; value: string }[];
}

export interface BuildCvOptions {
  projects?: readonly CvProjectInput[];
  projectIds?: readonly string[];
  skillCategoryOrder?: readonly string[];
}

export interface CvCertificationGroup {
  name: string;
  items: readonly Certification[];
}

export interface CvModel {
  profile: typeof PROFILE;
  about: readonly (readonly AboutPart[])[];
  experience: Experience[];
  education: Education[];
  certifications: CvCertificationGroup[];
  skills: SkillCategory[];
  projects: CvProjectInput[];
}

function selectProjects(projects: readonly CvProjectInput[], projectIds?: readonly string[]): CvProjectInput[] {
  if (projectIds) {
    const byId = new Map(projects.map((project) => [project.id, project]));
    return projectIds.flatMap((id) => {
      const project = byId.get(id);
      if (!project) return [];
      return [project];
    });
  }
  return projects
    .filter((project) => Boolean(project.tagline) && !project.draft)
    .slice()
    .sort((left, right) => left.order - right.order);
}

export function orderSkills(categories: readonly SkillCategory[], order?: readonly string[]): SkillCategory[] {
  if (!order || order.length === 0) return categories.slice();
  const byName = new Map(categories.map((category) => [category.name, category]));
  const listed = order.flatMap((name) => {
    const category = byName.get(name);
    if (!category) return [];
    return [category];
  });
  const listedNames = new Set(listed.map((category) => category.name));
  return [...listed, ...categories.filter((category) => !listedNames.has(category.name))];
}

export function buildCv(options: BuildCvOptions = {}): CvModel {
  return {
    profile: PROFILE,
    about: ABOUT,
    experience: EXPERIENCE.slice(),
    education: EDUCATION.slice(),
    certifications: [
      { name: "Certificaciones", items: CORE_CERTIFICATIONS },
      { name: "IA", items: AI_CERTIFICATIONS },
    ],
    skills: orderSkills(SKILLS, options.skillCategoryOrder),
    projects: selectProjects(options.projects ?? [], options.projectIds),
  };
}
