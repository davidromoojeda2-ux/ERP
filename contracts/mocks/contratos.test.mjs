// Reglas del contrato, ejemplos, eventos y mocks (specs/004, specs/005, specs/007 y specs/009)
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const contratos = join(aqui, '..');
const leer = (api) => readFileSync(join(contratos, 'openapi', `${api}-api.yaml`), 'utf8');
const ejemplo = (nombre, carpeta = 'me') => JSON.parse(readFileSync(join(contratos, 'examples', carpeta, `${nombre}.json`), 'utf8'));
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

// CU-19: una operación por cada respuesta con ejemplo
const id = '01940000-0000-7000-8000-000000000012';
const etag = { ...csrf, 'If-Match': '"3"' };
const motivo = { reason: 'Cubre vacaciones' };
const limites = { discountPct: 15, voidAmount: 3000 };
const guardar = ['PUT', `/api/profiles/${id}`, etag, { name: 'Supervisor', permissions: ['user:view'], limits: limites, ...motivo }];
const crear = ['POST', '/api/users', { ...csrf, 'Idempotency-Key': id }, { displayName: 'Jorge Ramos', username: 'jramos',
  assignment: { profileId: id, allBranches: false, branchIds: [id] } }];
const quitarCelular = ['POST', `/api/users/${id}/remove-phone`, csrf, { identityChecked: true, ...motivo }];
const accesos = [
  [200, 'elena', 'GET', '/api/me/authorization', web],
  [200, 'catalog', 'GET', '/api/permission-catalog', web],
  [200, 'profiles', 'GET', '/api/profiles', web],
  [200, 'supervisor', ...guardar],
  [200, 'profile-preview', 'POST', `/api/profiles/${id}/preview`, csrf, { permissions: ['user:edit'], limits: limites }],
  [200, 'users', 'GET', '/api/users?q=jorge', web],
  [200, 'jorge', 'GET', `/api/users/${id}`, web],
  [201, 'user-created', ...crear],
  [200, 'user-profiles-preview', 'POST', `/api/users/${id}/profiles/preview`, csrf, { assignments: [] }],
  [200, 'history', 'GET', `/api/profiles/${id}/history`, web],
  [200, 'delegations', 'GET', '/api/profile-delegations', web],
  [200, 'delegation', 'PUT', `/api/users/${id}/profile-delegation`, csrf, { branchIds: [id], actions: ['ASSIGN'], ...motivo }],
  [403, 'forbidden', ...guardar], [403, 'beyond-own-limit', ...guardar], [409, 'profile-version-conflict', ...guardar],
  [400, 'bad-request', ...guardar], [422, 'validation-failed', ...guardar], [428, 'if-match-required', ...guardar],
  [404, 'user-not-found', ...quitarCelular], [503, 'identity-provider-unavailable', ...quitarCelular],
];

// RF-CAT: una operación por cada respuesta con ejemplo
const conClave = { ...csrf, 'Idempotency-Key': id };
const variante = { valueIds: [id], sku: 'IP15-128-NG', barcode: '0195949036057' };
const ficha = { name: 'iPhone 15', brandId: id, categoryId: id, trackingMode: 'DUAL_IMEI', taxAffectation: 'GRAVADO', variants: [variante], photoIds: [id] };
const garantia = { storeMonths: 12, manufacturerMonths: 12, extendOnRepair: true, expiringThresholdDays: 30 };
const bajar = { adjustments: [{ direction: 'DOWN', percent: '5', toWhole: true, listCode: 'PUBLICO' }], changes: [] };
const guardarPrecios = ['POST', '/api/catalog/prices', conClave, { ...bajar, basis: [{ listCode: 'PUBLICO', listVersion: 1, revision: 4 }], expectedCount: 7 }];
const guardarFicha = ['PUT', `/api/catalog/products/${id}`, etag, { ...ficha, reason: null }];
const catalogo = [
  [200, 'products', 'GET', '/api/catalog/products?q=iphone%20azul&includeInactive=true', web],
  [201, 'iphone-15', 'POST', '/api/catalog/products', conClave, ficha],
  [409, 'product-version-conflict', ...guardarFicha],
  [200, 'product-history', 'GET', `/api/catalog/products/${id}/history`, web],
  [200, 'taken-codes', 'GET', '/api/catalog/variant-codes?code=IP15-128-NG&code=0195949036057', web],
  [201, 'photo', 'POST', '/api/catalog/product-photos', csrf, 'archivo'],
  [200, 'categories', 'GET', '/api/catalog/categories', web],
  [201, 'category', 'POST', '/api/catalog/categories', csrf, { name: 'Relojes', parentId: id, attributeIds: [id] }],
  [200, 'attributes', 'GET', '/api/catalog/attributes', web],
  [201, 'attribute', 'POST', '/api/catalog/attributes', csrf, { name: 'Talla' }],
  [200, 'attribute-value', 'POST', `/api/catalog/attributes/${id}/values`, csrf, { name: '1 TB' }],
  [200, 'brands', 'GET', '/api/catalog/brands', web],
  [200, 'brand', 'PUT', `/api/catalog/brands/${id}`, etag, { name: 'Samsung', active: false }],
  [200, 'warranty-policies', 'GET', '/api/catalog/warranty-policies', web],
  [200, 'warranty-policy', 'PUT', `/api/catalog/warranty-policies/${id}`, etag, garantia],
  [200, 'variant-prices', 'GET', '/api/catalog/prices', web],
  [200, 'prices-saved', ...guardarPrecios], [409, 'prices-changed', ...guardarPrecios],
  [200, 'price-preview', 'POST', '/api/catalog/prices/preview', csrf, bajar],
  [201, 'product-import', 'POST', '/api/catalog/product-imports', csrf, 'archivo'],
  [200, 'pricing-settings', 'GET', '/api/pricing/settings', web],
  [200, 'price-list', 'PUT', '/api/pricing/lists/MAYORISTA', etag, { currency: 'PEN', taxIncluded: false }],
  [200, 'exchange-rate', 'PUT', '/api/pricing/exchange-rates/2027-02-22', etag, { rate: '3.742' }],
  [200, 'product-stock', 'GET', `/api/inventory/products/${id}/stock`, web],
  [200, 'variant-costs', 'GET', '/api/inventory/variant-costs', web],
];

