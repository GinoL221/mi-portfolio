import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, closeSync, constants, cpSync, fchmodSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';

process.umask(0o077);
const root = process.cwd();
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(root, '.astro/playwright-browsers');
const dir = join(root, '.local-cv');
const inside = (parent, child) => child === parent || (!relative(parent, child).startsWith('..' + sep) && relative(parent, child) !== '..');
function localDir() {
  try { if (lstatSync(dir).isSymbolicLink()) throw new Error('Local directory must not be a symlink'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (realpathSync(dir) !== dir) throw new Error('Local directory must not be a symlink');
  chmodSync(dir, 0o700);
}
function command(file, args, options = {}) {
  const result = spawnSync(file, args, { encoding: 'utf8', ...options });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr || `Command failed (${result.status})`);
  return result;
}
const PORTFOLIO_URL = 'https://ginolencina-dev.netlify.app/';
const PORTFOLIO_LABEL = new URL(PORTFOLIO_URL).hostname;
const PORTFOLIO_LINK_SELECTOR = `a[href="${PORTFOLIO_URL}"]`;
const BUILD_TIMEOUT_MS = 150000;
const PDFINFO_TIMEOUT_MS = 30000;
function killTree(child) {
  if (!child.pid) return;
  try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch {} }
}
// Nonblocking so signals are handled while the child runs. Own process group so an interrupt also reaches descendants.
function runChild(file, args, options, state, timeoutMs) {
  return new Promise((done, fail) => {
    const child = spawn(file, args, { ...options, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', timedOut = false;
    const timer = setTimeout(() => { timedOut = true; killTree(child); }, timeoutMs);
    const release = () => { clearTimeout(timer); if (state.child === child) state.child = null; };
    state.child = child;
    state.abort = () => { clearTimeout(timer); fail(new Error(`Interrupted by ${state.signal}`)); };
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    // A failed spawn can emit 'error' without 'exit'; release the timer immediately.
    child.on('error', error => { release(); fail(error); });
    child.on('close', (code, signal) => { release(); done({ code, signal, stdout, stderr, timedOut }); });
  });
}
async function build(args, options, state) {
  const result = await runChild(process.execPath, args, options, state, BUILD_TIMEOUT_MS);
  if (result.timedOut) throw new Error('Build timed out');
  if (result.code !== 0) throw new Error(result.stderr || `Command failed (${result.code})`);
}
async function verifyPublicLink(pdf, state) {
  let result;
  try { result = await runChild('pdfinfo', ['-url', pdf], {}, state, PDFINFO_TIMEOUT_MS); }
  catch (error) {
    if (error.code === 'ENOENT') throw new Error('pdfinfo (Poppler) is required to verify the PDF link; install poppler-utils');
    // Compatibility: keep the legacy spawnSync-style wording of the previous diagnostics.
    throw state.signal ? error : new Error(`pdfinfo could not read the generated PDF: ${error.message.replace(/^spawn /, 'spawnSync ')}`);
  }
  if (result.signal === 'SIGINT' || result.signal === 'SIGTERM') throw new Error(`Interrupted by ${result.signal}`);
  if (result.timedOut) throw new Error('pdfinfo could not read the generated PDF: spawnSync pdfinfo ETIMEDOUT');
  if (result.code !== 0) throw new Error(`pdfinfo could not read the generated PDF: ${result.stderr.trim()}`);
  if (!result.stdout.split('\n').some(line => line.trim().split(/\s+/).pop() === PORTFOLIO_URL)) throw new Error('Public portfolio link missing from generated PDF');
}
async function render(slug) {
  if (!/^[a-z0-9]{6}$/.test(slug || '')) throw new Error('Expected a six-character draft slug');
  const draft = join(dir, `${slug}.md`);
  if (lstatSync(draft).isSymbolicLink()) throw new Error('Draft must not be a symlink');
  // O_NONBLOCK keeps a FIFO from hanging the open; only a lone regular file may be chmod-ed.
  const fd = openSync(draft, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  let raw;
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.nlink !== 1) throw new Error('Draft must be a regular file with a single link');
    fchmodSync(fd, 0o600);
    raw = readFileSync(fd, 'utf8');
  }
  finally { closeSync(fd); }
  if (raw.includes('REEMPLAZAR')) throw new Error('Remove REEMPLAZAR and approve the draft before rendering');
  const scratch = mkdtempSync(join(tmpdir(), 'local-cv-build-'));
  let browser;
  const state = {};
  const interrupt = signal => {
    if (state.signal) {
      // Repeated signal: stop waiting for a stuck child or browser and exit now, cleaning only our own scratch.
      if (state.child) killTree(state.child);
      try { rmSync(scratch, { recursive: true, force: true }); } catch {}
      console.error(`cv:local: Forced exit after repeated ${signal}`);
      process.exit(signal === 'SIGINT' ? 130 : 143);
    }
    state.signal = signal;
    if (state.child) killTree(state.child);
    state.abort?.();
    browser?.close().catch(() => {});
  };
  const onInt = () => interrupt('SIGINT');
  const onTerm = () => interrupt('SIGTERM');
  process.on('SIGINT', onInt);
  process.on('SIGTERM', onTerm);
  const checkInterrupted = () => { if (state.signal) throw new Error(`Interrupted by ${state.signal}`); };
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
    const html = readFileSync(component, 'utf8').replace('<ul class="cv-contact">', `<ul class="cv-contact"><li><a href="${PORTFOLIO_URL}">${PORTFOLIO_LABEL}</a></li>`);
    writeFileSync(component, html);
    const env = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', ASTRO_TELEMETRY_DISABLED: '1' };
    await build([join(root, 'node_modules/astro/bin/astro.mjs'), 'build'], { cwd: scratch, env }, state);
    checkInterrupted();
    const dist = join(scratch, 'dist');
    // Fulfill requests in Chromium's private context without opening a listening socket.
    const origin = 'https://local-cv.invalid';
    browser = await chromium.launch({ handleSIGINT: false, handleSIGTERM: false });
    checkInterrupted();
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
    if (!await page.locator(PORTFOLIO_LINK_SELECTOR).count()) throw new Error('Public portfolio link missing from CV');
    checkInterrupted();
    const staged = join(scratch, 'result.pdf');
    await page.pdf({ path: staged, format: 'A4', printBackground: true });
    checkInterrupted();
    // Close here, not only in finally: Chromium must exit before the staged PDF is verified and copied;
    // clearing `browser` keeps finally from closing it a second time.
    const closing = browser;
    browser = undefined;
    await closing.close();
    checkInterrupted();
    await verifyPublicLink(staged, state);
    checkInterrupted();
    // Copy via a uniquely named file in the destination, then atomically replace the PDF.
    const target = join(dir, `${slug}.pdf`);
    const staging = mkdtempSync(join(dir, '.render-'));
    try { const temp = join(staging, 'result.pdf'); cpSync(staged, temp); renameSync(temp, target); }
    finally { rmSync(staging, { recursive: true, force: true }); }
    console.log(`Wrote ${target}`);
  } catch (error) {
    // Closing the browser during an interrupt makes pending page calls fail; report the real cause.
    throw state.signal ? new Error(`Interrupted by ${state.signal}`) : error;
  } finally {
    try { await browser?.close(); }
    finally {
      process.off('SIGINT', onInt);
      process.off('SIGTERM', onTerm);
      rmSync(scratch, { recursive: true, force: true });
    }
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
