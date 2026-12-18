import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, cpSync, linkSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');

const source = process.cwd();
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'local-cv-test-'));
  cpSync(join(source, 'src'), join(root, 'src'), { recursive: true, filter: p => !p.includes('/src/content/proposals/') || basename(p) === 'ejemplo.md' });
  mkdirSync(join(root, 'scripts'));
  for (const f of ['local-cv-pdf.mjs', 'propuesta.mjs', 'proposals-source.mjs']) cpSync(join(source, 'scripts', f), join(root, 'scripts', f));
  for (const f of ['package.json', 'astro.config.mjs', 'tsconfig.json']) cpSync(join(source, f), join(root, f));
  mkdirSync(join(root, 'node_modules/.astro'), { recursive: true });
  for (const name of readdirSync(join(source, 'node_modules')).filter(n => !n.startsWith('.'))) symlinkSync(join(source, 'node_modules', name), join(root, 'node_modules', name));
  writeFileSync(join(root, 'node_modules/.astro/data-store.json'), '{"synthetic":"unchanged"}');
  return root;
}
const run = (root, ...args) => {
  writeFileSync(join(root, 'no-listener.cjs'), `require('node:net').Server.prototype.listen = () => { throw Error('Private rendering cannot open a listener'); };`);
  return spawnSync('npm', ['run', 'cv:local', '--', ...args], {
  cwd: root, encoding: 'utf8', timeout: 180000,
  env: { PATH: process.env.PATH, HOME: root,
    ...(args[0] === 'render' ? { NODE_OPTIONS: '--require=./no-listener.cjs' } : {}), npm_config_cache: join(root, '.npm-cache'), CV_LOCAL_DIR: join(root, '.local-cv'), PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || join(source, '.astro/playwright-browsers') },
});
};
const draft = root => {
  const result = run(root, 'draft', 'Synthetic Company', 'Synthetic Role');
  assert.equal(result.status, 0, result.stderr);
  const name = readdirSync(join(root, '.local-cv')).find(x => x.endsWith('.md'));
  assert.ok(name);
  return { result, slug: name.slice(0, -3), path: join(root, '.local-cv', name) };
};

