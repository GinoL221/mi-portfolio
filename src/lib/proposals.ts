export interface ProposalInput {
  id: string;
  company: string;
  role: string;
  projects: readonly string[];
  skills?: readonly string[];
  body?: string;
}

export interface ProjectRef {
  id: string;
  draft?: boolean;
}

export function validateProposal(
  proposal: ProposalInput,
  projects: readonly ProjectRef[],
  skillCategoryNames: readonly string[],
): void {
  const where = `Propuesta "${proposal.id}" (src/content/proposals/${proposal.id}.md)`;
  if (proposal.projects.length === 0) {
    throw new Error(`${where}: la propuesta necesita al menos un proyecto en \`projects\`.`);
  }
  const seenProjects = new Set<string>();
  for (const id of proposal.projects) {
    if (seenProjects.has(id)) throw new Error(`${where}: el proyecto "${id}" está repetido en \`projects\`.`);
    seenProjects.add(id);
  }
  const seenSkills = new Set<string>();
  for (const name of proposal.skills ?? []) {
    if (seenSkills.has(name)) throw new Error(`${where}: la categoría de habilidades "${name}" está repetida en \`skills\`.`);
    seenSkills.add(name);
  }
  const byId = new Map(projects.map((project) => [project.id, project]));
  for (const id of proposal.projects) {
    const project = byId.get(id);
    if (!project) {
      const available = projects.filter((item) => !item.draft).map((item) => item.id).join(", ");
      throw new Error(`${where}: el id "${id}" no es un proyecto existente. Ids disponibles: ${available}.`);
    }
    if (project.draft) throw new Error(`${where}: el proyecto "${id}" es un borrador y no se puede publicar.`);
  }
  if (proposal.body !== undefined) {
    if (proposal.body.trim().length === 0) throw new Error(`${where}: falta el mensaje para este puesto.`);
    if (proposal.body.includes("REEMPLAZAR")) {
      throw new Error(`${where}: el mensaje todavía tiene el texto REEMPLAZAR; escribe tu mensaje antes de publicar.`);
    }
  }
  for (const name of proposal.skills ?? []) {
    if (!skillCategoryNames.includes(name)) {
      throw new Error(`${where}: la categoría de habilidades "${name}" no existe. Categorías disponibles: ${skillCategoryNames.join(", ")}.`);
    }
  }
}
