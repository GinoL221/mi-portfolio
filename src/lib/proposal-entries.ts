import { getCollection } from "astro:content";
import { SKILLS } from "../data/skills.ts";
import { validateProposal } from "./proposals.ts";

export async function loadProposals() {
  const [proposals, projects] = await Promise.all([getCollection("proposals"), getCollection("projects")]);
  const refs = projects.map((project) => ({ id: project.id, draft: project.data.draft }));
  const skillNames = SKILLS.map((category) => category.name);
  for (const entry of proposals) {
    validateProposal({ id: entry.id, ...entry.data, body: entry.body ?? "" }, refs, skillNames);
  }
  return proposals;
}
