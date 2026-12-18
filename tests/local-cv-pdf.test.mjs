import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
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
    assert.notEqual(rejected.status, 0);
    assert.deepEqual(readdirSync(other), []);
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
    writeFileSync(path, before);
    assert.notEqual(run(root, 'render', slug).status, 0);
    assert.deepEqual(readFileSync(pdf), existing);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
