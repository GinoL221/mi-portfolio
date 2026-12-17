import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";

const home = readFileSync("dist/index.html", "utf8");
const caseStudy = readFileSync("dist/projects/dental-clinic/index.html", "utf8");
const mundoCaseStudy = readFileSync("dist/projects/mundo-3d/index.html", "utf8");
const claraCaseStudy = readFileSync("dist/projects/clara/index.html", "utf8");
const missing = readFileSync("dist/404.html", "utf8");
const featured = home.match(/<aside\b[^>]*aria-label="Proyecto destacado"[\s\S]*?<\/aside>/)?.[0];
const articles = [...home.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(([article]) => article);
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("header navigation links the five sections and has no theme control", () => {
  const nav = home.match(/<nav\b[^>]*aria-label="Secciones"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav);
  const hrefs = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(([, href]) => href);
  assert.deepEqual(hrefs, ["/#proyectos", "/#experiencia", "/#formacion", "/#sobre-mi", "/#contacto"]);
  assert.doesNotMatch(home, /id="theme-toggle"/);
});

test("projects appear right after the introduction and every section is present", () => {
  const ids = [...home.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(([, id]) => id);
  assert.deepEqual(ids, ["inicio", "proyectos", "experiencia", "formacion", "sobre-mi", "contacto"]);
});

test("the featured project links to the Dental Clinic case study", () => {
  assert.ok(featured);
  assert.match(featured, /Dental Clinic/);
  assert.match(featured, /href="\/projects\/dental-clinic"/);
  assert.match(featured, /Ver caso de estudio/);
});

test("practice projects stay secondary to the case study", () => {
  const secondary = home.split('aria-label="Otros proyectos"')[1];
  assert.ok(secondary);
  assert.match(secondary, /Movies App/);
  assert.doesNotMatch(secondary, /Dental Clinic/);
});

test("the introduction greets with the name and states the role once", () => {
  const intro = home.match(/<section\b[^>]*id="inicio"[\s\S]*?<\/section>/)?.[0];
  assert.ok(intro);
  assert.match(intro, /<h1[^>]*>Hola, soy <span[^>]*>Gino<\/span><\/h1>/);
  assert.equal(intro.match(/Desarrollador Full Stack/g)?.length, 1);
  assert.doesNotMatch(intro, /Dental Clinic/);
});

test("the introduction presents the stack without unsupported specialist claims", () => {
  assert.match(home, /Desarrollador Full Stack.*Java.*Spring Boot.*React/);
  assert.doesNotMatch(home, /Especialista en Java/);
});

test("the missing page number is solid text", () => {
  assert.match(missing, /404/);
  assert.doesNotMatch(missing, /bg-clip-text|bg-gradient-to-b/);
});

test("the case study explains the product, live demo roles and security hardening", () => {
  assert.match(caseStudy, /dental-clinic\.ginolencina\.com\.ar/);
  assert.match(caseStudy, /ADMIN/);
  assert.match(caseStudy, /DENTIST/);
  assert.match(caseStudy, /PATIENT/);
  assert.match(caseStudy, /httpOnly/);
  assert.match(caseStudy, /eval\(\)/);
});

test("the featured project links to both its live demo and GitHub repository", () => {
  assert.ok(featured);
  assert.match(featured, /Demo en vivo/);
  assert.match(featured, /href="https:\/\/dental-clinic\.ginolencina\.com\.ar"/);
  assert.match(featured, /Código/);
  assert.match(featured, /href="https:\/\/github\.com\/GinoL221\/Dental-Clinic"/);
});

test("projects with distinct website links retain them", () => {
  assert.ok(articles.some((article) => /Sitio web/i.test(article)));
});

test("the Spotify project links to its existing repository", () => {
  const article = articles.find((item) => item.includes("Spotify Clone"));
  assert.ok(article);
  assert.match(article, /href="https:\/\/github\.com\/GinoL221\/Spotify-clon"/);
  assert.doesNotMatch(article, /github\.com\/GinoL221\/spotify-clone/);
});

test("Mundo-3D appears in secondary projects with case study, live demo and repo links", () => {
  const secondary = home.split('aria-label="Otros proyectos"')[1];
  assert.ok(secondary);
  assert.match(secondary, /Mundo-3D/);
  assert.match(secondary, /href="\/projects\/mundo-3d"[^>]*>Ver caso de estudio/);
  assert.match(secondary, /href="https:\/\/mundo-3d\.pages\.dev"[^>]*>Demo en vivo/);
  assert.match(secondary, /href="https:\/\/github\.com\/GinoL221\/Mundo-3D"[^>]*>Código/);
});

test("the Mundo-3D case study explains the isolated demo roles, metrics and uses neutral Spanish", () => {
  assert.match(mundoCaseStudy, /mundo-3d\.pages\.dev/);
  assert.match(mundoCaseStudy, /comprador/);
  assert.match(mundoCaseStudy, /taller/);
  assert.match(mundoCaseStudy, /administrador/);
  assert.match(mundoCaseStudy, /Aisladas/);
  assert.doesNotMatch(home + mundoCaseStudy, /\b(entrás|probás)\b/i);
});

test("Clara appears in secondary projects before Mundo-3D with case study, live demo and repo links", () => {
  const secondary = home.split('aria-label="Otros proyectos"')[1];
  assert.ok(secondary);
  assert.ok(secondary.indexOf("Clara") < secondary.indexOf("Mundo-3D"));
  assert.match(secondary, /href="\/projects\/clara"[^>]*>Ver caso de estudio/);
  assert.match(secondary, /href="https:\/\/d1azp2zk5c2nay\.cloudfront\.net"[^>]*>Demo en vivo/);
  assert.match(secondary, /href="https:\/\/github\.com\/GinoL221\/clara-aws-hackathon"[^>]*>Código/);
});

test("the Clara case study explains the hackathon, the AWS stack, the blind evaluation and uses neutral Spanish", () => {
  assert.match(claraCaseStudy, /Hackathon AWS/);
  assert.match(claraCaseStudy, /Bedrock/);
  assert.match(claraCaseStudy, /Lambda/);
  assert.match(claraCaseStudy, /20\/20/);
  assert.match(claraCaseStudy, /2\/12/);
  assert.match(claraCaseStudy, /Limitaciones/);
  assert.doesNotMatch(home + claraCaseStudy, /\b(entrás|probás|pegás|subís)\b/i);
});

test("the Clara card shows the home screen and its case study adds a captioned gallery", () => {
  const card = articles.find((article) => article.includes("Clara"));
  assert.ok(card);
  assert.match(card, /clara-inicio\.[^"]*webp/);
  assert.doesNotMatch(card, /clara-resultado|clara-movil/);
  assert.match(claraCaseStudy, /<figcaption[^>]*>Primero el nivel de riesgo, después qué hacer\.<\/figcaption>/);
  assert.match(claraCaseStudy, /<figcaption[^>]*>En un celular de 360 px, la jerarquía se mantiene\.<\/figcaption>/);
  assert.doesNotMatch(mundoCaseStudy, /aria-label="Capturas"/);
});

test("the hero links to the downloadable CV", () => {
  const intro = home.match(/<section\b[^>]*id="inicio"[\s\S]*?<\/section>/)?.[0];
  assert.ok(intro);
  const link = [...intro.matchAll(/<a\b[^>]*>Descargar CV<\/a>/g)].map(([element]) => element);
  assert.equal(link.length, 1);
  assert.match(link[0], /class="[^"]*\bbtn\b/);
  assert.match(link[0], /href="\/cv-gino-lencina\.pdf"/);
  assert.match(link[0], /\sdownload(?:\s*=\s*"[^"]*")?(?=[\s>])/);
});

test("/cv renders profile, experience, education, certifications and case studies from the data", async () => {
  const { PROFILE } = await import("../src/data/profile.ts");
  const { EXPERIENCE } = await import("../src/data/experience.ts");
  const { EDUCATION } = await import("../src/data/education.ts");
  const { CORE_CERTIFICATIONS, AI_CERTIFICATIONS } = await import("../src/data/certifications.ts");
  const cv = readFileSync("dist/cv/index.html", "utf8");
  const main = cv.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0]?.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  assert.ok(main);
  assert.match(main, new RegExp(escapeRegExp(PROFILE.name)));
  assert.match(main, new RegExp(escapeRegExp(PROFILE.role)));
  assert.match(main, new RegExp(escapeRegExp(PROFILE.availability)));
  assert.match(main, new RegExp(escapeRegExp(PROFILE.location.locality)));
  assert.match(main, new RegExp(escapeRegExp(PROFILE.email)));
  assert.match(main, new RegExp(escapeRegExp(PROFILE.github.href)));
  assert.match(main, new RegExp(escapeRegExp(PROFILE.linkedin.href)));
  for (const entry of EXPERIENCE) {
    assert.match(main, new RegExp(escapeRegExp(entry.title)));
    assert.match(main, new RegExp(escapeRegExp(entry.company)));
    assert.match(main, new RegExp(escapeRegExp(entry.date)));
    assert.match(main, new RegExp(escapeRegExp(entry.description.slice(0, 40))));
  }
  for (const entry of EDUCATION) {
    assert.match(main, new RegExp(escapeRegExp(entry.degree)));
    assert.match(main, new RegExp(escapeRegExp(entry.institution)));
    assert.match(main, new RegExp(escapeRegExp(entry.period)));
    if (entry.note) assert.match(main, new RegExp(escapeRegExp(entry.note)));
  }
  for (const item of [...CORE_CERTIFICATIONS, ...AI_CERTIFICATIONS]) {
    assert.match(main, new RegExp(escapeRegExp(item.name)));
  }
  for (const title of ["Dental Clinic", "Clara", "Mundo-3D"]) {
    assert.match(main, new RegExp(title));
  }
  assert.doesNotMatch(main, /TuHospedaje|Movies App|Spotify Clone|Mercado Liebre/);
  assert.doesNotMatch(main, /tel:|\+54\b/);
  assert.doesNotMatch(main, /\b(tenés|podés|hacés|mirá|entrás|probás)\b/i);
});

test("/cv is noindex and absent from the sitemap", () => {
  const cv = readFileSync("dist/cv/index.html", "utf8");
  assert.match(cv, /<meta\b[^>]*name="robots"[^>]*content="noindex"/);
  const sitemap = readFileSync("dist/sitemap-0.xml", "utf8");
  assert.doesNotMatch(sitemap, /\/cv\/?</);
});

test("the staleness guard names npm run cv:pdf when the PDF text hash differs", async () => {
  const { assertCvTextFresh } = await import("../scripts/cv-text.mjs");
  assert.throws(() => assertCvTextFresh("stale-hash", "fresh-hash"), /npm run cv:pdf/);
});

test("a fresh CV PDF matches the normalized text of /cv", async () => {
  const { hashCvMain, assertCvTextFresh } = await import("../scripts/cv-text.mjs");
  const cv = readFileSync("dist/cv/index.html", "utf8");
  const manifest = JSON.parse(readFileSync("public/cv-gino-lencina.pdf.json", "utf8"));
  assert.equal(manifest.source, "/cv");
  assertCvTextFresh(hashCvMain(cv), manifest.textSha256);
});

test("buildCv honors a custom project selection and order", async () => {
  const { buildCv } = await import("../src/lib/cv.ts");
  const projects = [
    { id: "late", title: "Late", description: "Later case study", tagline: "Late tagline", link: "https://late.example", github: "https://github.com/example/late", order: 3, tags: ["react"] },
    { id: "early", title: "Early", description: "Earlier case study", tagline: "Early tagline", link: "https://early.example", github: "https://github.com/example/early", order: 1, tags: ["java"] },
    { id: "practice", title: "Practice", description: "No tagline", link: "https://practice.example", github: "https://github.com/example/practice", order: 2, tags: [] },
    { id: "hidden", title: "Hidden", description: "Draft", tagline: "Hidden tagline", link: "https://hidden.example", github: "https://github.com/example/hidden", order: 0, draft: true, tags: [] },
  ];
  const custom = buildCv({ projects, projectIds: ["practice", "late", "missing"], skillCategoryOrder: ["Testing", "Backend", "Unknown"] });
  assert.deepEqual(custom.projects.map((project) => project.title), ["Practice", "Late"]);
  assert.deepEqual(custom.skills.slice(0, 2).map((group) => group.name), ["Testing", "Backend"]);
  assert.equal(custom.skills.length, 5);
  const defaults = buildCv({ projects });
  assert.deepEqual(defaults.projects.map((project) => project.id), ["early", "late"]);
  assert.equal(defaults.profile.email.length > 0, true);
  assert.equal(defaults.experience.length, 1);
  assert.equal(defaults.education.length, 2);
});

test("the CV PDF text stream starts with the name before Sobre mí", () => {
  const text = execFileSync("pdftotext", ["-raw", "public/cv-gino-lencina.pdf", "-"], { encoding: "utf8" });
  const words = text.replace(/\s+/g, " ").trim();
  assert.match(words, /^Gino Lencina\b/);
  assert.equal(words.split("Gino Lencina").length - 1, 3, "the name appears in the heading, the about text and the page-2 running head");
  assert.ok(words.indexOf("Gino Lencina") < words.indexOf("Sobre mí"));
  const lastName = words.lastIndexOf("Gino Lencina");
  assert.ok(lastName > words.indexOf("Mundo-3D"), "the running head comes after the Proyectos content, at the start of page 2");
  assert.ok(lastName < words.indexOf("Formación"), "the running head comes before the page-2 sections");
  assert.equal(words.split("ginolencina@gmail.com").length - 1, 2, "the email appears in the contact list and the page-2 running head");
});

test("the CV PDF text keeps every skill category and skill name separated by spaces", async () => {
  const { SKILLS } = await import("../src/data/skills.ts");
  const text = execFileSync("pdftotext", ["-raw", "public/cv-gino-lencina.pdf", "-"], { encoding: "utf8" });
  const words = text.replace(/\s+/g, " ");
  for (const category of SKILLS) {
    assert.ok(words.includes(category.name), `category "${category.name}" extracted verbatim`);
    const joined = category.skills.map((skill) => skill.name).join(", ");
    assert.ok(words.includes(joined), `skills "${joined}" extracted joined by ", "`);
    for (const skill of category.skills) assert.ok(words.includes(skill.name), `skill "${skill.name}" extracted verbatim`);
  }
});

test("the CV lists skills with identity, then projects right after experience, before education and certifications", () => {
  const cvHtml = readFileSync("dist/cv/index.html", "utf8");
  const headings = [...cvHtml.matchAll(/<h2\b[^>]*>([^<]+)<\/h2>/g)].map(([, text]) => text.trim());
  assert.deepEqual(headings, ["Habilidades", "Sobre mí", "Experiencia", "Proyectos", "Formación", "Certificaciones"]);
});

const EJEMPLO = "ejemplo";
const mainOf = (html) => html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
const proposalSlugs = () => readdirSync("src/content/proposals").filter((file) => file.endsWith(".md")).map((file) => file.replace(/\.md$/, ""));
const walkHtml = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  if (entry.isDirectory()) return entry.name === "para" && dir === "dist" ? [] : walkHtml(path);
  return /\.(html|xml|txt)$/.test(entry.name) ? [path] : [];
});

test("the example proposal page greets the company and shows message, role, projects, skills and its CV link", () => {
  const page = readFileSync(`dist/para/${EJEMPLO}/index.html`, "utf8");
  const main = mainOf(page);
  assert.ok(main);
  assert.match(main, /<h1[^>]*>Hola, equipo de (?:<span[^>]*>)?Empresa Ejemplo(?:<\/span>)?<\/h1>/);
  const raw = readFileSync(`src/content/proposals/${EJEMPLO}.md`, "utf8");
  const body = raw.split(/^---$/m)[2].trim();
  assert.ok(body.length > 0);
  assert.ok(main.includes(body.split("\n")[0].trim()), "the proposal message is rendered");
  assert.match(main, /Desarrollador Full Stack \(ejemplo\)/);
  const clara = main.indexOf('href="/projects/clara"');
  const dental = main.indexOf('href="/projects/dental-clinic"');
  assert.ok(clara > -1 && dental > clara, "selected projects follow the frontmatter order");
  assert.equal(main.includes("/projects/mundo-3d"), false, "unselected projects are absent");
  assert.equal(main.includes("Movies App"), false);
  const stack = main.match(/<section\b[^>]*id="stack"[\s\S]*?<\/section>/)?.[0];
  assert.ok(stack);
  const categories = [...stack.matchAll(/<h4\b[^>]*>([^<]+)<\/h4>/g)].map(([, name]) => name);
  assert.deepEqual(categories.slice(0, 2), ["Frontend", "Backend"]);
  const link = [...main.matchAll(/<a\b[^>]*>Descargar CV para este puesto<\/a>/g)].map(([element]) => element);
  assert.equal(link.length, 1);
  assert.match(link[0], new RegExp(`href="/para/${EJEMPLO}/cv-gino-lencina\\.pdf"`));
  assert.ok(existsSync(`public/para/${EJEMPLO}/cv-gino-lencina.pdf`));
  assert.doesNotMatch(main, /\b(tenés|podés|hacés|mirá|entrás|probás)\b/i);
});

test("proposal pages are noindex and absent from the sitemap", () => {
  for (const path of [`dist/para/${EJEMPLO}/index.html`, `dist/para/${EJEMPLO}/cv/index.html`]) {
    assert.match(readFileSync(path, "utf8"), /<meta\b[^>]*name="robots"[^>]*content="noindex"/);
  }
  const sitemaps = readdirSync("dist").filter((file) => /^sitemap.*\.xml$/.test(file));
  assert.ok(sitemaps.length > 0);
  for (const file of sitemaps) assert.doesNotMatch(readFileSync(join("dist", file), "utf8"), /\/para\b/);
});

test("no public page links to /para/", () => {
  const files = walkHtml("dist");
  assert.ok(files.length > 5);
  for (const file of files) assert.doesNotMatch(readFileSync(file, "utf8"), /\/para\//, `${file} mentions /para/`);
  assert.doesNotMatch(readFileSync("public/llms.txt", "utf8"), /\/para\//);
});

test("the tailored CV lists the proposal projects and skills in the proposal order", () => {
  const main = mainOf(readFileSync(`dist/para/${EJEMPLO}/cv/index.html`, "utf8"));
  assert.ok(main);
  const titles = [...main.matchAll(/<article\b[^>]*class="cv-project"[\s\S]*?<h3\b[^>]*>([^<]+)<\/h3>/g)].map(([, title]) => title);
  assert.equal(titles.length, 2);
  assert.match(titles[0], /^Clara/);
  assert.match(titles[1], /^Dental Clinic/);
  assert.equal(main.includes("Mundo-3D"), false);
  const skillHeads = [...main.matchAll(/<div\b[^>]*class="cv-skill"[^>]*>\s*<h3\b[^>]*>([^<]+)<\/h3>/g)].map(([, name]) => name);
  assert.deepEqual(skillHeads.slice(0, 2), ["Frontend", "Backend"]);
});

test("validateProposal rejects unknown or draft projects and unknown skill categories with a clear message", async () => {
  const { validateProposal } = await import("../src/lib/proposals.ts");
  const projects = [{ id: "clara", draft: false }, { id: "wip", draft: true }];
  const skills = ["Backend", "Frontend"];
  const ok = { id: "k7x2q9", company: "A", role: "B", projects: ["clara"], skills: ["Frontend"] };
  assert.doesNotThrow(() => validateProposal(ok, projects, skills));
  assert.throws(() => validateProposal({ ...ok, projects: ["clara", "nope"] }, projects, skills), /k7x2q9.*nope.*proyecto/s);
  assert.throws(() => validateProposal({ ...ok, projects: ["wip"] }, projects, skills), /wip.*borrador/s);
  assert.throws(() => validateProposal({ ...ok, skills: ["Nada"] }, projects, skills), /k7x2q9.*Nada.*Backend, Frontend/s);
});

test("validateProposal rejects a message that still contains the REEMPLAZAR placeholder", async () => {
  const { validateProposal } = await import("../src/lib/proposals.ts");
  const projects = [{ id: "clara", draft: false }];
  const ok = { id: "k7x2q9", company: "A", role: "B", projects: ["clara"], body: "Mi mensaje para este puesto." };
  assert.doesNotThrow(() => validateProposal(ok, projects, []));
  assert.throws(
    () => validateProposal({ ...ok, body: "REEMPLAZAR: escribe aquí tu mensaje para este puesto y corre npm run cv:pdf." }, projects, []),
    /k7x2q9.*REEMPLAZAR/s,
  );
  assert.throws(() => validateProposal({ ...ok, body: "   " }, projects, []), /k7x2q9.*mensaje/s);
});

test("npm run propuesta creates a proposal file with a base36 slug and today's date", () => {
  const dir = mkdtempSync(join(tmpdir(), "propuesta-"));
  try {
    const run = spawnSync(process.execPath, ["scripts/propuesta.mjs", "Acme SA", "Backend Dev"], { encoding: "utf8", env: { ...process.env, PROPOSALS_DIR: dir } });
    assert.equal(run.status, 0, run.stderr);
    const files = readdirSync(dir);
    assert.equal(files.length, 1);
    const slug = files[0].replace(/\.md$/, "");
    assert.match(slug, /^[a-z0-9]{6}$/);
    assert.match(run.stdout, new RegExp(`/para/${slug}\\b`));
    assert.match(run.stdout, /npm run cv:pdf/);
    const raw = readFileSync(join(dir, files[0]), "utf8");
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    assert.match(raw, /^company: "Acme SA"$/m);
    assert.match(raw, /^role: "Backend Dev"$/m);
    assert.match(raw, new RegExp(`^date: ${today}$`, "m"));
    assert.match(raw, /^projects:\n {2}- dental-clinic\n {2}- clara\n {2}- mundo-3d\n/m);
    assert.doesNotMatch(raw, /movies-app|tuhospedaje/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("npm run propuesta without a company fails with a clear message and writes nothing", () => {
  const dir = mkdtempSync(join(tmpdir(), "propuesta-"));
  try {
    for (const args of [[], ["   "]]) {
      const run = spawnSync(process.execPath, ["scripts/propuesta.mjs", ...args], { encoding: "utf8", env: { ...process.env, PROPOSALS_DIR: dir } });
      assert.notEqual(run.status, 0);
      assert.match(run.stderr, /empresa/i);
      assert.match(run.stderr, /npm run propuesta/);
      assert.deepEqual(readdirSync(dir), []);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("every proposal PDF is fresh against its tailored CV, and the stale message names npm run cv:pdf", async () => {
  const { hashCvMain, assertCvTextFresh } = await import("../scripts/cv-text.mjs");
  const slugs = proposalSlugs();
  assert.ok(slugs.includes(EJEMPLO));
  for (const slug of slugs) {
    assert.ok(existsSync(`public/para/${slug}/cv-gino-lencina.pdf`), `PDF for ${slug} exists`);
    const manifest = JSON.parse(readFileSync(`public/para/${slug}/cv-gino-lencina.pdf.json`, "utf8"));
    assert.equal(manifest.source, `/para/${slug}/cv`);
    assert.throws(() => assertCvTextFresh("a", manifest.textSha256), /npm run cv:pdf/);
    assertCvTextFresh(hashCvMain(readFileSync(`dist/para/${slug}/cv/index.html`, "utf8")), manifest.textSha256);
  }
});

test("every public/para/<slug>/ directory has a matching proposal file", () => {
  const slugs = proposalSlugs();
  const orphans = readdirSync("public/para", { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !slugs.includes(entry.name))
    .map((entry) => entry.name);
  assert.deepEqual(orphans, [], `PDFs huérfanos sin propuesta: ${orphans.join(", ")}. Corre npm run cv:pdf para limpiarlos.`);
});

test("the built site tells crawlers not to index /para/* PDFs through a _headers rule", () => {
  const headers = readFileSync("dist/_headers", "utf8");
  assert.match(headers, /^\/para\/\*\n\s+X-Robots-Tag: noindex, nofollow$/m);
});

test("validateProposal rejects duplicate project ids and duplicate skill categories naming the proposal and the duplicate", async () => {
  const { validateProposal } = await import("../src/lib/proposals.ts");
  const projects = [{ id: "clara", draft: false }, { id: "mundo-3d", draft: false }];
  const skills = ["Backend", "Frontend"];
  const ok = { id: "k7x2q9", company: "A", role: "B", projects: ["clara", "mundo-3d"], skills: ["Frontend"] };
  assert.doesNotThrow(() => validateProposal(ok, projects, skills));
  assert.throws(() => validateProposal({ ...ok, projects: ["clara", "mundo-3d", "clara"] }, projects, skills), /k7x2q9.*"clara".*repetido/s);
  assert.throws(() => validateProposal({ ...ok, skills: ["Frontend", "Backend", "Frontend"] }, projects, skills), /k7x2q9.*"Frontend".*repetida/s);
});

test("validateProposal rejects an empty projects list with a clear message", async () => {
  const { validateProposal } = await import("../src/lib/proposals.ts");
  const ok = { id: "k7x2q9", company: "A", role: "B", projects: ["clara"] };
  assert.doesNotThrow(() => validateProposal(ok, [{ id: "clara" }], []));
  assert.throws(() => validateProposal({ ...ok, projects: [] }, [{ id: "clara" }], []), /k7x2q9.*al menos un proyecto/s);
});

test("npm run propuesta writes projects: [] when there are no case-study projects to prefill", () => {
  const dir = mkdtempSync(join(tmpdir(), "propuesta-"));
  const projectsDir = mkdtempSync(join(tmpdir(), "propuesta-projects-"));
  try {
    const run = spawnSync(process.execPath, ["scripts/propuesta.mjs", "Acme SA"], { encoding: "utf8", env: { ...process.env, PROPOSALS_DIR: dir, PROJECTS_DIR: projectsDir } });
    assert.equal(run.status, 0, run.stderr);
    const raw = readFileSync(join(dir, readdirSync(dir)[0]), "utf8");
    assert.match(raw, /^projects: \[\]$/m);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(projectsDir, { recursive: true, force: true });
  }
});