// CU-08: la app va firmada por el equipo y sin token
const firma = { 'X-Device-Signature': 'mock' };
const conCodigo = ['POST', '/mobile/devices', { ...firma, 'X-Device-Key': 'mock' }, { code: 'k7m4 92qx', model: 'Motorola Moto G84' }];
const registrar = { branchId: id, use: 'CAJA', name: 'Caja 3' };
const equipos = [
  ['admin', 200, 'device-owners', 'GET', `/api/device-owners?branchId=${id}`, web],
  ['admin', 201, 'device-code', 'POST', '/api/device-codes', csrf, registrar],
  ['admin', 409, 'device-name-taken', 'POST', '/api/device-codes', csrf, registrar],
  ['admin', 200, 'devices', 'GET', '/api/devices', web],
  ['admin', 200, 'device-pending', 'GET', `/api/devices/${id}`, web],
  ['admin', 200, 'device-removed', 'GET', `/api/devices/${id}`, web],
  ['admin', 409, 'device-already-decided', 'POST', `/api/devices/${id}/approve`, csrf],
  ['mobile', 201, 'my-device-pending', ...conCodigo],
  ['mobile', 200, 'my-device-active', 'GET', '/mobile/devices/current', firma],
  ['mobile', 401, 'device-rejected', 'GET', '/mobile/devices/current', firma],
  ['mobile', 409, 'device-code-invalid', ...conCodigo], ['mobile', 429, 'device-code-wait', ...conCodigo],
  ['mobile', 422, 'device-invalid', ...conCodigo],
];

// CU-08: Mi cuenta
const conectar = ['POST', '/api/me/phone/start', csrf, { code: '123456' }];
const cuenta = [
  ['admin', 200, 'account-elena', 'GET', '/api/me/account', web],
  ['admin', 200, 'account-step', 'POST', '/api/me/password/start', csrf],
  ['admin', 422, 'phone-code-invalid', ...conectar], ['admin', 429, 'code-check-wait', ...conectar],
  ['admin', 409, 'phone-required', 'POST', '/api/me/phone/disconnect', csrf, { code: '123456' }],
  ['admin', 200, 'password-changed', 'POST', '/api/me/account-changes/settle', csrf],
  ['mobile', 200, 'account-diego', 'GET', '/mobile/me/account', app],
];

