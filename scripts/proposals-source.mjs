import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const EXAMPLE = "ejemplo";
const DEFAULT_REPO_URL = "https://github.com/GinoL221/portfolio-propuestas.git";

export function targetRoot(env = process.env) {
  return resolve(env.PROPOSALS_TARGET_ROOT || process.cwd());
}

export function localSource(env = process.env) {
  if (env.PROPOSALS_SOURCE) {
    const explicit = resolve(env.PROPOSALS_SOURCE);
    const isDir = (path) => existsSync(path) && statSync(path).isDirectory();
    if (!isDir(explicit) || !isDir(join(explicit, "proposals"))) {
      throw new Error(`PROPOSALS_SOURCE apunta a "${explicit}", que no existe o no tiene una carpeta proposals/. Revisa la variable PROPOSALS_SOURCE.`);
    }
    return explicit;
  }
  const sibling = resolve(targetRoot(env), "..", "portfolio-propuestas");
  return existsSync(join(sibling, "proposals")) && statSync(join(sibling, "proposals")).isDirectory() ? sibling : null;
}

const entries = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []);
const listDirs = (dir) => entries(dir).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const listMarkdown = (dir) => entries(dir).filter((entry) => entry.name.endsWith(".md")).map((entry) => entry.name);
const listSourceMarkdown = (dir) => {
  const files = [];
  for (const entry of entries(dir).filter((item) => item.name.endsWith(".md"))) {
    if (entry.isFile()) files.push(entry.name);
    else console.error(`propuestas: se omite ${join(dir, entry.name)} (no es un archivo regular)`);
  }
  return files;
};
const listSourceDirs = (dir) => {
  const dirs = [];
  for (const entry of entries(dir)) {
    if (entry.isDirectory()) dirs.push(entry.name);
    else console.error(`propuestas: se omite ${join(dir, entry.name)} (no es una carpeta regular)`);
  }
  return dirs;
};

function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    if (entry.isDirectory()) copyTree(src, join(to, entry.name));
    else if (entry.isFile()) copyFileSync(src, join(to, entry.name));
    else console.error(`propuestas: se omite ${src} (no es un archivo ni una carpeta regular)`);
  }
}

const MANIFEST = ".proposals-synced.json";
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const slugOf = (file) => file.replace(/\.md$/, "");

function readManifest(root) {
  try {
    const parsed = JSON.parse(readFileSync(join(root, MANIFEST), "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function localOnlyProposals(proposalsDir, sourceSlugs, manifest) {
  return entries(proposalsDir)
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md") && entry.name !== `${EXAMPLE}.md`)
    .map((entry) => slugOf(entry.name))
    .filter((slug) => !sourceSlugs.has(slug) && manifest[slug] !== sha256(join(proposalsDir, `${slug}.md`)))
    .sort();
}

export function syncFrom(source, root) {
  const proposalsDir = join(root, "src/content/proposals");
  const paraDir = join(root, "public/para");
  const sourceFiles = listSourceMarkdown(join(source, "proposals")).filter((file) => file !== `${EXAMPLE}.md`);
  const sourceSlugs = new Set(sourceFiles.map(slugOf));
  const localOnly = localOnlyProposals(proposalsDir, sourceSlugs, readManifest(root));
  if (localOnly.length) {
    throw new Error(
      `hay propuestas locales que no están en la fuente y cambiaron desde la última sincronización: ${localOnly.join(", ")}. ` +
        "Muévelas al repo privado (proposals/<slug>.md) y vuelve a sincronizar; no se tocó nada.",
    );
  }
  for (const file of listMarkdown(proposalsDir)) {
    if (file !== `${EXAMPLE}.md`) rmSync(join(proposalsDir, file), { force: true });
  }
  for (const entry of entries(paraDir)) {
    if (entry.name !== EXAMPLE && (entry.isDirectory() || entry.isSymbolicLink())) rmSync(join(paraDir, entry.name), { recursive: true, force: true });
  }
  const manifest = {};
  for (const file of sourceFiles) {
    mkdirSync(proposalsDir, { recursive: true });
    copyFileSync(join(source, "proposals", file), join(proposalsDir, file));
    manifest[slugOf(file)] = sha256(join(proposalsDir, file));
  }
  for (const dir of listSourceDirs(join(source, "para"))) {
    if (dir === EXAMPLE) continue;
    if (!sourceSlugs.has(dir)) {
      console.error(`propuestas: se omite para/${dir} (no hay proposals/${dir}.md en la fuente)`);
      continue;
    }
    copyTree(join(source, "para", dir), join(paraDir, dir));
  }
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
  return Object.keys(manifest);
}

export function copyProposalAssets(source, root) {
  const known = new Set(listMarkdown(join(source, "proposals")).map(slugOf));
  for (const dir of listDirs(join(source, "para"))) {
    if (!known.has(dir)) rmSync(join(source, "para", dir), { recursive: true, force: true });
  }
  const copied = [];
  for (const dir of listDirs(join(root, "public/para"))) {
    if (dir === EXAMPLE || !known.has(dir)) continue;
    copyTree(join(root, "public/para", dir), join(source, "para", dir));
    copied.push(dir);
  }
  return copied;
}

export async function runWithProposals({ root, env = process.env, generate }) {
  const source = localSource({ ...env, PROPOSALS_TARGET_ROOT: root });
  if (source) syncFrom(source, root);
  await generate();
  const copied = source ? copyProposalAssets(source, root) : [];
  return { source, copied };
}

export function withClonedSource(env, use) {
  const token = env.PROPOSALS_REPO_TOKEN;
  const url = env.PROPOSALS_REPO_URL || DEFAULT_REPO_URL;
  const dir = mkdtempSync(join(tmpdir(), "propuestas-"));
  try {
    const { PROPOSALS_REPO_TOKEN: _token, ...baseEnv } = process.env;
    const auth = Buffer.from(`x-access-token:${token}`).toString("base64");
    const clone = spawnSync("git", ["clone", "--quiet", "--depth", "1", url, join(dir, "repo")], {
      encoding: "utf8",
      env: {
        ...baseEnv,
        GIT_TERMINAL_PROMPT: "0",
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: "http.extraheader",
        GIT_CONFIG_VALUE_0: `Authorization: Basic ${auth}`,
      },
    });
    if (clone.status !== 0) {
      const detail = `${clone.error?.message ?? ""}\n${clone.stderr ?? ""}`.split(token).join("***").split(auth).join("***").trim();
      throw new Error(`No se pudo clonar el repo privado de propuestas.${detail ? `\n${detail}` : ""}`);
    }
    return use(join(dir, "repo"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
