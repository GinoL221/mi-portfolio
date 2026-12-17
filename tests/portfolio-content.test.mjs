import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
