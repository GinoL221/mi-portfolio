import { randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { localSource } from "./proposals-source.mjs";

function resolveProposalsDir() {
  if (process.env.PROPOSALS_DIR) return process.env.PROPOSALS_DIR;
  try {
    const source = localSource();
    return source ? join(source, "proposals") : "src/content/proposals";
  } catch (error) {
    console.error(`propuesta: ${error.message}`);
    process.exit(1);
  }
}

const PROPOSALS_DIR = resolveProposalsDir();
const PROJECTS_DIR = process.env.PROJECTS_DIR || "src/content/projects";
const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
const PLACEHOLDER = "REEMPLAZAR: escribe aquí tu mensaje para este puesto y corre npm run cv:pdf.";

const company = (process.argv[2] ?? "").trim();
const role = (process.argv[3] ?? "").trim() || "Desarrollador Full Stack";

if (!company) {
  console.error('Falta la empresa. Uso: npm run propuesta -- "Empresa" "Puesto"');
  process.exit(1);
}

function caseStudyIds() {
  return readdirSync(PROJECTS_DIR)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const front = readFileSync(join(PROJECTS_DIR, file), "utf8").split(/^---$/m)[1] ?? "";
      return {
        id: file.replace(/\.md$/, ""),
        order: Number(front.match(/^order:\s*(\d+)/m)?.[1] ?? Number.MAX_SAFE_INTEGER),
        caseStudy: /^tagline:/m.test(front),
        draft: /^draft:\s*true/m.test(front),
      };
    })
    .filter((project) => project.caseStudy && !project.draft)
    .sort((left, right) => left.order - right.order)
    .map((project) => project.id);
}

function newSlug() {
  for (;;) {
    const slug = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    if (!existsSync(join(PROPOSALS_DIR, `${slug}.md`))) return slug;
  }
}

const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const slug = newSlug();
const path = join(PROPOSALS_DIR, `${slug}.md`);
const ids = caseStudyIds();
const projects = ids.length ? `projects:\n${ids.map((id) => `  - ${id}`).join("\n")}` : "projects: []";

mkdirSync(PROPOSALS_DIR, { recursive: true });
writeFileSync(
  path,
  `---\ncompany: ${JSON.stringify(company)}\nrole: ${JSON.stringify(role)}\n${projects}\ndate: ${today}\n---\n\n${PLACEHOLDER}\n`,
  { flag: "wx" },
);

console.log(`Created ${path}`);
console.log(`URL: /para/${slug}`);
console.log("Edit the message, the project order and optionally `skills`, then run npm run cv:pdf.");
