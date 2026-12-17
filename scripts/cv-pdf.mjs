import { spawn } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync, readdirSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { hashCvMain } from "./cv-text.mjs";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve(".astro/playwright-browsers");

const route = process.argv[2] ?? "/cv";
const output = process.argv[3] ?? "public/cv-gino-lencina.pdf";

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

const htmlPath = distHtml(route);
if (sourceIsNewerThan(htmlPath)) await runBuild();
if (!existsSync(htmlPath)) throw new Error(`Missing ${htmlPath} after build`);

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

let browser;
try {
  await waitFor(`${origin}${route}`, preview);
  browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${origin}${route}`, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.pdf({ path: output, format: "A4", printBackground: true });
  const manifest = {
    source: route,
    textSha256: hashCvMain(readFileSync(htmlPath, "utf8")),
  };
  writeFileSync(`${output}.json`, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Wrote ${output} from ${route}`);
} finally {
  await browser?.close();
  stop(preview);
}
