// Gada noteikumi: sākuma vērtības + lietotāja labojumi. Izdomāti skaitļi, izņemot īstos noteikumu failus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gadaNoteikumi, jaunsIeraksts, izmainas, parbauditVertibu, vajagAtgadinajumu, LAUKI } from '../src/noteikumi.js';
const lasit = (g) => JSON.parse(readFileSync(new URL(`../rules/${g}.json`, import.meta.url)));
const F = { 2025: lasit(2025), 2026: lasit(2026), 2027: lasit(2027) };

test('2027. gada fails: minimālā alga 820, neapliekamais minimums 570, pārējais no 2026, nepārbaudītie atzīmēti', () => {
  assert.equal(F[2027].minimalaAlga, 820);
  assert.equal(F[2027].neapliekamaisMinimumsMenesi, 570);
  for (const k of ['vsaoiLikme', 'iinLikme', 'iinSlieksnis', 'iinAugstaLikme', 'd3Rindas', 'dRindas']) assert.deepEqual(F[2027][k], F[2026][k], k);
  const x = gadaNoteikumi(F, {}, 2027);
  assert.equal(x.provizoriski, false);
  assert.ok(x.parbaudit.includes('vsaoiLikme') && !x.parbaudit.includes('minimalaAlga'));
  for (const [k] of LAUKI) assert.equal(typeof F[2027][k], 'number', k);
});

test('Lietotāja labojums pārraksta faila vērtību un ir atzīmēts', () => {
  const x = gadaNoteikumi(F, { 2026: { minimalaAlga: 790 } }, 2026);
  assert.equal(x.n.minimalaAlga, 790);
  assert.deepEqual(x.labotie, ['minimalaAlga']);
  assert.match(x.n.avots, /ar taviem labojumiem/);
  assert.equal(x.n.vsaoiLikme, F[2026].vsaoiLikme);
});

test('Rīkā izveidots gads (bez faila): no bāzes gada, visi lauki jāpārbauda līdz saglabāšanai', () => {
  const x = gadaNoteikumi(F, { 2028: { bazesGads: 2027, izveidots: '2027-12-01' } }, 2028);
  assert.equal(x.provizoriski, false); assert.equal(x.izveidotsRika, true); assert.equal(x.n.minimalaAlga, 820);
  assert.equal(x.parbaudit.length, LAUKI.length);
  assert.deepEqual(x.n.dRindas, F[2027].dRindas);
  const y = gadaNoteikumi(F, { 2028: { bazesGads: 2027, minimalaAlga: 860, parbaudits: '2027-12-02' } }, 2028);
  assert.equal(y.n.minimalaAlga, 860); assert.deepEqual(y.parbaudit, []); assert.deepEqual(y.labotie, ['minimalaAlga']);
});

test('Gads bez faila un bez ieraksta: tuvākais gads, provizoriski', () => {
  const x = gadaNoteikumi(F, {}, 2029);
  assert.equal(x.provizoriski, true); assert.equal(x.no, 2027);
});

test('Saglabājot glabā tikai atšķirības; „atjaunot sākotnējo” = vērtība kā failā', () => {
  const ier = jaunsIeraksts(F[2026], { ...F[2026], minimalaAlga: 790 }, { bazesGads: 2026 }, { parbaudits: '2026-12-07' });
  assert.deepEqual(ier, { bazesGads: 2026, minimalaAlga: 790, parbaudits: '2026-12-07' });
  assert.deepEqual(jaunsIeraksts(F[2026], { ...F[2026] }), {});
  assert.deepEqual(izmainas(F[2026], { ...F[2026], minimalaAlga: 820 }).map((x) => [x.k, x.no, x.uz]), [['minimalaAlga', 780, 820]]);
});

test('Ievades pārbaude', () => {
  assert.equal(parbauditVertibu('minimalaAlga', 0), 'jābūt lielākam par 0');
  assert.equal(parbauditVertibu('vsaoiLikme', 120), 'procentiem jābūt līdz 100');
  assert.equal(parbauditVertibu('vsaoiLikme', NaN), 'jābūt skaitlim, ne mazākam par 0');
  assert.equal(parbauditVertibu('pensijuLikme', 10), '');
});

test('Atgādinājums no 1. decembra, ja nākamajam gadam nav noteikumu', () => {
  assert.equal(vajagAtgadinajumu(F, {}, '2027-11-30'), null);
  assert.equal(vajagAtgadinajumu(F, {}, '2027-12-01'), 2028);
  assert.equal(vajagAtgadinajumu(F, { 2028: { bazesGads: 2027 } }, '2027-12-01'), null);
  assert.equal(vajagAtgadinajumu(F, {}, '2028-01-05'), 2028);           // gads jau sācies bez noteikumiem
  assert.equal(vajagAtgadinajumu(F, {}, '2026-12-07'), null);           // 2027. gada fails ir
});
