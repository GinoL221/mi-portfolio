# Proposal Format & Validation Reference

## Frontmatter Schema (`src/content.config.ts`, `src/lib/proposals.ts`)

Every proposal file (`<slug>.md`) uses this YAML frontmatter and a Markdown body:

- `company`: non-empty string (`string`, min 1).
- `role`: non-empty string (`string`, min 1).
- `projects`: non-empty array of existing non-draft project IDs (`src/content/projects/<id>.md` without `.md`, where `draft` is not `true`). Duplicates fail the build.
- `skills` (optional): array of exact category names from `SKILLS[].name` in `src/data/skills.ts`. Duplicates or unknown names fail the build.
- `date`: ISO date (`YYYY-MM-DD`).
- **Body**: non-empty Markdown message. Any occurrence of `REEMPLAZAR` in the body fails `validateProposal` at build time until the user removes it.

## Skill Category Ordering (`src/lib/cv.ts` -> `orderSkills`)

- Categories listed in `skills` appear first in that exact order.
- Any category from `src/data/skills.ts` omitted from `skills` is appended afterward in its default order.

## Live Portfolio Sources to Inspect

Read these files before ranking or drafting — never rely on memory or external claims:

- `src/content/projects/*.md` (check `draft: true`, `tagline`, `tags`, `metrics`, and body)
- `src/data/skills.ts` (`SKILLS[].name` and nested `skills`)
- `src/data/experience.ts`
- `src/data/education.ts`
- `src/data/certifications.ts`
- `src/data/profile.ts`

## Private Repo Resolution (`scripts/proposals-source.mjs`, `scripts/propuesta.mjs`)

1. `PROPOSALS_SOURCE` env var (if set, must exist and contain `proposals/`).
2. Sibling `../portfolio-propuestas` directory (if it exists).
3. Fallback: `src/content/proposals/` in the public repo (gitignored except `ejemplo.md`).

`npm run propuesta -- "<Company>" "<Role>"` writes `<slug>.md` to `<source>/proposals/` when a local source exists, or `src/content/proposals/` otherwise, and prints `Created <path>` and `URL: /para/<slug>`.

## Draft Template

```markdown
---
company: "Acme Corp"
role: "Desarrollador Full Stack"
projects:
  - dental-clinic
  - clara
skills:
  - Backend
  - Frontend
  - Bases de datos
date: 2026-12-17
---

[BORRADOR — REEMPLAZAR o editar y quitar esta línea antes de generar el PDF]

<Concise, factual draft referencing only verified projects, stack, and experience from src/content/projects/*.md and src/data/*.ts.>
```

## Local workflow (default)

Run `npm run cv:local -- draft "Empresa" "Puesto"`; edit the printed `.local-cv/<slug>.md`, order projects and skills, and remove `REEMPLAZAR` after approval. Then run `npm run cv:local -- render <slug>`. The PDF stays in `.local-cv/`, outside Git and deployment. It links to the public portfolio, not `/para/`. No sync, push or deployment is needed. The online commands below remain separate and must not be run automatically.

## Legacy online workflow

`/para/<slug>` pages are unlisted (`noindex`, no public links, outside the sitemap), not private: anyone with the URL can open them. Keep confidential content out of them.

1. Run `npm run propuesta -- "<Company>" "<Role>"` and update frontmatter + `[BORRADOR — REEMPLAZAR ...]` body in the created file.
2. User edits/approves the message and removes the `BORRADOR — REEMPLAZAR` line.
3. User runs `npm run cv:pdf` (syncs proposals, generates `/cv` and `/para/<slug>/cv-gino-lencina.pdf`, and copies non-`ejemplo` assets to `<source>/para/<slug>/`).
4. User commits and pushes in `portfolio-propuestas`, then redeploys Netlify.
