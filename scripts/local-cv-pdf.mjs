import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';

const root = process.cwd();
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(root, '.astro/playwright-browsers');
const dir = join(root, '.local-cv');
const inside = (parent, child) => child === parent || (!relative(parent, child).startsWith('..' + sep) && relative(parent, child) !== '..');
function localDir() {
  if (existsSync(dir) && realpathSync(dir) !== dir) throw new Error('Local directory must not be a symlink');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
}
function command(file, args, options = {}) {
  const result = spawnSync(file, args, { encoding: 'utf8', ...options });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr || `Command failed (${result.status})`);
  return result;
}
async function render(slug) {
  if (!/^[a-z0-9]{6}$/.test(slug || '')) throw new Error('Expected a six-character draft slug');
  const draft = join(dir, `${slug}.md`);
  if (lstatSync(draft).isSymbolicLink()) throw new Error('Draft must not be a symlink');
  const raw = readFileSync(draft, 'utf8');
  if (raw.includes('REEMPLAZAR')) throw new Error('Remove REEMPLAZAR and approve the draft before rendering');
  const scratch = mkdtempSync(join(tmpdir(), 'local-cv-build-'));
  let browser;
  try {
    const pages = join(root, 'src/pages');
    const cvPage = join(pages, 'para/[slug]/cv.astro');
    cpSync(join(root, 'src'), join(scratch, 'src'), { recursive: true, filter: (source) =>
      !lstatSync(source).isSymbolicLink() && !basename(source).startsWith('.env') &&
      !inside(join(root, 'src/content/proposals'), source) &&
      (!inside(pages, source) || inside(source, cvPage))
    });
    mkdirSync(join(scratch, 'src/content/proposals'), { recursive: true });
    writeFileSync(join(scratch, 'src/content/proposals', `${slug}.md`), raw);
    for (const file of ['astro.config.mjs', 'package.json', 'tsconfig.json']) cpSync(join(root, file), join(scratch, file));
    const modules = join(scratch, 'node_modules');
    mkdirSync(modules);
    for (const name of readdirSync(join(root, 'node_modules')).filter(name => !name.startsWith('.'))) {
      symlinkSync(join(root, 'node_modules', name), join(modules, name));
    }
    const component = join(scratch, 'src/components/CvDocument.astro');
    const html = readFileSync(component, 'utf8').replace('<ul class="cv-contact">', '<ul class="cv-contact"><li><a href="https://ginolencina-dev.netlify.app/">ginolencina-dev.netlify.app</a></li>');
    writeFileSync(component, html);
    const env = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', ASTRO_TELEMETRY_DISABLED: '1' };
    command(process.execPath, [join(root, 'node_modules/astro/bin/astro.mjs'), 'build'], { cwd: scratch, env, timeout: 150000 });
    const dist = join(scratch, 'dist');
    // Fulfill requests in Chromium's private context without opening a listening socket.
    const origin = 'https://local-cv.invalid';
    browser = await chromium.launch();
    const page = await browser.newPage({ serviceWorkers: 'block' });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      try {
        const path = resolve(dist, '.' + decodeURIComponent(url.pathname));
        if (!inside(dist, path)) return route.abort();
        return await route.fulfill({ path });
      } catch {
        return route.abort();
      }
    });
    const response = await page.goto(`${origin}/para/${slug}/cv/index.html`, { waitUntil: 'networkidle' });
    if (!response?.ok()) throw new Error('Could not load local CV');
    await page.evaluate(() => document.fonts.ready);
    const staged = join(scratch, 'result.pdf');
    await page.pdf({ path: staged, format: 'A4', printBackground: true });
    // Copy via a uniquely named file in the destination, then atomically replace the PDF.
    const target = join(dir, `${slug}.pdf`);
    const staging = mkdtempSync(join(dir, '.render-'));
    try { const temp = join(staging, 'result.pdf'); cpSync(staged, temp); renameSync(temp, target); }
    finally { rmSync(staging, { recursive: true, force: true }); }
    console.log(`Wrote ${target}`);
  } finally {
    await browser?.close();
    rmSync(scratch, { recursive: true, force: true });
  }
}
try {
  const [action, ...args] = process.argv.slice(2);
  if (action === 'draft' && args.length === 2 && args.every(x => x.trim())) {
    localDir();
    const result = command(process.execPath, [join(root, 'scripts/propuesta.mjs'), ...args], { cwd: root, env: { PATH: process.env.PATH, PROPOSALS_DIR: dir } });
    const created = result.stdout.match(/^Created (.+)$/m)?.[1];
    if (!created || basename(created) !== created.slice(dir.length + 1)) throw new Error('Unexpected draft path');
    const slug = basename(created, '.md');
    const renderCommand = `npm run cv:local -- render ${slug}`;
    const draft = readFileSync(created, 'utf8').replace('npm run cv:pdf', renderCommand);
    writeFileSync(created, draft);
    console.log(`Created ${created}\nEdit and approve the draft, then run ${renderCommand}.`);
  } else if (action === 'render' && args.length === 1) {
    localDir();
    await render(args[0]);
  } else throw new Error('Usage: npm run cv:local -- draft "Company" "Role" | render <slug>');
} catch (error) { console.error(`cv:local: ${error.message}`); process.exitCode = 1; }