const archivo = () => {
  const partes = new FormData();
  partes.append('file', new Blob(['contenido']), 'archivo.bin');
  return partes;
};
for (const [carpeta, api, estado, nombre, method, ruta, headers, cuerpo] of [
  ...accesos.map((c) => ['access', 'admin', ...c]), ...catalogo.map((c) => ['catalog', 'admin', ...c]),
  ...equipos.map((c) => ['devices', ...c]), ...cuenta.map((c) => ['account', ...c])]) {
  test(`el mock de ${method} ${ruta} responde ${estado} ${nombre}`, async () => {
    const conArchivo = cuerpo === 'archivo';
    const r = await fetch(mocks[api].url + ruta, { method, body: conArchivo ? archivo() : cuerpo && JSON.stringify(cuerpo),
      headers: { ...headers, ...(conArchivo ? {} : { 'Content-Type': 'application/json' }), Prefer: `code=${estado}, example=${nombre}` } });
    assert.equal(r.status, estado);
    assert.deepEqual(await r.json(), ejemplo(nombre, carpeta));
  });
}

// Lo que el contrato rechaza por su forma, antes de cualquier regla del servidor (RNF-29)
const rechazados = [
  ['precio 0 (RF-CAT-E24)', 'POST', '/api/catalog/prices/preview', csrf, { adjustments: [], changes: [{ variantId: id, listCode: 'PUBLICO', amount: '0.00', revision: 1 }] }],
  ['51 % (RF-CAT-E47)', 'POST', '/api/catalog/prices/preview', csrf, { ...bajar, adjustments: [{ ...bajar.adjustments[0], percent: '51' }] }],
  ['30 meses de garantía (RF-CAT-E31)', 'PUT', `/api/catalog/warranty-policies/${id}`, etag, { ...garantia, storeMonths: 30 }],
  ['tipo de cambio 37.42 (FR-013)', 'PUT', '/api/pricing/exchange-rates/2027-02-22', etag, { rate: '37.42' }],
  ['nombre vacío (RF-CAT-E9)', 'POST', '/api/catalog/products', conClave, { ...ficha, name: ' ' }],
  ['producto nuevo sin variantes (FR-005)', 'POST', '/api/catalog/products', conClave, { ...ficha, variants: [] }],
  ['equipo sin nombre (CU-08, FR-001)', 'POST', '/api/device-codes', csrf, { ...registrar, name: ' ' }],
  ['código de cinco números (CU-08, FR-033)', 'POST', '/api/me/phone/disconnect', csrf, { code: '12345' }],
  ['equipo con otro uso (CU-08, FR-001)', 'POST', '/api/device-codes', csrf, { ...registrar, use: 'OTRO' }],
];
for (const [falta, method, ruta, headers, cuerpo] of rechazados) {
  test(`el contrato rechaza ${falta}`, async () => {
    const r = await fetch(mocks.admin.url + ruta, { method, body: JSON.stringify(cuerpo), headers: { ...headers, 'Content-Type': 'application/json' } });
    assert.equal(r.status, 422);
  });
}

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
  assert.deepEqual(readdirSync(join(contratos, 'examples', 'access')).sort(), accesos.map((c) => `${c[1]}.json`).sort());
  assert.deepEqual(readdirSync(join(contratos, 'examples', 'catalog')).sort(), catalogo.map((c) => `${c[1]}.json`).sort());
  assert.deepEqual(readdirSync(join(contratos, 'examples', 'devices')).sort(), equipos.map((c) => `${c[2]}.json`).sort());
  assert.deepEqual(readdirSync(join(contratos, 'examples', 'account')).sort(), cuenta.map((c) => `${c[2]}.json`).sort());
});

test('los vectores de cálculo son 1 000 y traen los montos de la especificación (SC-003)', () => {
  const casos = ejemplo('price-math', '.');
  assert.equal(casos.length, 1000);
  const esperado = (nombre) => casos.find((c) => c.name === nombre).expected;
  assert.equal(esperado('RF-CAT-E22').customerPays, '3355.83');
  assert.equal(esperado('RF-CAT-E44').adjusted, '3419.00');
  assert.equal(esperado('RF-CAT-E46').adjusted, '3059.15');
  assert.deepEqual([esperado('RF-CAT-E50').profit, esperado('RF-CAT-E50').profitPercent], ['375.00', 12]);
  assert.equal(esperado('RF-CAT-E51').profit, '-82.63');
});

test('los códigos de barras de ejemplo tienen el dígito de control que dicen (FR-007)', () => {
  const correcto = (c) => /^[0-9]{13}$/.test(c) && [...c].reduce((s, d, i) => s + d * (i % 2 ? 3 : 1), 0) % 10 === 0;
  for (const { input, valid, stored } of ejemplo('ean13', '.')) {
    assert.equal(correcto(input.length === 12 ? `0${input}` : input), valid, input);
    assert.equal(stored, valid ? input.padStart(13, '0') : null);
  }
});

