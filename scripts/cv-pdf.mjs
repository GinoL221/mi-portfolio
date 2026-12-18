import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { hashCvMain } from "./cv-text.mjs";
import { runWithProposals } from "./proposals-source.mjs";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve(".astro/playwright-browsers");

function proposalSlugs() {
  return existsSync("src/content/proposals")
    ? readdirSync("src/content/proposals").filter((file) => file.endsWith(".md")).map((file) => file.replace(/\.md$/, ""))
    : [];
}

function defaultTargets() {
  const proposals = proposalSlugs();
  return [
    { route: "/cv", output: "public/cv-gino-lencina.pdf" },
    ...proposals.map((slug) => ({ route: `/para/${slug}/cv`, output: `public/para/${slug}/cv-gino-lencina.pdf` })),
  ];
}

function pruneOrphanProposalDirs() {
  const slugs = new Set(proposalSlugs());
  if (!existsSync("public/para")) return;
  for (const entry of readdirSync("public/para", { withFileTypes: true })) {
    if (entry.isDirectory() && !slugs.has(entry.name)) {
      rmSync(join("public/para", entry.name), { recursive: true, force: true });
      console.log(`Removed orphan public/para/${entry.name}`);
    }
  }
}

function distHtml(pathname) {
  const clean = pathname.split("?")[0].replace(/\/$/, "") || "/";
  return clean === "/" ? "dist/index.html" : `dist${clean}/index.html`;
}

function newestMtime(path) {
  const stat = statSync(path);
  if (!stat.isDirectory()) return stat.mtimeMs;
  let newest = stat.mtimeMs;
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    newest = Math.max(newest, newestMtime(join(path, entry.name)));
  }
  return newest;
}

function sourceIsNewerThan(target) {
  if (!existsSync(target)) return true;
  const built = statSync(target).mtimeMs;
  const roots = ["src", "astro.config.mjs", "package.json"];
  return roots.some((root) => existsSync(root) && newestMtime(root) > built);
}

function runBuild() {
  const result = spawn(process.execPath, [resolve("node_modules/astro/bin/astro.mjs"), "build"], {
    stdio: "inherit",
  });
  return new Promise((done, reject) => {
    result.on("error", reject);
    result.on("exit", (code) => {
      if (code === 0) done();
      else reject(new Error(`astro build exited with ${code}`));
    });
  });
}

function freePort() {
  return new Promise((done, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => done(port));
    });
  });
}

function waitFor(url, child) {
  const started = Date.now();
  return new Promise((done, reject) => {
    const tick = async () => {
      if (child.exitCode !== null) {
        reject(new Error(`astro preview exited with ${child.exitCode}`));
        return;
      }
      try {
        const response = await fetch(url);
        if (response.ok) {
          done();
          return;
        }
      } catch {
        // Preview is still binding the port.
      }
      if (Date.now() - started > 60_000) {
        reject(new Error(`Timed out waiting for ${url}`));
        return;
      }
      setTimeout(tick, 200);
    };
    tick();
  });
}

function stop(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  child.kill("SIGTERM");
}

async function generate() {
  const targets = process.argv[2]
    ? [{ route: process.argv[2], output: process.argv[3] ?? "public/cv-gino-lencina.pdf" }]
    : defaultTargets();
  if (targets.some((target) => sourceIsNewerThan(distHtml(target.route)))) await runBuild();
  for (const target of targets) {
    if (!existsSync(distHtml(target.route))) throw new Error(`Missing ${distHtml(target.route)} after build`);
  }

  const port = await freePort();
  const origin = `http://127.0.0.1:${port}`;
  const preview = spawn(process.execPath, [
    resolve("node_modules/astro/bin/astro.mjs"),
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    String(port),
    "--ignore-lock",
  ], { stdio: ["ignore", "pipe", "pipe"] });

  const staging = mkdtempSync(join(tmpdir(), "cv-pdf-"));
  const staged = [];
  let browser;
  try {
    await waitFor(`${origin}${targets[0].route}`, preview);
    browser = await chromium.launch();
    for (const { route, output } of targets) {
      const page = await browser.newPage();
      await page.goto(`${origin}${route}`, { waitUntil: "networkidle" });
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      const stagedPdf = join(staging, `${staged.length}.pdf`);
      await page.pdf({ path: stagedPdf, format: "A4", printBackground: true });
      await page.close();
      const manifest = {
        source: route,
        textSha256: hashCvMain(readFileSync(distHtml(route), "utf8")),
      };
      writeFileSync(`${stagedPdf}.json`, `${JSON.stringify(manifest, null, 2)}\n`);
      staged.push({ route, output, stagedPdf });
    }
    if (!process.argv[2]) pruneOrphanProposalDirs();
    for (const { route, output, stagedPdf } of staged) {
      mkdirSync(dirname(output), { recursive: true });
      copyFileSync(stagedPdf, output);
      copyFileSync(`${stagedPdf}.json`, `${output}.json`);
      console.log(`Wrote ${output} from ${route}`);
    }
  } finally {
    await browser?.close();
    stop(preview);
    rmSync(staging, { recursive: true, force: true });
  }
}

try {
  if (process.argv[2]) {
    await generate();
  } else {
    const { source, copied } = await runWithProposals({ root: process.cwd(), env: { ...process.env, PROPOSALS_TARGET_ROOT: "" }, generate });
    for (const slug of copied) console.log(`Copied para/${slug} to ${source}`);
  }
} catch (error) {
  console.error(`cv:pdf: ${error.message}`);
  process.exit(1);
}