test('draft gives a runnable local render command without online workflow', () => {
  const root = fixture();
  try {
    const { result, slug, path } = draft(root);
    const command = `npm run cv:local -- render ${slug}`;
    assert.ok(result.stdout.includes(command));
    assert.ok(readFileSync(path, 'utf8').includes(command));
    assert.doesNotMatch(readFileSync(path, 'utf8') + result.stdout, /npm run cv:pdf|\/para\//);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('override cannot redirect drafts and a symlinked local directory is refused', () => {
  const root = fixture();
  try {
    const other = join(root, 'other-repo');
    mkdirSync(other);
    const call = () => spawnSync(process.execPath, ['scripts/local-cv-pdf.mjs', 'draft', 'Synthetic Company', 'Synthetic Role'], {
      cwd: root, encoding: 'utf8', env: { PATH: process.env.PATH, CV_LOCAL_DIR: join(other, 'nested') },
    });
    assert.equal(call().status, 0);
    assert.deepEqual(readdirSync(other), []);
    const another = join(root, 'linked-project');
    mkdirSync(another);
    symlinkSync(other, join(another, '.local-cv'));
    const rejected = spawnSync(process.execPath, [join(root, 'scripts/local-cv-pdf.mjs'), 'draft', 'Synthetic', 'Role'], {
      cwd: another, encoding: 'utf8', env: { PATH: process.env.PATH },
    });
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, '');
    assert.equal(rejected.stderr, 'cv:local: Local directory must not be a symlink\n');
    assert.deepEqual(readdirSync(other), []);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('local directory and draft are private even with permissive existing directory and umask', () => {
  const root = fixture();
  try {
    const local = join(root, '.local-cv');
    mkdirSync(local, { mode: 0o777 });
    chmodSync(local, 0o777);
    const { path } = draft(root);
    assert.equal(statSync(local).mode & 0o777, 0o700);
    assert.equal(statSync(path).mode & 0o777, 0o600);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// Replace only the fixture's own symlinks (never writing through them) with tiny stubs.
function prepareStub(mode, { astro = '', pdfinfo, patch } = {}) {
  const root = fixture();
  const { slug, path } = draft(root);
  writeFileSync(path, readFileSync(path, 'utf8').replace(/REEMPLAZAR[^\n]*/, 'Mensaje aprobado.'));
  const pdf = join(root, '.local-cv', `${slug}.pdf`);
  writeFileSync(pdf, 'previous PDF');
  unlinkSync(join(root, 'node_modules/astro'));
  mkdirSync(join(root, 'node_modules/astro/bin'), { recursive: true });
  writeFileSync(join(root, 'node_modules/astro/bin/astro.mjs'), astro);
  unlinkSync(join(root, 'node_modules/@playwright'));
  mkdirSync(join(root, 'node_modules/@playwright/test'), { recursive: true });
  writeFileSync(join(root, 'node_modules/@playwright/test/package.json'), '{"name":"@playwright/test","type":"module","exports":"./index.js"}');
  writeFileSync(join(root, 'node_modules/@playwright/test/index.js'), `import { writeFileSync } from 'node:fs';
const mode = process.env.STUB_MODE;
export const chromium = { launch: async options => {
  if (options?.handleSIGINT !== false || options?.handleSIGTERM !== false) throw new Error('Playwright signal handlers enabled');
  return {
    newPage: async () => ({
      route: async () => {}, goto: async () => ({ ok: () => true }), evaluate: async () => {},
      locator: () => ({ count: async () => 1 }),
      pdf: async ({ path }) => {
        writeFileSync(path, 'new PDF');
        if (mode === 'stuck') {
          process.kill(process.pid, 'SIGINT');
          await new Promise(resolve => setTimeout(resolve, 100));
          process.kill(process.pid, 'SIGINT');
          setTimeout(() => {}, 20000);
          await new Promise(() => {});
        }
        if (mode.startsWith('sigint')) {
          process.kill(process.pid, 'SIGINT');
          await new Promise(resolve => setTimeout(resolve, 100));
          if (mode === 'sigint-reject') throw new Error('Target closed');
        }
      },
    }),
    close: async () => { if (mode === 'close') throw new Error('close boom'); if (mode === 'stuck') await new Promise(() => {}); },
  };
} };
`);
  if (pdfinfo !== undefined) {
    mkdirSync(join(root, 'bin'));
    writeFileSync(join(root, 'bin/pdfinfo'), pdfinfo.script, { mode: pdfinfo.mode ?? 0o755 });
  }
  if (patch) {
    const script = join(root, 'scripts/local-cv-pdf.mjs');
    const text = readFileSync(script, 'utf8');
    const patched = text.replace(...patch);
    assert.notEqual(patched, text);
    writeFileSync(script, patched);
  }
  const env = { PATH: pdfinfo === undefined ? process.env.PATH : join(root, 'bin'), HOME: root, TMPDIR: root, STUB_MODE: mode };
  return { root, slug, pdf, env };
}
function stubbedRender(mode, env = {}, options) {
  const stub = prepareStub(mode, options);
  const result = spawnSync(process.execPath, ['scripts/local-cv-pdf.mjs', 'render', stub.slug], { cwd: stub.root, encoding: 'utf8', timeout: 30000, env: { ...stub.env, ...env } });
  return { ...stub, result };
}
const pdfinfoScript = body => ({ script: `#!${process.execPath}\nimport { writeFileSync } from 'node:fs';\nwriteFileSync(new URL('../pdfinfo.pid', import.meta.url), String(process.pid));\n${body}\n` });
const hang = 'setInterval(() => {}, 1000);';
async function startRender(mode, options) {
  const stub = prepareStub(mode, options);
  const child = spawn(process.execPath, ['scripts/local-cv-pdf.mjs', 'render', stub.slug], { cwd: stub.root, env: stub.env, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', data => { stderr += data; });
  const closed = new Promise(resolve => child.on('close', (code, signal) => resolve({ code, signal, stderr })));
  const file = join(stub.root, 'pdfinfo.pid');
  for (let i = 0; i < 200 && !existsSync(file); i++) await new Promise(resolve => setTimeout(resolve, 50));
  assert.ok(existsSync(file), 'pdfinfo started');
  for (let i = 0; i < 100 && !readFileSync(file, 'utf8'); i++) await new Promise(resolve => setTimeout(resolve, 20));
  return { ...stub, child, closed, pdfinfoPid: Number(readFileSync(file, 'utf8')) };
}
// A killed orphan may linger as a zombie in containers without an init reaper; a live process is never accepted.
async function assertGone(pids) {
  const alive = pid => {
    try { process.kill(pid, 0); } catch (error) {
      if (error.code === 'ESRCH') return false;
      throw error;
    }
    if (process.platform !== 'linux') return true;
    try { return !/^\d+ \(.*\) Z/.test(readFileSync(`/proc/${pid}/stat`, 'utf8')); }
    catch (error) {
      if (error.code === 'ENOENT') return true; // Recheck the PID on the next iteration.
      throw error;
    }
  };
  for (let i = 0; i < 100 && pids.some(alive); i++) await new Promise(resolve => setTimeout(resolve, 50));
  for (const pid of pids) assert.equal(alive(pid), false, `process ${pid} is still running`);
}
const intact = ({ root, slug, pdf }) => {
  assert.deepEqual(readdirSync(root).filter(n => n.startsWith('local-cv-build-')), []);
  assert.deepEqual(readdirSync(join(root, '.local-cv')).sort(), [`${slug}.md`, `${slug}.pdf`]);
  assert.equal(readFileSync(pdf, 'utf8'), 'previous PDF');
};
for (const [name, mode, message] of [
  ['browser.close rejection', 'close', 'close boom'],
  ['browser SIGINT while the PDF resolves', 'sigint', 'Interrupted by SIGINT'],
  ['browser SIGINT while the PDF rejects', 'sigint-reject', 'Interrupted by SIGINT'],
]) {
  test(`browser: ${name} reports it, cleans up and keeps previous PDF`, () => {
    const { root, slug, pdf, result } = stubbedRender(mode);
    try {
      assert.equal(result.status, 1, result.stderr);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, `cv:local: ${message}\n`);
      assert.deepEqual(readdirSync(root).filter(name => name.startsWith('local-cv-build-')), []);
      assert.deepEqual(readdirSync(join(root, '.local-cv')).sort(), [`${slug}.md`, `${slug}.pdf`]);
      assert.equal(readFileSync(pdf, 'utf8'), 'previous PDF');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
}

for (const [name, replace] of [
  ['hardlinked', (root, path) => { const outside = join(root, 'outside.md'); writeFileSync(outside, 'outside bytes', { mode: 0o644 }); chmodSync(outside, 0o644); unlinkSync(path); linkSync(outside, path); return outside; }],
  ['FIFO', (_root, path) => { unlinkSync(path); assert.equal(spawnSync('mkfifo', [path]).status, 0); return path; }],
]) {
  test(`${name} draft is refused without changing its mode or bytes`, () => {
    const root = fixture();
    try {
      const { slug, path } = draft(root);
      const outside = replace(root, path);
      const before = { mode: statSync(outside).mode & 0o777, bytes: name === 'FIFO' ? null : readFileSync(outside, 'utf8') };
      const result = spawnSync(process.execPath, ['scripts/local-cv-pdf.mjs', 'render', slug], { cwd: root, encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH, HOME: root, TMPDIR: root } });
      assert.equal(result.status, 1, result.stderr);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, 'cv:local: Draft must be a regular file with a single link\n');
      assert.equal(statSync(outside).mode & 0o777, before.mode);
      if (before.bytes !== null) assert.equal(readFileSync(outside, 'utf8'), before.bytes);
      assert.deepEqual(readdirSync(root).filter(n => n.startsWith('local-cv-build-')), []);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
}

test('print-only hidden portfolio link is rejected from the final PDF and keeps the previous one', () => {
  const root = fixture();
  try {
    const { slug, path } = draft(root);
    writeFileSync(path, readFileSync(path, 'utf8').replace(/REEMPLAZAR[^\n]*/, 'Mensaje aprobado.'));
    const pdf = join(root, '.local-cv', `${slug}.pdf`);
    writeFileSync(pdf, 'previous PDF');
    const component = join(root, 'src/components/CvDocument.astro');
    writeFileSync(component, readFileSync(component, 'utf8') + '\n<style is:global>@media print { .cv-contact { display: none !important; } }</style>\n');
    const result = run(root, 'render', slug);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /cv:local: Public portfolio link missing from generated PDF/);
    assert.equal(readFileSync(pdf, 'utf8'), 'previous PDF');
    assert.deepEqual(readdirSync(join(root, '.local-cv')).sort(), [`${slug}.md`, `${slug}.pdf`]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('missing pdfinfo gives an actionable diagnostic and keeps the previous PDF', () => {
  const { root, pdf, result } = stubbedRender('ok', { PATH: '' });
  try {
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stderr, 'cv:local: pdfinfo (Poppler) is required to verify the PDF link; install poppler-utils\n');
    assert.equal(readFileSync(pdf, 'utf8'), 'previous PDF');
    assert.deepEqual(readdirSync(root).filter(n => n.startsWith('local-cv-build-')), []);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('pdfinfo spawn failure without exit is reported promptly and keeps the previous PDF', () => {
  const started = Date.now();
  const stub = stubbedRender('ok', {}, { pdfinfo: { ...pdfinfoScript(''), mode: 0o644 } });
  try {
    assert.equal(stub.result.status, 1, stub.result.stderr);
    assert.equal(stub.result.stdout, '');
    assert.equal(stub.result.stderr, 'cv:local: pdfinfo could not read the generated PDF: spawnSync pdfinfo EACCES\n');
    assert.ok(Date.now() - started < 15000, 'pending timer must not keep the process alive');
    intact(stub);
  } finally { rmSync(stub.root, { recursive: true, force: true }); }
});

for (const [name, options, message] of [
  ['pdfinfo timeout', { pdfinfo: pdfinfoScript(hang), patch: ['const PDFINFO_TIMEOUT_MS = 30000', 'const PDFINFO_TIMEOUT_MS = 300'] }, 'pdfinfo could not read the generated PDF: spawnSync pdfinfo ETIMEDOUT'],
  ['silent pdfinfo failure', { pdfinfo: pdfinfoScript('process.exit(2);') }, 'pdfinfo could not read the generated PDF: '],
  ['build terminated by SIGTERM', { astro: "process.kill(process.pid, 'SIGTERM'); setInterval(() => {}, 1000);" }, 'Command failed (null)'],
  ['build timeout', { astro: hang, patch: ['const BUILD_TIMEOUT_MS = 150000', 'const BUILD_TIMEOUT_MS = 300'] }, 'Build timed out'],
  ['pdfinfo killed by SIGTERM', { pdfinfo: pdfinfoScript("process.kill(process.pid, 'SIGTERM'); setInterval(() => {}, 1000);") }, 'Interrupted by SIGTERM'],
]) {
  test(`${name} fails with a bounded diagnostic and keeps the previous PDF`, () => {
    const stub = stubbedRender('ok', {}, options);
    try {
      assert.equal(stub.result.status, 1, stub.result.stderr);
      assert.equal(stub.result.stdout, '');
      assert.equal(stub.result.stderr, `cv:local: ${message}\n`);
      intact(stub);
    } finally { rmSync(stub.root, { recursive: true, force: true }); }
  });
}

for (const [name, target, signal, message] of [
  ['parent SIGINT', 'parent', 'SIGINT', 'Interrupted by SIGINT'],
  ['parent SIGTERM', 'parent', 'SIGTERM', 'Interrupted by SIGTERM'],
  ['foreground pdfinfo killed by SIGINT', 'child', 'SIGINT', 'Interrupted by SIGINT'],
]) {
  test(`interrupted pdfinfo (${name}) reports the signal, stops the child and keeps the previous PDF`, async () => {
    const stub = await startRender('ok', { pdfinfo: pdfinfoScript(hang) });
    try {
      if (target === 'parent') stub.child.kill(signal); else process.kill(stub.pdfinfoPid, signal);
      const result = await stub.closed;
      assert.equal(result.code, 1);
      assert.equal(result.stderr, `cv:local: ${message}\n`);
      await assertGone([stub.pdfinfoPid]);
      intact(stub);
    } finally { stub.child.kill('SIGKILL'); rmSync(stub.root, { recursive: true, force: true }); }
  });
}

test('repeated SIGINT forces exit with a stuck browser, cleaning own scratch and keeping the previous PDF', () => {
  const stub = stubbedRender('stuck');
  try {
    assert.equal(stub.result.status, 130, stub.result.stderr);
    assert.equal(stub.result.stdout, '');
    assert.equal(stub.result.stderr, 'cv:local: Forced exit after repeated SIGINT\n');
    intact(stub);
  } finally { rmSync(stub.root, { recursive: true, force: true }); }
});

test('SIGINT stops an in-progress build and removes its scratch without replacing PDF', async () => {
  const root = fixture();
  try {
    const { slug, path } = draft(root);
    writeFileSync(path, readFileSync(path, 'utf8').replace(/REEMPLAZAR[^\n]*/, 'Mensaje aprobado.'));
    const pdf = join(root, '.local-cv', `${slug}.pdf`);
    writeFileSync(pdf, 'previous PDF');
    const astro = join(root, 'node_modules/astro');
    rmSync(astro);
    mkdirSync(join(astro, 'bin'), { recursive: true });
    writeFileSync(join(astro, 'bin/astro.mjs'), "import { writeFileSync } from 'node:fs'; import { spawn } from 'node:child_process'; const grandchild = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'inherit' }); writeFileSync('started', process.pid + ' ' + grandchild.pid); setInterval(() => {}, 1000);");
    const child = spawn(process.execPath, ['scripts/local-cv-pdf.mjs', 'render', slug], {
      cwd: root, env: { PATH: process.env.PATH, HOME: root, TMPDIR: root }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    child.stderr.on('data', data => { stderr += data; });
    const closed = new Promise(resolve => child.on('close', (code, signal) => resolve({ code, signal })));
    let scratch;
    for (let i = 0; i < 200; i++) {
      scratch = readdirSync(root).find(name => name.startsWith('local-cv-build-') && existsSync(join(root, name, 'started')));
      if (scratch) break;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.ok(scratch, 'build started');
    const pids = readFileSync(join(root, scratch, 'started'), 'utf8').split(' ').map(Number);
    child.kill('SIGINT');
    const result = await closed;
    assert.notEqual(result.code, 0);
    assert.match(stderr, /Interrupted by SIGINT/);
    assert.equal(existsSync(join(root, scratch)), false);
    await assertGone(pids);
    assert.equal(readFileSync(pdf, 'utf8'), 'previous PDF');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('personalized PDF and rejected draft leave caller cache and site untouched', () => {
  const root = fixture();
  try {
    const { slug, path } = draft(root);
    const cache = join(root, 'node_modules/.astro/data-store.json');
    const beforeCache = digest(cache);
    const before = readFileSync(path, 'utf8');
    const reject = run(root, 'render', slug);
    assert.notEqual(reject.status, 0);
    assert.equal(readFileSync(path, 'utf8'), before);
    assert.deepEqual(readdirSync(join(root, '.local-cv')), [`${slug}.md`]);
    writeFileSync(path, before.replace(/projects:\n(?:  - .*\n)+/, 'projects:\n  - clara\n').replace(/REEMPLAZAR[^\n]*/, 'Mensaje aprobado.'));
    const render = run(root, 'render', slug);
    assert.equal(render.status, 0, render.stderr);
    assert.equal(digest(cache), beforeCache);
    assert.equal(existsSync(join(root, 'dist')), false);
    assert.equal(existsSync(join(root, 'public/para', slug)), false);
    const pdf = join(root, '.local-cv', `${slug}.pdf`);
    assert.equal(statSync(pdf).mode & 0o777, 0o600);
    const info = spawnSync('pdfinfo', [pdf], { encoding: 'utf8' });
    assert.equal(info.status, 0, info.stderr);
    assert.match(info.stdout, /Pages:\s+2/);
    assert.match(info.stdout, /Page size:\s+595\.\d+ x 84[12]\.\d+ pts \(A4\)/);
    const text = spawnSync('pdftotext', ['-raw', pdf, '-'], { encoding: 'utf8' });
    assert.equal(text.status, 0, text.stderr);
    assert.match(text.stdout, /Clara/);
    assert.doesNotMatch(text.stdout, /Dental Clinic|Mundo-3D|\/para\//);
    assert.match(text.stdout, /ginolencina-dev\.netlify\.app/);
    const existing = readFileSync(pdf);
    const component = join(root, 'src/components/CvDocument.astro');
    writeFileSync(component, readFileSync(component, 'utf8').replace('<ul class="cv-contact">', '<ul class="changed-contact">'));
    const missingLink = run(root, 'render', slug);
    assert.notEqual(missingLink.status, 0);
    assert.match(missingLink.stderr, /Public portfolio link missing from CV/);
    assert.deepEqual(readFileSync(pdf), existing);
    writeFileSync(path, before);
    assert.notEqual(run(root, 'render', slug).status, 0);
    assert.deepEqual(readFileSync(pdf), existing);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('four projects render as two A4 pages with every project, education, links and order intact', () => {
  const root = fixture();
  try {
    const ids = ['dental-clinic', 'clara', 'mundo-3d', 'movies-app'];
    const { slug, path } = draft(root);
    const front = id => {
      const text = readFileSync(join(root, 'src/content/projects', `${id}.md`), 'utf8');
      const field = name => text.match(new RegExp(`^${name}: "(.+)"$`, 'm'))[1];
      return { title: field('title'), link: field('link'), github: field('github') };
    };
    const projects = ids.map(front);
    writeFileSync(path, readFileSync(path, 'utf8').replace(/projects:\n(?:  - .*\n)+/, `projects:\n${ids.map(id => `  - ${id}\n`).join('')}`).replace(/REEMPLAZAR[^\n]*/, 'Mensaje aprobado.'));
    const render = run(root, 'render', slug);
    const pdf = join(root, '.local-cv', `${slug}.pdf`);
    assert.equal(render.status, 0, render.stderr);
    assert.equal(render.stdout, `\n> mi-portfolio@0.0.1 cv:local\n> node scripts/local-cv-pdf.mjs render ${slug}\n\nWrote ${pdf}\n`);
    assert.equal(render.stderr, '');
    const info = spawnSync('pdfinfo', [pdf], { encoding: 'utf8' });
    assert.equal(info.status, 0, info.stderr);
    assert.match(info.stdout, /Pages:\s+2\n/);
    assert.match(info.stdout, /Page size:\s+595\.\d+ x 84[12]\.\d+ pts \(A4\)/);
    const pages = [1, 2].map(n => {
      const result = spawnSync('pdftotext', ['-f', String(n), '-l', String(n), '-raw', pdf, '-'], { encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout.replace(/\s+/g, ' ');
    });
    const all = pages.join(' ');
    const at = needle => { const i = all.indexOf(needle); assert.ok(i >= 0, `${needle} is visible`); return i; };
    const positions = projects.map(project => at(project.title));
    assert.deepEqual([...positions].sort((a, b) => a - b), positions, 'projects keep the draft order');
    const education = at('Formación');
    assert.ok(education > positions.at(-1), 'education follows the projects');
    assert.ok(at('Certificaciones') > education);
    for (const [index, project] of projects.entries()) {
      assert.ok(pages[0].includes(project.title) || pages[1].includes(project.title), `project ${index + 1} is on a page`);
    }
    assert.ok(pages[1].includes('Formación'), 'education starts no earlier than page 2');
    const identity = readFileSync(join(root, 'src/data/profile.ts'), 'utf8').match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0];
    assert.ok(identity && pages[1].includes(identity), 'page 2 keeps the identity header');
    const annotations = spawnSync('pdfinfo', ['-url', pdf], { encoding: 'utf8' });
    assert.equal(annotations.status, 0, annotations.stderr);
    const urls = annotations.stdout.split('\n').map(line => line.trim().split(/\s+/).pop());
    for (const project of projects) { for (const url of [project.link, project.github]) assert.ok(urls.includes(new URL(url).href), url); }
    const bbox = spawnSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' });
    assert.equal(bbox.status, 0, bbox.stderr);
    const pageBoxes = [...bbox.stdout.matchAll(/<page [^>]*>([\s\S]*?)<\/page>/g)];
    assert.equal(pageBoxes.length, 2);
    for (const [, body] of pageBoxes) {
      const words = [...body.matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)">/g)].map(m => m.slice(1).map(Number));
      assert.ok(words.length > 50);
      for (const [x0, y0, x1, y1] of words) assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 595.5 && y1 <= 842, 'text stays inside the page');
      for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
        const [a, b] = [words[i], words[j]];
        const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
        // Poppler boxes use font metrics, so tightly leaded display lines legitimately touch; real collisions overlap most of the height.
        assert.ok(!(w > 1 && h > 0.6 * Math.min(a[3] - a[1], b[3] - b[1])), `words ${i} and ${j} overlap`);
      }
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
});
