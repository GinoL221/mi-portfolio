---
name: tailored-proposal
description: "Trigger: tailored proposal, job posting, aviso laboral, propuesta personalizada, postulación. Prepare an evidence-based local CV draft for PDF export from a pasted job posting."
license: Apache-2.0
metadata:
  author: "GinoL221"
  version: "1.0"
---

## Activation Contract

Activate when the user pastes a job posting or role description to build a local tailored draft and custom CV in `mi-portfolio`. Do not activate for general portfolio edits or public home-page changes.

## Hard Rules

- Never fetch, scrape, or automate LinkedIn or external job-board URLs; require pasted posting text.
- Read live portfolio sources before ranking or drafting (`src/content/projects/*.md`, `src/data/skills.ts`, `src/data/experience.ts`, `src/data/education.ts`, `src/data/certifications.ts`, `src/data/profile.ts`). Never invent technologies, metrics, years of experience, roles, or responsibilities absent from those files.
- Use only existing non-draft project IDs (never `draft: true`), exact category names from `src/data/skills.ts`, at least one project, and no duplicates.
- Always mark the drafted proposal body on line 1 with `[BORRADOR — REEMPLAZAR o editar y quitar esta línea antes de generar el PDF]` so rendering is blocked until the user edits and approves the message.
- Never run `npm run cv:pdf` automatically. It and `npm run propuesta` belong to the separate online workflow. For local applications use only `npm run cv:local`.
- Edit only the exact file path printed by `npm run cv:local -- draft` (`Created <path>`); never commit real drafts. Never run local rendering automatically; the user must approve the draft first. Never send `/para/` links: those pages are unlisted (noindex, no public links), not private.

## Decision Gates

| Condition | Action |
|---|---|
| User gives only a URL (no pasted posting) | Stop; ask the user to paste the job posting text. |
| Company or role is missing from the posting | Ask one focused question before creating a draft. |
| Requirements lack evidence in portfolio data | List every gap under Uncovered Requirements for the user to decide; never fabricate or imply coverage. |
| Posting language is English | Keep draft message in neutral Spanish by default (matches `/para/[slug]` page chrome); write draft in English only if the user explicitly asks. |
| User asks for online workflow | Explain it is separate; do not publish or sync automatically. |

## Execution Steps

1. Confirm pasted job posting text is present (apply URL gate otherwise).
2. Read live non-draft projects in `src/content/projects/*.md` and `src/data/{skills,experience,education,certifications,profile}.ts`.
3. Extract posting requirements: required stack/tools, seniority/years, core responsibilities, and domain/nice-to-haves.
4. Map each requirement to verifiable evidence in portfolio files; collect requirements with zero backing evidence into `Uncovered Requirements`.
5. Order non-draft project IDs by relevance/evidence (at least 1, no duplicates) and order exact `SKILLS[].name` categories from `src/data/skills.ts` so requested stack appears first (no duplicates).
6. Run `npm run cv:local -- draft "<Company>" "<Role>"` and capture the printed file path (`Created <path>`).
7. Edit that created file: set ordered `projects` and `skills` in frontmatter, and replace the placeholder body with a concise, factual draft message starting with `[BORRADOR — REEMPLAZAR o editar y quitar esta línea antes de generar el PDF]`.
8. Return the Output Contract report; do not run `npm run cv:pdf` or render the local PDF.

## Output Contract

Return:
- Created local file path and the public portfolio URL (never a `/para/` URL).
- Requirement-to-evidence mapping from portfolio files.
- Ordered `projects` and `skills` written to frontmatter.
- `Uncovered Requirements` list for user decision.
- Manual next steps: edit and approve the draft, remove the `BORRADOR — REEMPLAZAR` line, and run `npm run cv:local -- render <slug>`. Share only the resulting local PDF.

## References

- `references/proposal-format.md` — proposal frontmatter schema, validation constraints, live portfolio data paths, private repo resolution, and draft template.
