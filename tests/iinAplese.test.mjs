// Tekošā gada IIN aplēse: pieņēmumi no iepriekšējā gada (D09, D08) un decembra padoms par iemaksām pensiju fondos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gadaDeklaracija, ieprPienemumi, aipRezerve } from '../src/calc.js';

const n = JSON.parse(readFileSync(new URL('../rules/2026.json', import.meta.url)));
const bazes = { d3Apliekamie: 12000, d1Apliekamie: 0, d1Ieturetais: 0, citiNodokli: 0, vsaoi: 2000 };

test('bez iepriekšējā gada pieņēmumiem aplēse nemainās', () => {
  const p = ieprPienemumi({}, null);
  assert.deepEqual(p, { dzivibasIemaksas: 0, attaisnotie: 0, pienemts: { dzivibas: false, attaisnotie: false } });
});

test('tukši lauki tiek aizpildīti ar iepriekšējā gada AIP iemaksām un pārnestajiem attaisnotajiem izdevumiem', () => {
  const iepr = { g: { dzivibasIemaksas: '1 000,00' }, d: { attaisnotieParnests: 1250 } };
  const p = ieprPienemumi({}, iepr);
  assert.equal(p.dzivibasIemaksas, 1000); assert.equal(p.attaisnotie, 1250);
  assert.deepEqual(p.pienemts, { dzivibas: true, attaisnotie: true });
  const bez = gadaDeklaracija({ ...bazes, dzivibasIemaksas: 0, attaisnotie: 0 }, n);
  const ar = gadaDeklaracija({ ...bazes, dzivibasIemaksas: p.dzivibasIemaksas, attaisnotie: p.attaisnotie }, n);
  assert.equal(ar.r9, 1000); assert.equal(ar.r8, 600);                 // D09 līdz 10 % no D01, D08 līdz 600 €
  assert.ok(ar.r18 < bez.r18);                                          // IIN aplēse ir mazāka (precīzāka)
  assert.equal(Math.round((bez.r18 - ar.r18) * 100) / 100, Math.round(((600 + 1000) * 0.255) * 100) / 100);
});

test('lietotāja ievadītā vērtība (arī 0) netiek aizstāta ar pieņēmumu', () => {
  const iepr = { g: { dzivibasIemaksas: 1000 }, d: { attaisnotieParnests: 1250 } };
  const p = ieprPienemumi({ dzivibasIemaksas: '0', attaisnotie: '300' }, iepr);
  assert.equal(p.dzivibasIemaksas, 0); assert.equal(p.attaisnotie, 300);
  assert.deepEqual(p.pienemts, { dzivibas: false, attaisnotie: false });
});

test('decembra padoms: cik vēl var atskaitīt un cik IIN tas ietaupa', () => {
  const d = gadaDeklaracija({ ...bazes, dzivibasIemaksas: 400, attaisnotie: 0 }, n);   // D01 = 12000 → griesti 1200
  const r = aipRezerve(d, n);
  assert.equal(r.griesti, 1200); assert.equal(r.velVar, 800); assert.equal(r.likme, 25.5); assert.equal(r.ietaupijums, 204);
  const pilns = aipRezerve(gadaDeklaracija({ ...bazes, dzivibasIemaksas: 5000, attaisnotie: 0 }, n), n);
  assert.equal(pilns.velVar, 0);
});
