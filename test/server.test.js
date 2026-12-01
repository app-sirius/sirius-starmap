'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { resolveDataPath, filterVisibleSatellites } = require('../server.js');
const OV = path.join(__dirname, '..', 'data-overrides');

test('index par langue servi en local', () => {
  assert.deepStrictEqual(resolveDataPath('/skycultures/v3/en/western/index.json'),
    { local: path.join(OV, 'skycultures/v3/western/index.en.json') });
});

test('illustrations proxifiées vers western/', () => {
  assert.deepStrictEqual(resolveDataPath('/skycultures/v3/es/western/illustrations/aquila.webp'),
    { upstream: '/skycultures/v3/western/illustrations/aquila.webp' });
});

test('langue inconnue : pas de réécriture', () => {
  assert.deepStrictEqual(resolveDataPath('/skycultures/v3/de/western/index.json'),
    { upstream: '/skycultures/v3/de/western/index.json' });
});

test('autres chemins : upstream', () => {
  assert.deepStrictEqual(resolveDataPath('/surveys/milkyway/v1/properties'),
    { upstream: '/surveys/milkyway/v1/properties' });
});

test('traversée de chemin jamais servie en local', () => {
  const r = resolveDataPath('/skycultures/v3/fr/western/../../../../server.js');
  assert.ok(!r.local, JSON.stringify(r));
});

const sat = (norad, mag) => JSON.stringify({ model: 'tle_satellite', model_data: { norad_number: norad, mag, tle: ['1', '2'] } });

test('satellites : garde ceux visibles à l\'œil nu', () => {
  const out = filterVisibleSatellites([sat(1, 3.5), sat(2, 6), sat(3, 4)].join('\n'));
  assert.deepStrictEqual(out.trim().split('\n').map(l => JSON.parse(l).model_data.norad_number), [1, 3]);
});

test('satellites : ISS, Tiangong et Hubble toujours gardés, même faibles ou sans magnitude', () => {
  const out = filterVisibleSatellites([sat(25544, 9), sat(48274, undefined), sat(20580, 8), sat(99, undefined)].join('\n'));
  assert.deepStrictEqual(out.trim().split('\n').map(l => JSON.parse(l).model_data.norad_number), [25544, 48274, 20580]);
});

test('satellites : lignes vides ou invalides ignorées', () => {
  assert.strictEqual(filterVisibleSatellites('\n{pas du json}\n' + sat(5, 1) + '\n\n').trim().split('\n').length, 1);
  assert.strictEqual(filterVisibleSatellites(''), '');
});
