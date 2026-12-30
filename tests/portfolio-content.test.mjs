import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const home = readFileSync("dist/index.html", "utf8");
const caseStudy = readFileSync("dist/projects/dental-clinic/index.html", "utf8");
const mundoCaseStudy = readFileSync("dist/projects/mundo-3d/index.html", "utf8");
const claraCaseStudy = readFileSync("dist/projects/clara/index.html", "utf8");
const cineRadarCaseStudy = readFileSync("dist/projects/cineradar/index.html", "utf8");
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

test("Digital House lists the completed course within Certified Tech Developer", () => {
  const course = articles.find((article) => article.includes("Professional Developer"));
  assert.ok(course);
  assert.match(course, /2025 – 2026/);
  assert.match(course, /Digital House · Certified Tech Developer/);
  assert.match(course, /Finalizado · 202 horas/);
  assert.doesNotMatch(course, /Sin completar/);
});

test("the Professional Developer certificate is accessible as a PDF", () => {
  const course = articles.find((article) => article.includes("Professional Developer"));
  assert.ok(course?.includes('href="/professional-developer.pdf"'));
  assert.match(course, /Ver certificado \(PDF\)/);
  assert.equal(readFileSync("dist/professional-developer.pdf").subarray(0, 5).toString(), "%PDF-");
});

test("the React Developer certificate replaces React.js and is accessible as a PDF", () => {
  const formacion = home.match(/<section\b[^>]*id="formacion"[\s\S]*?<\/section>\s*<section\b[^>]*id="sobre-mi"/)?.[0];
  assert.ok(formacion);
  assert.match(formacion, /React Developer/);
  assert.match(formacion, /Digital House · 118 horas/);
  assert.match(formacion, /Dic 2026/);
  assert.match(formacion, /href="\/react-developer\.pdf"/);
  assert.doesNotMatch(formacion, /<strong>React\.js<\/strong>/);
  assert.equal(readFileSync("dist/react-developer.pdf").subarray(0, 5).toString(), "%PDF-");
});

test("the Patrones de Diseño + Testing certificate is accessible as a PDF", () => {
  const formacion = home.match(/<section\b[^>]*id="formacion"[\s\S]*?<\/section>\s*<section\b[^>]*id="sobre-mi"/)?.[0];
  assert.ok(formacion);
  assert.match(formacion, /Patrones de Diseño \+ Testing/);
  assert.match(formacion, /href="\/patrones-diseno-testing\.pdf"/);
  assert.equal(readFileSync("dist/patrones-diseno-testing.pdf").subarray(0, 5).toString(), "%PDF-");
});

test("all verified Digital House and Código Facilito certificates include their PDFs, hours, dates and priority order", () => {
  const formacion = home.match(/<section\b[^>]*id="formacion"[\s\S]*?<\/section>\s*<section\b[^>]*id="sobre-mi"/)?.[0];
  assert.ok(formacion);
  for (const [label, file] of [
    ["Programación Web Full Stack", "programacion-web-full-stack.pdf"],
    ["DevOps Engineer", "devops-engineer.pdf"],
    ["Bootcamp Fundamentos de AWS", "bootcamp-fundamentos-aws.pdf"],
    ["Web Designer", "web-designer.pdf"],
    ["Bootcamp GitHub Agentic AI Developer", "bootcamp-github-agentic-ai.pdf"],
  ]) {
    assert.ok(formacion.includes(label), `expected ${label} in Formación`);
    assert.ok(formacion.includes(`href="/${file}"`), `expected link to /${file}`);
    assert.equal(readFileSync(`dist/${file}`).subarray(0, 5).toString(), "%PDF-", `${file} should be a PDF`);
  }
  assert.match(formacion, /Digital House · 450 horas/);
  assert.match(formacion, /Digital House · 55 horas/);
  assert.match(formacion, /Digital House · 50 horas/);
  assert.match(formacion, /Mar 2025/);
  assert.doesNotMatch(formacion, /Nov 2024/);
  assert.ok(formacion.indexOf("Bootcamp Fundamentos de AWS") < formacion.indexOf("Web Designer"), "AWS ranks above Web Designer");
  assert.ok(formacion.indexOf("Bootcamp GitHub Agentic AI Developer") < formacion.indexOf("Claude 101"), "GitHub Agentic AI leads IA group");
});

