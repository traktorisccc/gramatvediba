// Rēķinu saraksts pa ceturkšņiem un mēnešiem; numerācijas pārbaude. Izdomāti dati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grupetRekinus, aiznemtsNumurs, lielakaisNumurs } from '../src/rekinuSaraksts.js';

test('Grupas: ceturksnis → mēnesis → rindas, jaunākie augšā; dzēstie neiet kopsummās', () => {
  const g = grupetRekinus([
    { datums: '2026-10-05', nr: 25, summa: 100 },
    { datums: '2026-12-07', nr: 31, summa: 350 },
    { datums: '2026-12-01', nr: 29, summa: 0, dzests: true },
    { datums: '2026-12-01', nr: 30, summa: 50.5 },
    { datums: '2026-09-30', nr: 24, summa: 10 }
  ]);
  assert.deepEqual(g.map((x) => x.tips === 'rinda' ? x.x.nr : `${x.tips}:${x.gads}/${x.c ?? x.m}:${x.skaits}:${x.summa}`), [
    'ceturksnis:2026/4:3:500.5', 'menesis:2026/12:2:400.5', 31, 30, 29, 'menesis:2026/10:1:100', 25,
    'ceturksnis:2026/3:1:10', 'menesis:2026/9:1:10', 24
  ]);
});

test('Tukšs saraksts', () => assert.deepEqual(grupetRekinus([]), []));

test('Aizņemts numurs: rēķins vai neatbrīvots dzēstais tajā pašā gadā', () => {
  const rek = [{ nr: 31, datums: '2026-12-07' }], dz = [{ nr: 29, datums: '2026-12-01' }, { nr: 32, datums: '2026-12-07', numursAtbrivots: true }];
  assert.equal(aiznemtsNumurs(31, 2026, rek, dz), 'rēķins #31');
  assert.equal(aiznemtsNumurs(29, '2026', rek, dz), 'dzēstais rēķins #29');
  assert.equal(aiznemtsNumurs(32, 2026, rek, dz), '');            // pēdējā dzēstā numurs atbrīvots
  assert.equal(aiznemtsNumurs(31, 2027, rek, dz), '');            // jaunā gadā numerāciju var sākt no jauna
  assert.equal(lielakaisNumurs(2026, rek, dz), 31);
  assert.equal(lielakaisNumurs(2027, rek, dz), 0);
});
