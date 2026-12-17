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
  assert.match(claraCaseStudy, /<figcaption[^>]*>En un celular de 360 px y en alto contraste, la jerarquía se mantiene\.<\/figcaption>/);
  assert.doesNotMatch(mundoCaseStudy, /aria-label="Capturas"/);
});
