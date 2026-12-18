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
function stubbedRender(mode, env = {}) {
  const root = fixture();
  const { slug, path } = draft(root);
  writeFileSync(path, readFileSync(path, 'utf8').replace(/REEMPLAZAR[^\n]*/, 'Mensaje aprobado.'));
  const pdf = join(root, '.local-cv', `${slug}.pdf`);
  writeFileSync(pdf, 'previous PDF');
  unlinkSync(join(root, 'node_modules/astro'));
  mkdirSync(join(root, 'node_modules/astro/bin'), { recursive: true });
  writeFileSync(join(root, 'node_modules/astro/bin/astro.mjs'), '');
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
        if (mode.startsWith('sigint')) {
          process.kill(process.pid, 'SIGINT');
          await new Promise(resolve => setTimeout(resolve, 100));
          if (mode === 'sigint-reject') throw new Error('Target closed');
        }
      },
    }),
    close: async () => { if (mode === 'close') throw new Error('close boom'); },
  };
} };
`);
  const result = spawnSync(process.execPath, ['scripts/local-cv-pdf.mjs', 'render', slug], {
    cwd: root, encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH, HOME: root, TMPDIR: root, STUB_MODE: mode, ...env },
  });
  return { root, slug, pdf, result };
}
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
    for (const pid of pids) assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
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
