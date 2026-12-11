// Lekcija ar autorlīgumu: tikai brīdinājums (norma 0), neliedz nosacītos izdevumus pārējiem ienākumiem.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { menesuIenakumi, d3 } from '../src/calc.js';
import { zurnals } from '../src/zurnals.js';
import { DARBA_VEIDI } from '../src/darbaVeidi.js';

const ier = (datums, summa, veids = '90.13') => ({ datums, summa, veids, kategorija: 'sd', partneris: 'Anna Paraugs' });

test('parastiem ienākumiem nosacītie izdevumi ir 50 %', () => {
  const x = d3([ier('2026-02-10', 1000), ier('2026-08-10', 2000)], 2026);
  assert.equal(x.ienemumi, 3000); assert.equal(x.izdevumi, 1500); assert.equal(x.apliekamie, 1500);
});

test('lekcija kā pakalpojums vairs nav darba veids', () => {
  assert.equal(DARBA_VEIDI['lekcija-pakalpojums'], undefined);
});

test('lekcija ar autorlīgumu: norma 0, jāizvērtē, bet pārējiem ienākumiem 50 % paliek', () => {
  assert.equal(DARBA_VEIDI['lekcija-autorligums'].norma, 0);
  assert.ok(DARBA_VEIDI['lekcija-autorligums'].jaIzverte);
  const visi = [ier('2026-02-10', 1000), ier('2026-04-10', 400, 'lekcija-autorligums'), ier('2026-09-10', 2000)];
  const x = d3(visi, 2026);
  assert.equal(x.ienemumi, 3400); assert.equal(x.izdevumi, 1500);
  assert.equal(menesuIenakumi(visi, 2026)[1].nosacitie, 500);
});

test('darbnīca ar autordarbu un autorlīgumu: 50 %', () => {
  assert.equal(DARBA_VEIDI['darbnica-autordarbs'].norma, 50);
  assert.equal(d3([ier('2026-04-10', 800, 'darbnica-autordarbs')], 2026).izdevumi, 400);
});

test('žurnālā lekcijas ar autorlīgumu rinda ir ar normu 0, pārējās ar 50 %', () => {
  const z = zurnals([ier('2026-02-10', 1000), ier('2026-05-05', 150, 'lekcija-autorligums')], [], 2026);
  assert.equal(z.ceturksni[0].rindas[0].norma, 50);
  assert.equal(z.ceturksni[1].rindas[0].norma, 0);
  assert.equal(z.kopa.nosacitie, 500);
});
