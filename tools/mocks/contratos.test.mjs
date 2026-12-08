// H1-02: reglas del contrato, ejemplos y mocks (specs/005-h1-esqueleto-andante)
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const contratos = join(aqui, '..', '..', 'contracts');
const leer = (api) => readFileSync(join(contratos, 'openapi', `${api}-api.yaml`), 'utf8');
const ejemplo = (nombre) => JSON.parse(readFileSync(join(contratos, 'examples', 'me', `${nombre}.json`), 'utf8'));
const binario = (paquete, ruta) => join(aqui, 'node_modules', '@stoplight', paquete, ruta);
const spectral = binario('spectral-cli', 'dist/index.js');
const prism = binario('prism-cli', 'dist/index.js');

const puertoLibre = () => new Promise((listo) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => listo(port)); });
});

const mocks = {};
before(async () => {
  for (const api of ['admin', 'mobile']) {
    const puerto = await puertoLibre();
    const proceso = spawn(process.execPath, [prism, 'mock', join(contratos, 'openapi', `${api}-api.yaml`), '--port', String(puerto)], { stdio: 'ignore' });
    mocks[api] = { proceso, url: `http://127.0.0.1:${puerto}` };
    for (let i = 0; ; i++) {
      try { await fetch(mocks[api].url); break; } catch (e) { if (i === 60 || proceso.exitCode !== null) throw e; }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}, { timeout: 90_000 });
after(() => Object.values(mocks).forEach((m) => m.proceso.kill()));

const web = { Cookie: 'SESSION=mock' };
const csrf = { ...web, 'X-XSRF-TOKEN': 'mock' };
const app = { Authorization: 'Bearer mock' };
const errores = [[401, 'unauthenticated'], [403, 'no-access'], [500, 'internal-error']];
const perfiles = [[200, 'ana'], [200, 'luis'], [200, 'rocio']];
const casos = [
  ...[...perfiles, ...errores, [401, 'session-expired']].map((c) => ['admin', 'GET', '/api/me', web, ...c]),
  ...[[200, 'logout'], [401, 'unauthenticated'], [401, 'session-expired'], [403, 'csrf-invalid'], [500, 'internal-error']]
    .map((c) => ['admin', 'POST', '/api/logout', csrf, ...c]),
  ...[...perfiles, ...errores].map((c) => ['mobile', 'GET', '/mobile/me', app, ...c]),
];

for (const [api, method, ruta, headers, estado, nombre] of casos) {
  test(`el mock de ${method} ${ruta} responde ${estado} ${nombre}`, async () => {
    const r = await fetch(mocks[api].url + ruta, { method, headers: { ...headers, Prefer: `code=${estado}, example=${nombre}` } });
    assert.equal(r.status, estado);
    assert.match(r.headers.get('content-type'), estado < 400 ? /^application\/json/ : /^application\/problem\+json/);
    assert.deepEqual(await r.json(), ejemplo(nombre));
  });
}

test('sin pedir un ejemplo, el mock responde con Ana; sin credencial, 401', async () => {
  for (const [api, ruta, headers] of [['admin', '/api/me', web], ['mobile', '/mobile/me', app]]) {
    assert.deepEqual(await (await fetch(mocks[api].url + ruta, { headers })).json(), ejemplo('ana'));
    assert.equal((await fetch(mocks[api].url + ruta)).status, 401);
  }
});

test('cada archivo de ejemplo se usa en algún mock', () => {
  const usados = new Set(casos.map((c) => `${c[5]}.json`));
  assert.deepEqual(readdirSync(join(contratos, 'examples', 'me')).sort(), [...usados].sort());
});

test('los esquemas que comparten la web y la app son iguales', () => {
  const [admin, mobile] = ['admin', 'mobile'].map((a) => parse(leer(a)).components.schemas);
  for (const nombre of ['MyProfile', 'BranchRef', 'Problem']) assert.deepEqual(admin[nombre], mobile[nombre]);
});

// Cada regla se prueba con un contrato que la incumple
const faltas = {
  'operation-operationId': (t) => t.replace(/ +operationId: getMyProfile\n/, ''),
  'techstore-permission': (t) => t.replace(/ +x-permission: self:view\n/, ''),
  'techstore-permission-format': (t) => t.replace('x-permission: self:view', 'x-permission: administrador'),
  'techstore-problem-json': (t) => t.replace('application/problem+json', 'application/json'),
  'oas3-valid-media-example': (t) => t.replace('displayName: Ana Torres', 'displayName: ""'),
};
for (const [regla, romper] of Object.entries(faltas)) {
  test(`el lint detecta la falta de ${regla}`, () => {
    const texto = leer('admin').replaceAll('\r\n', '\n');
    const roto = romper(texto);
    assert.notEqual(roto, texto);
    const carpeta = mkdtempSync(join(tmpdir(), 'contrato-'));
    try {
      writeFileSync(join(carpeta, 'roto.yaml'), roto);
      const r = spawnSync(process.execPath, [spectral, 'lint', join(carpeta, 'roto.yaml').split(sep).join('/'),
        '--ruleset', join(contratos, '.spectral.yaml'), '--fail-severity', 'warn'], { encoding: 'utf8' });
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.ok(r.stdout.includes(`${regla} `), r.stdout);
    } finally { rmSync(carpeta, { recursive: true }); }
  });
}