test('el ejemplo de la firma del equipo se comprueba y su guía dice lo mismo (CU-08)', () => {
  const guia = readFileSync(join(contratos, 'device-signature.md'), 'utf8').replaceAll('\r\n', '\n');
  const resumen = (dato, forma) => createHash('sha256').update(dato).digest(forma);
  for (const c of ejemplo('device-signature', '.')) {
    const { method, target, body, authorization, idempotencyKey, ifMatch, contentType } = c.request;
    const spki = Buffer.from(c.publicKey, 'base64url');
    assert.equal(resumen(spki, 'base64url'), c.keyId);
    const texto = ['TECHSTORE-EQUIPO-1', c.keyId, method, target, c.timestamp, c.nonce, resumen(body, 'hex'),
      authorization === null ? '-' : resumen(authorization, 'hex'), idempotencyKey ?? '-', ifMatch ?? '-', contentType ?? '-'].join('\n');
    assert.equal(texto, c.signedText);
    const clave = createPublicKey({ key: spki, format: 'der', type: 'spki' });
    assert.ok(verify('sha256', Buffer.from(texto), clave, Buffer.from(c.signature, 'base64url')));
    for (const dato of [c.publicKey, c.keyId, c.nonce, c.signature, body, contentType, c.words.join(', '), `\`\`\`text\n${texto}\n\`\`\``]) {
      assert.ok(guia.includes(dato), dato);
    }
  }
});

test('los esquemas que comparten la web y la app son iguales', () => {
  const [admin, mobile] = ['admin', 'mobile'].map((a) => parse(leer(a)).components.schemas);
  for (const nombre of ['MyProfile', 'BranchRef', 'Problem', 'ValidationProblem', 'DeviceUse']) assert.deepEqual(admin[nombre], mobile[nombre]);
});

test('toda operación de la web dice qué responde sin sesión, sin permiso y si falla', () => {
  for (const [ruta, metodos] of Object.entries(parse(leer('admin')).paths)) {
    for (const [metodo, op] of Object.entries(metodos).filter(([m]) => m !== 'parameters')) {
      for (const estado of ['401', '403', '500']) assert.ok(op.responses[estado], `${metodo} ${ruta} ${estado}`);
      assert.equal(Boolean(op.security[0].csrf), metodo !== 'get', `CSRF en ${metodo} ${ruta}`);
      if (op.requestBody) for (const estado of ['400', '422']) assert.ok(op.responses[estado], `${metodo} ${ruta} ${estado}`);
      if (op.parameters?.some((p) => p.in === 'query' || /Cursor|Limit|Page|Size/.test(p.$ref))) assert.ok(op.responses['422'], `${metodo} ${ruta} 422`);
    }
  }
});

test('cada evento tiene los campos comunes y un ejemplo completo', () => {
  const archivos = readdirSync(join(contratos, 'events')).filter((f) => f.endsWith('.json'));
  assert.deepEqual(archivos, ['catalog-changed.json', 'device-changed.json', 'pricing-changed.json',
    'product-status-changed.json', 'profile-changed.json', 'user-account-changed.json', 'user-profiles-changed.json']);
  for (const archivo of archivos) {
    const { properties, required, examples: [muestra] } = JSON.parse(readFileSync(join(contratos, 'events', archivo), 'utf8'));
    // El cambio de estado no va a la auditoría: solo dice qué se puede vender
    const auditado = archivo !== 'product-status-changed.json';
    for (const campo of ['eventId', 'occurredAt', ...(auditado ? ['actor', 'kind', 'changes'] : [])]) assert.ok(required.includes(campo), `${archivo} ${campo}`);
    assert.deepEqual(Object.keys(muestra).sort(), Object.keys(properties).sort());
    if (auditado) assert.ok(properties.kind.enum.includes(muestra.kind));
  }
});

// Cada regla se prueba con un contrato que la incumple
const faltas = {
  'operation-operationId': (t) => t.replace(/ +operationId: getMyProfile\n/, ''),
  'techstore-permission': (t) => t.replace(/ +x-permission: self:view\n/, ''),
  'techstore-permission-format': (t) => t.replace('x-permission: self:view', 'x-permission: administrador'),
  'techstore-problem-json': (t) => t.replace('application/problem+json', 'application/json'),
  'oas3-valid-media-example': (t) => t.replace('displayName: Ana Torres', 'displayName: ""'),
};
const casosDeFalta = [...Object.entries(faltas),
  ['techstore-permission-format', (t) => t.replace("['user:view', 'profile:assign']", "['user:view', 'Cajero']")]];
for (const [i, [regla, romper]] of casosDeFalta.entries()) {
  test(`el lint detecta la falta ${i + 1}: ${regla}`, () => {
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