test("the featured project links to the TuHospedaje case study", () => {
  assert.ok(featured);
  assert.match(featured, /<h3[^>]*>TuHospedaje<\/h3>/);
  assert.match(featured, /alt="Captura de TuHospedaje/);
  assert.match(featured, /href="\/projects\/tuhospedaje"/);
  assert.match(featured, /Ver caso de estudio/);
});

test("practice projects stay secondary to the case study", () => {
  const secondary = home.split('aria-label="Otros proyectos"')[1];
  assert.ok(secondary);
  assert.match(secondary, /CineRadar/);
  assert.doesNotMatch(secondary, /TuHospedaje/);
});

test("the introduction greets with the name and states the role once", () => {
  const intro = home.match(/<section\b[^>]*id="inicio"[\s\S]*?<\/section>/)?.[0];
  assert.ok(intro);
  assert.match(intro, /<h1[^>]*>Hola, soy <span[^>]*>Gino<\/span><\/h1>/);
  assert.equal(intro.match(/Desarrollador de software orientado a producto/g)?.length, 1);
  assert.doesNotMatch(intro, /TuHospedaje|Dental Clinic/);
});

test("the introduction presents the product-oriented positioning without unsupported specialist claims", () => {
  assert.match(home, /Desarrollador de software orientado a producto/);
  assert.doesNotMatch(home, /Especialista en Java|Desarrollador Full Stack — Java/);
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

test("the Dental Clinic case study includes the interactive SVG architecture diagram, decision table and 10x scaling notes", () => {
  const diagramPath = "dist/diagrams/dental-clinic-arquitectura.svg";
  assert.ok(existsSync(diagramPath), "expected built Dental Clinic architecture SVG diagram");
  const svg = readFileSync(diagramPath, "utf8");
  assert.match(svg, /^<svg\b/);
  assert.match(svg, /SvelteKit 3 BFF/);
  assert.match(svg, /Spring Boot 4\.1/);
  assert.match(svg, /MySQL \+ Flyway/);
  assert.doesNotMatch(svg, /class="kicker"/);
  assert.match(caseStudy, /src="\/diagrams\/dental-clinic-arquitectura\.svg"/);
  assert.match(caseStudy, /id="diagram-svg-template"/);
  assert.match(caseStudy, /id="diagram-data"/);
  assert.match(caseStudy, /Decisiones técnicas y tradeoffs/);
  assert.match(caseStudy, /<th>Decisión<\/th>/);
  assert.match(caseStudy, /<th>Tradeoff aceptado<\/th>/);
  assert.match(caseStudy, /Qué cambiaría si creciera 10x/);
  assert.match(caseStudy, /SvelteKit 3/);
  assert.match(caseStudy, /X-BFF-Auth/);
  assert.match(caseStudy, /grilla común/i);
});

test("the featured project links to both its live demo and GitHub repository", () => {
  assert.ok(featured);
  assert.match(featured, /Demo en vivo/);
  assert.match(featured, /href="https:\/\/tuhospedaje\.ginolencina\.com\.ar"/);
  assert.match(featured, /Código/);
  assert.match(featured, /href="https:\/\/github\.com\/GinoL221\/TuHospedaje"/);
});

test("every secondary project links its case study, live demo and code, starting with Dental Clinic", () => {
  const secondary = home.split('aria-label="Otros proyectos"')[1]?.split("</section>")[0];
  assert.ok(secondary);
  const cards = [...secondary.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(([article]) => article);
  assert.equal(cards.length, 4);
  for (const card of cards) {
    assert.match(card, /Ver caso de estudio/);
    assert.match(card, /Demo en vivo/);
    assert.match(card, /Código/);
  }
  assert.match(cards[0], /href="\/projects\/dental-clinic"[^>]*>Ver caso de estudio/);
  assert.match(cards[0], /href="https:\/\/dental-clinic\.ginolencina\.com\.ar"[^>]*>Demo en vivo/);
});

test("the TuHospedaje case study explains concurrency, the shared public demo, the gallery and uses neutral Spanish", () => {
  const page = readFileSync("dist/projects/tuhospedaje/index.html", "utf8");
  assert.match(page, /FOR UPDATE/);
  assert.match(page, /Limitaciones/);
  assert.match(page, /href="https:\/\/tuhospedaje\.ginolencina\.com\.ar"[^>]*>Demo en vivo</);
  assert.match(page, /Las dos cuentas son compartidas/);
  assert.match(page, /No ingreses datos personales reales/);
  assert.doesNotMatch(page, /No tiene una demo pública|Local con Docker/);
  for (const caption of [
    "Resultados por ciudad, con precio por noche y opiniones.",
    "Calendario de dos meses para elegir la estadía.",
    "Historial del huésped, con la opción de cancelar una reserva futura.",
    "Panel de escritorio para administrar el catálogo y las reservas.",
  ]) {
    assert.match(page, new RegExp(`<figcaption[^>]*>${escapeRegExp(caption)}</figcaption>`));
  }
  assert.doesNotMatch(home + page, /\b(tenés|podés|hacés|mirá|entrás|probás|querés|pegás|subís)\b/i);
});

test("the TuHospedaje case study includes the SVG architecture diagram, scaling tradeoffs and updated demo limits", () => {
  const page = readFileSync("dist/projects/tuhospedaje/index.html", "utf8");
  assert.ok(existsSync("dist/diagrams/tuhospedaje-arquitectura.svg"));
  assert.doesNotMatch(readFileSync("dist/diagrams/tuhospedaje-arquitectura.svg", "utf8"), /class="kicker"/);
  assert.match(page, /<figure\b[^>]*class="architecture-diagram"/);
  assert.match(page, /src="\/diagrams\/tuhospedaje-arquitectura\.svg"/);
  assert.match(page, /<dialog\b[^>]*class="diagram-dialog"[^>]*closedby="any"/);
  assert.match(page, /id="diagram-svg-template"/);
  assert.match(page, /id="diagram-data"/);
  assert.doesNotMatch(page, /href="\/diagrams\/tuhospedaje-arquitectura\.svg"/);
  assert.match(page, /<h2\b[^>]*>Arquitectura<\/h2>/);
  assert.match(page, /<th\b[^>]*>Por qué se eligió<\/th>/);
  assert.match(page, /<th\b[^>]*>Tradeoff aceptado<\/th>/);
  assert.match(page, /<h2\b[^>]*>Qué cambiaría si creciera 10x<\/h2>/);
  assert.match(page, /401/);
  assert.match(page, /SKIP LOCKED/);
  assert.match(page, /20 cambios/);
  assert.match(page, /05:00 ART/);
  assert.match(page, /subida de imágenes/);
  assert.match(page, /952/);
  assert.match(page, /1179/);
  assert.match(page, /313/);
});

test("the portfolio replaces Movies App with CineRadar and omits Spotify Clone and Mercado Liebre", () => {
  assert.doesNotMatch(home, /Movies App|Spotify Clone|Spotify-clon|Mercado Liebre|Mercado_Liebre/i);
  const cineradar = articles.find((item) => item.includes("CineRadar"));
  assert.ok(cineradar);
  assert.match(cineradar, /href="\/projects\/cineradar"[^>]*>Ver caso de estudio/);
  assert.match(cineradar, /href="https:\/\/peliradar\.netlify\.app\/"[^>]*>Demo en vivo/);
  assert.match(cineradar, /href="https:\/\/github\.com\/GinoL221\/Buscador_Peliculas"[^>]*>Código/);
});

test("the CineRadar case study explains TMDB, quick view, watch providers, local collection and uses neutral Spanish", () => {
  assert.match(cineRadarCaseStudy, /TMDB/);
  assert.match(cineRadarCaseStudy, /vista rápida/i);
  assert.match(cineRadarCaseStudy, /watch\/providers/);
  assert.match(cineRadarCaseStudy, /disponibilidad por país/i);
  assert.match(cineRadarCaseStudy, /localStorage/);
  assert.match(cineRadarCaseStudy, /33/);
  assert.match(cineRadarCaseStudy, /Limitaciones/);
  assert.match(cineRadarCaseStudy, /<figcaption[^>]*>Comparar una película sin perder el scroll ni los filtros del catálogo\.<\/figcaption>/);
  assert.match(cineRadarCaseStudy, /<figcaption[^>]*>Ficha completa con reparto, recomendaciones y disponibilidad por país\.<\/figcaption>/);
  assert.match(cineRadarCaseStudy, /<figcaption[^>]*>Colección local con reglas claras, listas personalizadas y respaldo en JSON\.<\/figcaption>/);
  assert.doesNotMatch(home + cineRadarCaseStudy, /\b(tenés|podés|hacés|mirá|entrás|probás|querés|pegás|subís)\b/i);
});

test("the CineRadar case study includes the interactive SVG architecture diagram, decision table and 10x scaling notes", () => {
  assert.ok(existsSync("dist/diagrams/cineradar-arquitectura.svg"));
  assert.doesNotMatch(readFileSync("dist/diagrams/cineradar-arquitectura.svg", "utf8"), /class="kicker"/);
  assert.match(cineRadarCaseStudy, /<figure\b[^>]*class="architecture-diagram"/);
  assert.match(cineRadarCaseStudy, /src="\/diagrams\/cineradar-arquitectura\.svg"/);
  assert.match(cineRadarCaseStudy, /id="diagram-svg-template"/);
  assert.match(cineRadarCaseStudy, /id="diagram-data"/);
  assert.match(cineRadarCaseStudy, /<h2\b[^>]*>Arquitectura<\/h2>/);
  assert.match(cineRadarCaseStudy, /<th\b[^>]*>Por qué se eligió<\/th>/);
  assert.match(cineRadarCaseStudy, /<th\b[^>]*>Tradeoff aceptado<\/th>/);
  assert.match(cineRadarCaseStudy, /<h2\b[^>]*>Qué cambiaría si creciera 10x<\/h2>/);
  assert.match(cineRadarCaseStudy, /AbortController/);
  assert.match(cineRadarCaseStudy, /ErrorBoundary/);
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

test("the Mundo-3D case study includes the interactive SVG architecture diagram, decision table and 10x scaling notes", () => {
  assert.ok(existsSync("dist/diagrams/mundo-3d-arquitectura.svg"));
  assert.doesNotMatch(readFileSync("dist/diagrams/mundo-3d-arquitectura.svg", "utf8"), /class="kicker"/);
  assert.match(mundoCaseStudy, /<figure\b[^>]*class="architecture-diagram"/);
  assert.match(mundoCaseStudy, /src="\/diagrams\/mundo-3d-arquitectura\.svg"/);
  assert.match(mundoCaseStudy, /id="diagram-svg-template"/);
  assert.match(mundoCaseStudy, /id="diagram-data"/);
  assert.match(mundoCaseStudy, /<h2\b[^>]*>Arquitectura<\/h2>/);
  assert.match(mundoCaseStudy, /<th\b[^>]*>Por qué se eligió<\/th>/);
  assert.match(mundoCaseStudy, /<th\b[^>]*>Tradeoff aceptado<\/th>/);
  assert.match(mundoCaseStudy, /<h2\b[^>]*>Qué cambiaría si creciera 10x<\/h2>/);
  assert.match(mundoCaseStudy, /idempotencia/i);
  assert.match(mundoCaseStudy, /Umzug/);
  assert.match(mundoCaseStudy, /architecture:check/);
  assert.doesNotMatch(home + mundoCaseStudy, /\b(tenés|podés|hacés|mirá|entrás|probás|querés|pegás|subís)\b/i);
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

test("the Clara case study includes the interactive SVG architecture diagram, tradeoffs and 10x scaling notes", () => {
  assert.ok(existsSync("dist/diagrams/clara-arquitectura.svg"));
  assert.doesNotMatch(readFileSync("dist/diagrams/clara-arquitectura.svg", "utf8"), /class="kicker"/);
  assert.match(claraCaseStudy, /<figure\b[^>]*class="architecture-diagram"/);
  assert.match(claraCaseStudy, /src="\/diagrams\/clara-arquitectura\.svg"/);
  assert.match(claraCaseStudy, /id="diagram-svg-template"/);
  assert.match(claraCaseStudy, /id="diagram-data"/);
  assert.match(claraCaseStudy, /<h2\b[^>]*>Arquitectura<\/h2>/);
  assert.match(claraCaseStudy, /<th\b[^>]*>Por qué se eligió<\/th>/);
  assert.match(claraCaseStudy, /<th\b[^>]*>Tradeoff aceptado<\/th>/);
  assert.match(claraCaseStudy, /<h2\b[^>]*>Qué cambiaría si creciera 10x<\/h2>/);
  assert.match(claraCaseStudy, /Textract/);
  assert.match(claraCaseStudy, /throttling/i);
  assert.match(claraCaseStudy, /CloudWatch/);
  assert.match(claraCaseStudy, /180\/180/);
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
  for (const title of ["Dental Clinic", "Clara", "Mundo-3D", "CineRadar", "TuHospedaje"]) {
    assert.match(main, new RegExp(title));
  }
  assert.doesNotMatch(main, /Movies App|Spotify Clone|Mercado Liebre/);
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
  assert.equal(words.split("Gino Lencina").length - 1, 2, "the name appears in the heading and the page-2 running head");
  assert.ok(words.indexOf("Gino Lencina") < words.indexOf("Sobre mí"));
  const lastName = words.lastIndexOf("Gino Lencina");
  assert.ok(lastName > words.indexOf("Clara -"), "the running head comes after the Proyectos content on page 1");
  assert.ok(lastName < words.indexOf("Mundo-3D"), "the running head opens page 2 before Mundo-3D");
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

const textOf = (html) => html
  .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ")
  .replace(/<\/(p|h\d|li|div|section|article|time|a)>/g, " ")
  .replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/\s+/g, " ").trim();
const sectionOf = (html, id) => html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[\\s\\S]*?</section>`))?.[0] ?? "";
const pdfWords = (path) => execFileSync("pdftotext", ["-raw", path, "-"], { encoding: "utf8" }).replace(/\s+/g, " ");
const ROLE = "Desarrollador de software orientado a producto";
const SUMMARY = "Me interesa entender problemas y construir aplicaciones web, desde la idea inicial hasta su implementación y despliegue.";
const APPROVED_ABOUT = "Empecé a programar con Python y Java durante mi formación universitaria. Más adelante me orienté al desarrollo web, aprendiendo JavaScript, React, Node.js y TypeScript. Con el tiempo descubrí que lo que más disfruto es construir aplicaciones completas: entender una necesidad, explorar distintas soluciones y ver cómo una idea se convierte en algo funcional. Actualmente integro herramientas de inteligencia artificial en mi proceso de desarrollo para investigar, discutir decisiones técnicas, implementar funcionalidades y validar resultados. Busco incorporarme a un equipo donde pueda aportar, aprender de otros desarrolladores y seguir creciendo tanto en la parte técnica como en la construcción de producto.";
const NEW_SKILLS = ["Python", "Linux", "AWS", "Claude Code", "Codex", "OpenCode", "Pi"];
const PDFS = ["public/cv-gino-lencina.pdf", "public/para/ejemplo/cv-gino-lencina.pdf"];

test("S2 the home leads with the product-oriented role and the approved summary, keeping contact and actions", () => {
  const intro = textOf(sectionOf(home, "inicio"));
  assert.ok(intro.includes(ROLE));
  assert.ok(intro.includes(SUMMARY));
  assert.match(home, new RegExp(`<title>[^<]*${ROLE}[^<]*</title>`));
  assert.match(home, new RegExp(`<meta[^>]*name="description"[^>]*content="[^"]*${SUMMARY.slice(0, 40)}`));
  assert.doesNotMatch(intro, /Full Stack — Java/);
  for (const needle of ["Disponible para trabajar", "Busco sumarme a un equipo de desarrollo web.", "San Miguel, Buenos Aires", "Ver proyectos", "Contactar", "Descargar CV", "ginolencina@gmail.com"]) {
    assert.ok(intro.includes(needle), `${needle} stays in the introduction`);
  }
});

test("S3 the home About section carries the approved narrative verbatim in two paragraphs", () => {
  const about = sectionOf(home, "sobre-mi");
  assert.equal((about.match(/<p\b/g) ?? []).length, 2);
  assert.ok(textOf(about).includes(APPROVED_ABOUT));
});

test("S3 the experience names independent and academic work since January 2024 with concrete contributions and no disclaimer", () => {
  const experience = textOf(sectionOf(home, "experiencia"));
  for (const needle of ["Desarrollo de proyectos independientes y académicos", "Enero 2024 - Actualidad", "turnos", "tiendas", "mensajes sospechosos", "bases de datos", "herramientas de IA"]) {
    assert.ok(experience.includes(needle), needle);
  }
  assert.doesNotMatch(experience, /Freelance|escalables|alta calidad|Proyectos propios o de formación/i);
  const titles = [...sectionOf(home, "experiencia").matchAll(/<h3\b[^>]*>([^<]+)<\/h3>\s*<p class="institution"[^>]*>([^<]+)</g)];
  assert.equal(titles.length, 1);
  assert.notEqual(titles[0][1].trim(), titles[0][2].trim(), "title and context are different texts");
  assert.ok(!experience.includes("Desarrollo de proyectos independientes y académicos Desarrollo de proyectos independientes y académicos"));
  for (const [name, text] of [["home", textOf(home)], ["llms.txt", readFileSync("public/llms.txt", "utf8")], ["cv", textOf(readFileSync("dist/cv/index.html", "utf8"))], ["cv pdf", pdfWords(PDFS[0])]]) {
    assert.doesNotMatch(text, /sin clientes|ni empleador|no es experiencia comercial/i, `${name} reads as a disclaimer`);
  }
});

test("S4 every previous skill stays and the agreed technologies and AI tools are listed without ratings", async () => {
  const { SKILLS } = await import("../src/data/skills.ts");
  assert.deepEqual(SKILLS.map((group) => group.name), ["Backend", "Frontend", "Bases de datos", "Testing", "Herramientas y metodologías"]);
  const names = SKILLS.flatMap((group) => group.skills.map((skill) => skill.name));
  for (const kept of ["Java", "Spring Boot", "Spring Security", "Node.js", "Express.js", "REST API", "JWT", "React", "JavaScript (ES6+)", "TypeScript", "HTML5", "CSS3", "Tailwind CSS", "Next.js", "Astro", "SvelteKit", "MySQL", "Flyway", "Testing Manual QA", "Playwright", "JUnit 5", "Vitest", "Git", "GitHub", "Docker", "Scrum", "Arquitectura MVC", "Arquitectura Hexagonal", "Patrones de Diseño"]) {
    assert.ok(names.includes(kept), `${kept} stays`);
  }
  const cv = textOf(mainOf(readFileSync("dist/cv/index.html", "utf8")));
  const experience = textOf(sectionOf(home, "experiencia"));
  for (const added of NEW_SKILLS) {
    assert.ok(names.includes(added), `${added} is listed`);
    assert.ok(experience.includes(added), `${added} is on the home`);
    assert.ok(cv.includes(added), `${added} is on the CV`);
  }
  assert.doesNotMatch(experience, /\b(experto|avanzado|intermedio|básico|nivel|[0-9]\/5|★)\b/i);
});

test("S5 each case lead names the problem and qualifies demo, group work and automated checks", () => {
  const dental = textOf(caseStudy);
  assert.ok(dental.includes("demo pública"));
  assert.doesNotMatch(dental, /en producción|Despliegue real|590\+/);
  assert.match(dental, /no un sistema de una clínica real|no es un sistema de una clínica real/);
  assert.match(dental, /No ingreses datos personales ni clínicos reales/);
  assert.doesNotMatch(dental, /gestiona datos reales de pacientes/);
  for (const evidence of ["RBAC", "httpOnly", "Flyway", "Caddy", "eval()", "Playwright", "JUnit 5"]) assert.ok(dental.includes(evidence), `case body keeps ${evidence}`);
  assert.match(dental, /no son una medición de cobertura/);
  const clara = textOf(claraCaseStudy);
  assert.match(clara, /axe-core/);
  assert.match(clara, /no sustituye una auditoría completa/);
  assert.match(clara, /mediciones propias/);
  const mundo = textOf(mundoCaseStudy);
  assert.match(mundo, /proyecto final en equipo/);
  assert.match(mundo, /pagos[^.]*simulados/);
  const cards = [featured, ...articles].map((card) => textOf(card));
  const tuHospedajeCard = featured.match(/<p\b[^>]*>([^<]+)<\/p>/)[1];
  assert.match(tuHospedajeCard, /buscar alojamientos/);
  const dentalCard = articles[0].match(/<p\b[^>]*>([^<]+)<\/p>/)[1];
  assert.match(dentalCard, /turnos y pacientes/);
  assert.match(dentalCard, /tres perfiles/);
  for (const card of [tuHospedajeCard, dentalCard]) {
    assert.match(card, /demo pública/i);
    assert.equal(card.split(/(?<=\.)\s+/).length, 2, "two brief sentences");
    assert.ok(card.length < 190, "brief");
    assert.doesNotMatch(card, /RBAC|JWT|Flyway|httpOnly|Caddy/, "no acronym list on the card");
  }
  assert.match(textOf(featured), /Java\s+Spring Boot\s+React\s+MariaDB\s+JWT\s+Playwright/, "tags stay");
  assert.match(textOf(articles[0]), /Java\s+Spring Boot\s+SvelteKit\s+MySQL\s+JWT/, "tags stay");
  assert.match(cards.find((card) => card.includes("Clara")), /Ayuda a decidir si un mensaje o aviso es una estafa antes de actuar/);
  assert.match(cards.find((card) => card.includes("Mundo-3D")), /Permite comprar piezas impresas en 3D/);
  const cineradar = cards.find((card) => card.includes("CineRadar"));
  assert.ok(cineradar);
  assert.match(cineradar, /Ayuda a elegir qué película ver/);
  assert.doesNotMatch(cineradar, /Movies App|personalizadas|altamente/);
});

test("S6 both CV PDFs are two readable A4 pages with the new positioning, narrative and skills", () => {
  for (const path of PDFS) {
    const info = execFileSync("pdfinfo", [path], { encoding: "utf8" });
    assert.match(info, /^Pages:\s+2$/m, path);
    assert.match(info, /Page size:.*\(A4\)/, path);
    const words = pdfWords(path);
    assert.ok(words.includes(ROLE), `${path} role`);
    assert.ok(words.includes(APPROVED_ABOUT), `${path} about`);
    assert.ok(words.includes("Desarrollo de proyectos independientes y académicos"), `${path} experience`);
    assert.doesNotMatch(words, /Freelance/, path);
    for (const added of NEW_SKILLS) assert.ok(words.includes(added), `${path} ${added}`);
  }
});

test("S6 the CV pages and PDFs keep their links and the example proposal title", () => {
  for (const path of PDFS) {
    const links = execFileSync("pdfinfo", ["-url", path], { encoding: "utf8" });
    for (const url of ["mailto:ginolencina@gmail.com", "https://github.com/GinoL221", "https://www.linkedin.com/in/ginolencina/"]) {
      assert.ok(links.includes(url), `${path} links ${url}`);
    }
  }
  assert.match(pdfWords(PDFS[1]), /Desarrollador de software orientado a producto/);
  assert.match(readFileSync("src/content/proposals/ejemplo.md", "utf8"), /^role: "Desarrollador Full Stack \(ejemplo\)"$/m);
});

test("S7 the docs describe the positioning, the real gutters and unlisted (not private) proposal pages", () => {
  const product = readFileSync("PRODUCT.md", "utf8");
  const design = readFileSync("DESIGN.md", "utf8");
  const readme = readFileSync("README.md", "utf8");
  const skill = readFileSync("skills/tailored-proposal/SKILL.md", "utf8");
  const format = readFileSync("skills/tailored-proposal/references/proposal-format.md", "utf8");
  assert.match(product, /orientado a producto/);
  assert.doesNotMatch(product, /foco en Java, Spring Boot y React/);
  assert.match(readme, /orientado a producto/);
  assert.doesNotMatch(readme, /Full Stack\*\*/);
  assert.match(design, /mobile-gutter: "20px"/);
  assert.match(design, /mobile-gutter-wide: "24px"/);
  assert.doesNotMatch(design, /mobile-gutter: "16px"/);
  for (const [name, text] of [["PRODUCT.md", product], ["README.md", readme], ["tailored-proposal SKILL.md", skill], ["proposal-format.md", format]]) {
    assert.doesNotMatch(text, /página privada|páginas privadas/i, `${name} calls /para/ pages private`);
    assert.match(text, /no list(ada|adas)|unlisted/i, `${name} says /para/ pages are unlisted`);
  }
  assert.match(readme, /no es privada|no están protegidas|cualquiera con la URL/i);
  assert.match(readme, /npm run cv:local/);
});

test("S7 llms.txt matches the public profile, skills and the five public projects without /para/", () => {
  const llms = readFileSync("public/llms.txt", "utf8");
  assert.match(llms, /^# Gino Lencina/);
  assert.ok(llms.includes(ROLE));
  assert.ok(llms.includes(SUMMARY));
  assert.doesNotMatch(llms, /\/para\b|Full Stack con foco|Spotify|Mercado Liebre|en producción/i);
  const projects = [...llms.matchAll(/^- \[([^\]]+)\]/gm)].map(([, name]) => name).filter((name) => /Dental Clinic|Clara|Mundo-3D|CineRadar|Movies App|Spotify|Liebre|TuHospedaje/.test(name));
  assert.equal(projects.length, 5);
  for (const name of ["Dental Clinic", "Clara", "Mundo-3D", "CineRadar", "TuHospedaje"]) assert.ok(projects.some((entry) => entry.startsWith(name)), name);
  for (const url of ["https://dental-clinic.ginolencina.com.ar", "https://github.com/GinoL221/Dental-Clinic", "https://d1azp2zk5c2nay.cloudfront.net", "https://mundo-3d.pages.dev", "https://ginolencina-dev.netlify.app/projects/cineradar", "https://peliradar.netlify.app/", "https://github.com/GinoL221/Buscador_Peliculas", "https://ginolencina-dev.netlify.app/projects/tuhospedaje", "https://github.com/GinoL221/TuHospedaje"]) assert.ok(llms.includes(url), url);
  const tuHospedaje = llms.split("\n").find((line) => line.startsWith("- [TuHospedaje"));
  assert.match(tuHospedaje, /Demo: https:\/\/tuhospedaje\.ginolencina\.com\.ar/);
  assert.doesNotMatch(tuHospedaje, /No tiene demo pública/);
  for (const skill of NEW_SKILLS) assert.ok(llms.includes(skill), `${skill} listed`);
  assert.ok(llms.includes("Enero 2024"));
  assert.ok(llms.includes("ginolencina@gmail.com"));
});

test("S2 the home title stays short and the description reads as two sentences", () => {
  const title = home.match(/<title>([^<]+)<\/title>/)[1];
  assert.ok(title.length <= 70, title);
  const description = home.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.equal(description.split(/(?<=\.)\s+/).length, 2);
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
  assert.equal(main.includes("CineRadar"), false);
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
    assert.match(raw, /^projects:\n {2}- tuhospedaje\n {2}- dental-clinic\n {2}- clara\n {2}- mundo-3d\n {2}- cineradar\n/m);
    assert.doesNotMatch(raw, /movies-app/);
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

const TOKEN = "secret-test-token";
const put = (file, text) => {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
};
const sandbox = () => {
  const base = mkdtempSync(join(tmpdir(), "proposals-sync-"));
  const root = join(base, "work");
  put(join(root, "src/content/proposals/ejemplo.md"), "ejemplo");
  put(join(root, "src/content/proposals/stale1.md"), "stale");
  put(join(root, "public/para/ejemplo/cv-gino-lencina.pdf"), "ejemplo-pdf");
  put(join(root, "public/para/stale1/cv-gino-lencina.pdf"), "stale-pdf");
  put(join(root, ".proposals-synced.json"), JSON.stringify({ stale1: createHash("sha256").update("stale").digest("hex") }));
  return { base, root };
};
const privateSource = (dir) => {
  put(join(dir, "proposals/abc123.md"), "private proposal");
  put(join(dir, "proposals/ejemplo.md"), "must not override");
  put(join(dir, "para/abc123/cv-gino-lencina.pdf"), "private-pdf");
  put(join(dir, "para/abc123/cv-gino-lencina.pdf.json"), "{}");
  return dir;
};
const runSync = (root, env) => spawnSync(process.execPath, [join(process.cwd(), "scripts/propuestas-sync.mjs")], {
  encoding: "utf8",
  cwd: process.cwd(),
  env: { ...process.env, PROPOSALS_SOURCE: "", PROPOSALS_REPO_TOKEN: "", PROPOSALS_REPO_URL: "", PROPOSALS_TARGET_ROOT: root, NETLIFY: "", CONTEXT: "", ...env },
});
const tree = (dir) => (existsSync(dir) ? readdirSync(dir).sort() : []);

test("propuestas:sync copies the private source, keeps ejemplo and removes stale proposals", () => {
  const { base, root } = sandbox();
  try {
    const source = privateSource(join(base, "src-repo"));
    const run = runSync(root, { PROPOSALS_SOURCE: source });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["abc123.md", "ejemplo.md"]);
    assert.equal(readFileSync(join(root, "src/content/proposals/ejemplo.md"), "utf8"), "ejemplo");
    assert.equal(readFileSync(join(root, "src/content/proposals/abc123.md"), "utf8"), "private proposal");
    assert.deepEqual(tree(join(root, "public/para")), ["abc123", "ejemplo"]);
    assert.deepEqual(tree(join(root, "public/para/abc123")), ["cv-gino-lencina.pdf", "cv-gino-lencina.pdf.json"]);
    assert.equal(readFileSync(join(root, "public/para/ejemplo/cv-gino-lencina.pdf"), "utf8"), "ejemplo-pdf");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync uses ../portfolio-propuestas next to the target root when it exists", () => {
  const { base, root } = sandbox();
  try {
    privateSource(join(base, "portfolio-propuestas"));
    const run = runSync(root, {});
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["abc123.md", "ejemplo.md"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync without source or token warns on stderr, exits 0 and changes nothing", () => {
  const { base, root } = sandbox();
  try {
    const run = runSync(root, {});
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stderr, /propuestas/i);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
    assert.deepEqual(tree(join(root, "public/para")), ["ejemplo", "stale1"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

const bareRepo = (base) => {
  const work = privateSource(join(base, "seed"));
  const bare = join(base, "private.git");
  const git = (...args) => execFileSync("git", args, { cwd: work, stdio: "pipe" });
  git("init", "-q");
  git("add", ".");
  git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "-m", "seed");
  execFileSync("git", ["clone", "-q", "--bare", work, bare], { stdio: "pipe" });
  return bare;
};

test("propuestas:sync clones with the token, copies, removes its temp dir and never prints the token", () => {
  const { base, root } = sandbox();
  const scratch = mkdtempSync(join(tmpdir(), "proposals-tmp-"));
  try {
    const bare = bareRepo(base);
    const run = runSync(root, { PROPOSALS_REPO_TOKEN: TOKEN, PROPOSALS_REPO_URL: pathToFileURL(bare).href, TMPDIR: scratch });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["abc123.md", "ejemplo.md"]);
    assert.deepEqual(tree(join(root, "public/para")), ["abc123", "ejemplo"]);
    assert.deepEqual(readdirSync(scratch), []);
    assert.ok(!run.stdout.includes(TOKEN) && !run.stderr.includes(TOKEN));
  } finally {
    rmSync(base, { recursive: true, force: true });
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("propuestas:sync fails with a token-free message when the clone fails and leaves the target untouched", () => {
  const { base, root } = sandbox();
  const scratch = mkdtempSync(join(tmpdir(), "proposals-tmp-"));
  try {
    const missingUrl = pathToFileURL(join(base, "does-not-exist.git")).href;
    const run = runSync(root, { PROPOSALS_REPO_TOKEN: TOKEN, PROPOSALS_REPO_URL: missingUrl, TMPDIR: scratch });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /propuestas/i);
    assert.ok(!run.stdout.includes(TOKEN) && !run.stderr.includes(TOKEN));
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
    assert.deepEqual(readdirSync(scratch), []);
  } finally {
    rmSync(base, { recursive: true, force: true });
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("npm run propuesta writes into <PROPOSALS_SOURCE>/proposals when a local source is configured", () => {
  const source = mkdtempSync(join(tmpdir(), "propuesta-source-"));
  const before = tree("src/content/proposals");
  mkdirSync(join(source, "proposals"));
  try {
    const run = spawnSync(process.execPath, ["scripts/propuesta.mjs", "Acme SA"], { encoding: "utf8", env: { ...process.env, PROPOSALS_DIR: "", PROPOSALS_SOURCE: source } });
    assert.equal(run.status, 0, run.stderr);
    const files = readdirSync(join(source, "proposals"));
    assert.equal(files.length, 1);
    assert.match(files[0], /^[0-9a-z]{6}\.md$/);
    assert.deepEqual(tree("src/content/proposals"), before);
  } finally {
    rmSync(source, { recursive: true, force: true });
  }
});

test("copyProposalAssets copies non-ejemplo proposal PDFs and manifests into <source>/para/<slug>/", async () => {
  const { copyProposalAssets } = await import("../scripts/proposals-source.mjs");
  const { base, root } = sandbox();
  try {
    put(join(root, "public/para/stale1/cv-gino-lencina.pdf.json"), "{}");
    const source = join(base, "private");
    put(join(source, "proposals/stale1.md"), "stale");
    const copied = copyProposalAssets(source, root);
    assert.deepEqual(copied, ["stale1"]);
    assert.deepEqual(tree(join(source, "para")), ["stale1"]);
    assert.deepEqual(tree(join(source, "para/stale1")), ["cv-gino-lencina.pdf", "cv-gino-lencina.pdf.json"]);
    assert.equal(readFileSync(join(source, "para/stale1/cv-gino-lencina.pdf"), "utf8"), "stale-pdf");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test(".gitignore keeps private proposals out of the public repo but not ejemplo", () => {
  const ignored = (path) => spawnSync("git", ["check-ignore", "-q", path]).status === 0;
  assert.ok(ignored("src/content/proposals/abc123.md"));
  assert.ok(ignored("public/para/abc123/cv-gino-lencina.pdf"));
  assert.ok(!ignored("src/content/proposals/ejemplo.md"));
  assert.ok(!ignored("public/para/ejemplo/cv-gino-lencina.pdf"));
});

test("netlify.toml builds with the proposals sync and .env.example lists the placeholders only", () => {
  const toml = readFileSync("netlify.toml", "utf8");
  assert.match(toml, /command\s*=\s*"npm run propuestas:sync && npm run build"/);
  assert.match(toml, /publish\s*=\s*"dist"/);
  const env = readFileSync(".env.example", "utf8");
  assert.match(env, /^PROPOSALS_REPO_TOKEN=\S*$/m);
  assert.match(env, /^PROPOSALS_SOURCE=\S*$/m);
  assert.doesNotMatch(env, /github_pat_|ghp_/);
});

test("README documents Propuestas privadas setup", () => {
  const readme = readFileSync("README.md", "utf8");
  const section = readme.split(/^## Propuestas privadas$/m)[1]?.split(/^## /m)[0] ?? "";
  for (const needle of ["portfolio-propuestas", "Contents", "PROPOSALS_REPO_TOKEN", "Netlify", "npm run cv:pdf", "npm run propuestas:sync"]) {
    assert.ok(section.includes(needle), `falta ${needle}`);
  }
});

test("propuestas:sync fails clearly when an explicit PROPOSALS_SOURCE does not exist and leaves the target untouched", () => {
  const { base, root } = sandbox();
  try {
    const run = runSync(root, { PROPOSALS_SOURCE: join(base, "tipo") });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /PROPOSALS_SOURCE/);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
    assert.deepEqual(tree(join(root, "public/para")), ["ejemplo", "stale1"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync fails when an explicit PROPOSALS_SOURCE has no proposals/ dir", () => {
  const { base, root } = sandbox();
  try {
    mkdirSync(join(base, "vacio"));
    const run = runSync(root, { PROPOSALS_SOURCE: join(base, "vacio") });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /PROPOSALS_SOURCE/);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("npm run propuesta does not create a mistyped PROPOSALS_SOURCE", () => {
  const base = mkdtempSync(join(tmpdir(), "propuesta-typo-"));
  const typo = join(base, "tipo");
  try {
    const run = spawnSync(process.execPath, ["scripts/propuesta.mjs", "Acme SA"], { encoding: "utf8", env: { ...process.env, PROPOSALS_DIR: "", PROPOSALS_SOURCE: typo } });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /PROPOSALS_SOURCE/);
    assert.equal(existsSync(typo), false);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync skips symlinks from the private source and reports them on stderr", () => {
  const { base, root } = sandbox();
  try {
    const source = privateSource(join(base, "src-repo"));
    put(join(base, "outside/secret.txt"), "outside");
    symlinkSync(join(base, "outside/secret.txt"), join(source, "para/abc123/link.txt"));
    symlinkSync(join(base, "outside"), join(source, "para/abc123/linkdir"));
    symlinkSync(join(base, "outside"), join(source, "para/linked"));
    symlinkSync(join(base, "outside/secret.txt"), join(source, "proposals/link.md"));
    const run = runSync(root, { PROPOSALS_SOURCE: source });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(tree(join(root, "public/para/abc123")), ["cv-gino-lencina.pdf", "cv-gino-lencina.pdf.json"]);
    assert.deepEqual(tree(join(root, "public/para")), ["abc123", "ejemplo"]);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["abc123.md", "ejemplo.md"]);
    assert.match(run.stderr, /link\.txt/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync includes the git spawn error, token-free, when git cannot start", () => {
  const { base, root } = sandbox();
  try {
    mkdirSync(join(base, "nobin"));
    const run = runSync(root, { PROPOSALS_REPO_TOKEN: TOKEN, PROPOSALS_REPO_URL: "https://example.invalid/x.git", PATH: join(base, "nobin") });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /ENOENT/);
    assert.ok(!run.stdout.includes(TOKEN) && !run.stderr.includes(TOKEN));
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("git never receives PROPOSALS_REPO_TOKEN in its environment", () => {
  const { base, root } = sandbox();
  try {
    const bin = join(base, "bin");
    put(join(bin, "git"), `#!/bin/sh\nenv > "${join(base, "git-env.txt")}"\nexit 1\n`);
    chmodSync(join(bin, "git"), 0o755);
    const run = runSync(root, { PROPOSALS_REPO_TOKEN: TOKEN, PROPOSALS_REPO_URL: "https://example.invalid/x.git", PATH: `${bin}:${process.env.PATH}` });
    assert.notEqual(run.status, 0);
    const dumped = readFileSync(join(base, "git-env.txt"), "utf8");
    assert.ok(!dumped.includes("PROPOSALS_REPO_TOKEN"));
    assert.ok(!dumped.includes(TOKEN));
    assert.match(dumped, /GIT_CONFIG_VALUE_0=Authorization: Basic /);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("git clone errors are scrubbed when the token is part of the URL path", () => {
  const { base, root } = sandbox();
  try {
    const url = pathToFileURL(join(base, TOKEN, "missing.git")).href;
    const run = runSync(root, { PROPOSALS_REPO_TOKEN: TOKEN, PROPOSALS_REPO_URL: url });
    assert.notEqual(run.status, 0);
    assert.ok(!run.stdout.includes(TOKEN) && !run.stderr.includes(TOKEN));
    assert.match(run.stderr, /\*\*\*/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("withClonedSource keeps the token out of .git/config and removes the clone when the callback throws", async () => {
  const { withClonedSource } = await import("../scripts/proposals-source.mjs");
  const { base } = sandbox();
  try {
    const bare = bareRepo(base);
    const env = { PROPOSALS_REPO_TOKEN: TOKEN, PROPOSALS_REPO_URL: pathToFileURL(bare).href };
    let cloneDir;
    assert.throws(
      () => withClonedSource(env, (clone) => {
        cloneDir = clone;
        const config = readFileSync(join(clone, ".git/config"), "utf8");
        const auth = Buffer.from(`x-access-token:${TOKEN}`).toString("base64");
        assert.ok(!config.includes(TOKEN) && !config.includes(auth));
        assert.ok(existsSync(join(clone, "proposals/abc123.md")));
        throw new Error("boom");
      }),
      /boom/,
    );
    assert.equal(existsSync(join(cloneDir, "..")), false);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("syncFrom pruning never follows symlinks and keeps non-proposal entries", () => {
  const { base, root } = sandbox();
  try {
    put(join(base, "outside/keep.txt"), "keep");
    symlinkSync(join(base, "outside"), join(root, "public/para/linkdir"));
    symlinkSync(join(base, "outside/keep.txt"), join(root, "src/content/proposals/link.md"));
    put(join(root, "src/content/proposals/notes.txt"), "notes");
    put(join(root, "public/para/loose.txt"), "loose");
    const source = privateSource(join(base, "src-repo"));
    const run = runSync(root, { PROPOSALS_SOURCE: source });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(readFileSync(join(base, "outside/keep.txt"), "utf8"), "keep");
    assert.deepEqual(tree(join(base, "outside")), ["keep.txt"]);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["abc123.md", "ejemplo.md", "notes.txt"]);
    assert.deepEqual(tree(join(root, "public/para")), ["abc123", "ejemplo", "loose.txt"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("README Propuestas privadas documents permission name, owner, expiry and secret scope", () => {
  const readme = readFileSync("README.md", "utf8");
  const section = readme.split(/^## Propuestas privadas$/m)[1]?.split(/^## /m)[0] ?? "";
  for (const needle of ["Contents: Read-only", "GinoL221", "expiración", "rotes", "secreta"]) {
    assert.ok(section.includes(needle), `falta ${needle}`);
  }
});

test("tailored-proposal skill follows skill-creator contract and S6/S7/S9 rules", () => {
  const skill = readFileSync("skills/tailored-proposal/SKILL.md", "utf8");
  const frontmatterMatch = skill.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert.ok(frontmatterMatch, "SKILL.md must have YAML frontmatter");
  const [, frontmatter, body] = frontmatterMatch;

  assert.match(frontmatter, /^name:\s*tailored-proposal$/m);
  const descMatch = frontmatter.match(/^description:\s*"([^"\n]+)"$/m);
  assert.ok(descMatch, "description must be a single quoted physical line");
  assert.ok(descMatch[1].startsWith("Trigger:"), "description must start with Trigger:");
  assert.ok(descMatch[1].length <= 250, `description too long (${descMatch[1].length} chars)`);
  assert.match(frontmatter, /^license:\s*\S+/m);
  assert.match(frontmatter, /^metadata:\s*$/m);
  assert.match(frontmatter, /^\s+author:\s*\S+/m);
  assert.match(frontmatter, /^\s+version:\s*\S+/m);
  assert.ok(!/^Keywords:/m.test(skill) && !/^## Keywords$/m.test(skill), "must not contain a Keywords section");

  const expectedSections = [
    "## Activation Contract",
    "## Hard Rules",
    "## Decision Gates",
    "## Execution Steps",
    "## Output Contract",
    "## References",
  ];
  let lastIndex = -1;
  for (const heading of expectedSections) {
    const idx = body.indexOf(heading);
    assert.ok(idx > lastIndex, `missing or out-of-order section: ${heading}`);
    lastIndex = idx;
  }

  const wordCount = body.trim().split(/\s+/).length;
  assert.ok(wordCount < 750, `SKILL.md body should stay compact (got ${wordCount} words)`);

  for (const needle of [
    "LinkedIn",
    "Never invent",
    "REEMPLAZAR",
    "Uncovered Requirements",
    "npm run propuesta",
    "Never run `npm run cv:pdf` automatically",
    "references/proposal-format.md",
  ]) {
    assert.ok(body.includes(needle), `SKILL.md missing rule/reference: ${needle}`);
  }
});

test("tailored-proposal reference, AGENTS.md, and README.md stay aligned", () => {
  const reference = readFileSync("skills/tailored-proposal/references/proposal-format.md", "utf8");
  for (const needle of ["REEMPLAZAR", "npm run propuesta", "npm run cv:pdf", "src/data/skills.ts", "portfolio-propuestas"]) {
    assert.ok(reference.includes(needle), `proposal-format.md missing: ${needle}`);
  }

  const agents = readFileSync("AGENTS.md", "utf8");
  assert.ok(agents.includes("tailored-proposal"), "AGENTS.md must register tailored-proposal");
  assert.ok(agents.includes("skills/tailored-proposal/SKILL.md"), "AGENTS.md must reference SKILL.md path");

  const readme = readFileSync("README.md", "utf8");
  assert.ok(readme.includes("skills/tailored-proposal/SKILL.md"), "README.md must mention SKILL.md path");
});

const sha = (text) => createHash("sha256").update(text).digest("hex");

test("propuestas:sync on Netlify without source or token fails naming PROPOSALS_REPO_TOKEN and changes nothing", () => {
  for (const env of [{ NETLIFY: "true" }, { CONTEXT: "production" }]) {
    const { base, root } = sandbox();
    try {
      const run = runSync(root, env);
      assert.equal(run.status, 1, run.stdout);
      assert.match(run.stderr, /PROPOSALS_REPO_TOKEN/);
      assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  }
});

test("propuestas:sync outside Netlify without source or token still warns and exits 0", () => {
  const { base, root } = sandbox();
  try {
    const run = runSync(root, { NETLIFY: "false", CONTEXT: "" });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stderr, /propuestas/i);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("README says a Netlify build fails without PROPOSALS_REPO_TOKEN", () => {
  const section = readFileSync("README.md", "utf8").split("## Propuestas privadas")[1].split("## 📫")[0];
  assert.match(section, /falla/i);
  assert.match(section, /sin (el )?(token|`PROPOSALS_REPO_TOKEN`)/i);
});

test("propuestas:sync aborts, listing the slugs, when a local-only proposal differs from the last synced copy", () => {
  const { base, root } = sandbox();
  try {
    put(join(root, "src/content/proposals/mine01.md"), "local only");
    put(join(root, "src/content/proposals/edit02.md"), "edited locally");
    put(join(root, ".proposals-synced.json"), JSON.stringify({ stale1: sha("stale"), edit02: sha("original") }));
    put(join(root, "public/para/mine01/cv-gino-lencina.pdf"), "local-pdf");
    const source = privateSource(join(base, "src-repo"));
    const run = runSync(root, { PROPOSALS_SOURCE: source });
    assert.equal(run.status, 1, run.stdout);
    assert.match(run.stderr, /mine01/);
    assert.match(run.stderr, /edit02/);
    assert.doesNotMatch(run.stderr, /stale1/);
    assert.match(run.stderr, /repo privado/);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["edit02.md", "ejemplo.md", "mine01.md", "stale1.md"]);
    assert.deepEqual(tree(join(root, "public/para")), ["ejemplo", "mine01", "stale1"]);
    assert.equal(readFileSync(join(root, "src/content/proposals/mine01.md"), "utf8"), "local only");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync aborts for a local proposal when no record of a previous sync exists", () => {
  const { base, root } = sandbox();
  try {
    rmSync(join(root, ".proposals-synced.json"));
    const run = runSync(root, { PROPOSALS_SOURCE: privateSource(join(base, "src-repo")) });
    assert.equal(run.status, 1, run.stdout);
    assert.match(run.stderr, /stale1/);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync prunes unchanged synced proposals removed from the source and records what it copied", () => {
  const { base, root } = sandbox();
  try {
    const source = privateSource(join(base, "src-repo"));
    assert.equal(runSync(root, { PROPOSALS_SOURCE: source }).status, 0);
    assert.deepEqual(JSON.parse(readFileSync(join(root, ".proposals-synced.json"), "utf8")), { abc123: sha("private proposal") });
    rmSync(join(source, "proposals/abc123.md"));
    put(join(source, "proposals/next99.md"), "next");
    const run = runSync(root, { PROPOSALS_SOURCE: source });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "next99.md"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("the implicit ../portfolio-propuestas without proposals/ is no source: warns, exits 0 and prunes nothing", () => {
  const { base, root } = sandbox();
  try {
    mkdirSync(join(base, "portfolio-propuestas"));
    const run = runSync(root, {});
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stderr, /propuestas/i);
    assert.deepEqual(tree(join(root, "src/content/proposals")), ["ejemplo.md", "stale1.md"]);
    assert.deepEqual(tree(join(root, "public/para")), ["ejemplo", "stale1"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("propuestas:sync copies para/<slug>/ only with a matching proposal and reports skipped orphans", () => {
  const { base, root } = sandbox();
  try {
    const source = privateSource(join(base, "src-repo"));
    put(join(source, "para/orphan9/cv-gino-lencina.pdf"), "orphan");
    const run = runSync(root, { PROPOSALS_SOURCE: source });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stderr, /orphan9/);
    assert.deepEqual(tree(join(root, "public/para")), ["abc123", "ejemplo"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("copyProposalAssets prunes <source>/para/<slug>/ dirs without a matching proposal", async () => {
  const { copyProposalAssets } = await import("../scripts/proposals-source.mjs");
  const { base, root } = sandbox();
  try {
    const source = join(base, "private");
    put(join(source, "proposals/stale1.md"), "stale");
    put(join(source, "para/gone77/cv-gino-lencina.pdf"), "orphan");
    const copied = copyProposalAssets(source, root);
    assert.deepEqual(copied, ["stale1"]);
    assert.deepEqual(tree(join(source, "para")), ["stale1"]);
    assert.deepEqual(tree(join(source, "proposals")), ["stale1.md"]);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("npm run propuesta: an explicit PROPOSALS_DIR wins over an invalid PROPOSALS_SOURCE; an empty one is treated as unset", () => {
  const dir = mkdtempSync(join(tmpdir(), "propuesta-dir-"));
  try {
    const run = spawnSync(process.execPath, ["scripts/propuesta.mjs", "Acme SA"], { encoding: "utf8", env: { ...process.env, PROPOSALS_DIR: dir, PROPOSALS_SOURCE: join(dir, "no-existe") } });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(readdirSync(dir).length, 1);
    const empty = spawnSync(process.execPath, ["scripts/propuesta.mjs", "Acme SA"], { encoding: "utf8", env: { ...process.env, PROPOSALS_DIR: "", PROPOSALS_SOURCE: join(dir, "no-existe") } });
    assert.equal(empty.status, 1);
    assert.match(empty.stderr, /PROPOSALS_SOURCE/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("runWithProposals syncs before generating and copies after, both from the same root", async () => {
  const { runWithProposals } = await import("../scripts/proposals-source.mjs");
  const { base, root } = sandbox();
  const decoy = join(base, "decoy");
  try {
    privateSource(join(base, "portfolio-propuestas"));
    const calls = [];
    const result = await runWithProposals({
      root,
      env: { PROPOSALS_SOURCE: "", PROPOSALS_TARGET_ROOT: decoy },
      generate: async () => {
        calls.push(["generate", tree(join(root, "src/content/proposals"))]);
        put(join(root, "public/para/abc123/cv-gino-lencina.pdf"), "fresh-pdf");
      },
    });
    assert.deepEqual(calls, [["generate", ["abc123.md", "ejemplo.md"]]]);
    assert.deepEqual(result.copied, ["abc123"]);
    assert.equal(readFileSync(join(base, "portfolio-propuestas/para/abc123/cv-gino-lencina.pdf"), "utf8"), "fresh-pdf");
    assert.ok(!existsSync(decoy));
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("runWithProposals without a source only generates and a sync abort skips generation", async () => {
  const { runWithProposals } = await import("../scripts/proposals-source.mjs");
  const { base, root } = sandbox();
  try {
    let generated = 0;
    const generate = async () => { generated += 1; };
    const none = await runWithProposals({ root, env: { PROPOSALS_SOURCE: "" }, generate });
    assert.equal(generated, 1);
    assert.equal(none.source, null);
    rmSync(join(root, ".proposals-synced.json"));
    const source = privateSource(join(base, "src-repo"));
    await assert.rejects(runWithProposals({ root, env: { PROPOSALS_SOURCE: source }, generate }), /stale1/);
    assert.equal(generated, 1);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
