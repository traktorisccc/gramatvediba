// Salīdzināšana ar veco Excel žurnālu: izdomāti dati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { xlsxFails } from '../src/xlsx.js';
import { nolasitLapas, ierakstiNoLapam, salidzinatZurnalu, datumsNoSunas, numursNoTeksta, numuruIztrukumi } from '../src/vecaisZurnals.js';

const galva = ['Apraksts', 'Datums', 'Dokumenta nr.', 'Darījuma partneris', 'Saņemts', 'Piebildes'];
const dat = (iso) => ({ v: iso, s: 'datums' });
const lapa = (nosaukums, rindas) => ({ nosaukums, platumi: [30, 12, 12, 30, 12, 20], rindas });
const fails = () => xlsxFails([
  lapa('Janvāris', [['Ieņēmumu un izdevumu žurnāls 2025'], [], galva, ['Autoratlīdzība', dat('2025-01-14'), '001', 'Teātris A', 1334], ['Kopā', null, null, null, 1334]]),
  lapa('Aprīlis', [galva, ['Video darbs', dat('2025-04-22'), '007', 'Opera B', 5300, 'citā kontā'], ['Autoratlīdzība', dat('2025-04-30'), '008', 'Skola C', 200.5]])
]);

test('xlsx lapu nolasīšana un žurnāla ierakstu izvilkšana', async () => {
  const lapas = await nolasitLapas(fails());
  assert.deepEqual(lapas.map((l) => l.nosaukums), ['Janvāris', 'Aprīlis']);
  const { ieraksti, lapuSkaits } = ierakstiNoLapam(lapas);
  assert.equal(lapuSkaits, 2);
  assert.deepEqual(ieraksti.map((e) => [e.datums, e.nr, e.partneris, e.summa]), [['2025-01-14', '001', 'Teātris A', 1334], ['2025-04-22', '007', 'Opera B', 5300], ['2025-04-30', '008', 'Skola C', 200.5]]);
  assert.equal(ieraksti[1].piebildes, 'citā kontā');                 // rinda „Kopā” bez datuma netiek ņemta
});

test('datumi: sērijas numurs, dd.mm.gggg un gggg-mm-dd', () => {
  assert.equal(datumsNoSunas('45671'), '2025-01-14'); assert.equal(datumsNoSunas('5.4.2025'), '2025-04-05'); assert.equal(datumsNoSunas('2025-04-05'), '2025-04-05'); assert.equal(datumsNoSunas('abc'), '');
});

test('salīdzināšana: kas ir tikai žurnālā un kas tikai rīkā', () => {
  const zurnala = [{ datums: '2025-01-14', summa: 1334, nr: '001' }, { datums: '2025-04-22', summa: 5300, nr: '007' }, { datums: '2025-04-30', summa: 200.5, nr: '008' }];
  const rika = [{ datums: '2025-01-15', summa: 1334 }, { datums: '2025-04-30', summa: 200.5 }, { datums: '2025-06-01', summa: 99 }, { datums: '2026-02-01', summa: 10 }];
  const x = salidzinatZurnalu(zurnala, rika);
  assert.equal(x.sakrit, 2);
  assert.deepEqual(x.tikaiZurnala.map((e) => e.nr), ['007']);        // maksājums citā kontā, rīkā nav
  assert.deepEqual(x.tikaiRika.map((e) => e.summa), [99]);           // 2026. gads žurnālā nav aptverts, tāpēc netiek salīdzināts
});

test('viena rīka ieraksta nevar sakrist ar diviem žurnāla ierakstiem', () => {
  const x = salidzinatZurnalu([{ datums: '2025-03-01', summa: 100 }, { datums: '2025-03-02', summa: 100 }], [{ datums: '2025-03-01', summa: 100 }]);
  assert.equal(x.sakrit, 1); assert.equal(x.tikaiZurnala.length, 1);
});

test('numuru iztrūkumi', () => {
  assert.equal(numursNoTeksta('Nr. 025'), 25); assert.equal(numursNoTeksta('#22'), 22); assert.equal(numursNoTeksta('007'), 7); assert.equal(numursNoTeksta('—'), null);
  assert.deepEqual(numuruIztrukumi([1, 3, 7]), [2, 4, 5, 6]); assert.deepEqual(numuruIztrukumi([5]), []); assert.deepEqual(numuruIztrukumi([1, 2, 3]), []);
});
