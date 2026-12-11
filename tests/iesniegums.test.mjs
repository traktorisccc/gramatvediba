import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { menesuIenakumi, ceturksnaZinojums } from '../src/calc.js';
import { iesniegumaTeksts } from '../src/iesniegums.js';

const n = JSON.parse(readFileSync(new URL('../rules/2026.json', import.meta.url)));

test('iesnieguma teksts: mēneši, starpība, pielikumi (izdomāti dati)', () => {
  const ier = [{ datums: '2026-04-10', summa: 5000, veids: '90.13', kategorija: 'sd', partneris: 'Anna Paraugs SIA' }, { datums: '2026-05-12', summa: 870, veids: '90.13', kategorija: 'sd', partneris: 'Anna Paraugs SIA' }];
  const z = ceturksnaZinojums(menesuIenakumi(ier, 2026), 2, n);
  const t = iesniegumaTeksts({ gads: 2026, ceturksnis: 2, z, iesniegtaisKopa: 100, ieraksti: ier });
  assert.match(t, /precizēt 2026\. gada 2\. ceturkšņa/);
  assert.match(t, /aprīlis: ienākums 2500,00 €/);
  assert.match(t, /maijs: ienākums 435,00 €/);
  assert.match(t, new RegExp(`kopā: ${z.jaMaksa.toFixed(2).replace('.', ',')} €`));
  assert.match(t, /Iesniegtajā ziņojumā: 100,00 €\. Starpība: \+/);
  assert.match(t, /10\.04\.2026\. Anna Paraugs SIA: 5000,00 €/);
  assert.match(t, /Pielikumi:/); assert.match(t, /Sarakste|Pašnodarbinātā vai darba ņēmēja ziņojums/);
});

test('iesnieguma teksts: negatīva starpība', () => {
  const z = ceturksnaZinojums(menesuIenakumi([], 2026), 1, n);
  assert.match(iesniegumaTeksts({ gads: 2026, ceturksnis: 1, z, iesniegtaisKopa: 100 }), /Starpība: −100,00 €/);
});
