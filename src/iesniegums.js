// Iesnieguma teksta sagatave VID (EDS „Sarakste ar VID”) par ceturkšņa pašnodarbinātā ziņojuma precizēšanu pēc labošanas termiņa.
// Tīra funkcija: no rīka aprēķina izveido tekstu ar pareizajiem skaitļiem pa mēnešiem, starpību un pielikumu sarakstu.
import { r2 } from './calc.js';

const MENESI = ['janvāris', 'februāris', 'marts', 'aprīlis', 'maijs', 'jūnijs', 'jūlijs', 'augusts', 'septembris', 'oktobris', 'novembris', 'decembris'];
const eds = (x) => r2(x).toFixed(2).replace('.', ',');
const datumsLv = (iso) => iso.split('-').reverse().join('.') + '.';

/**
 * z: ceturksnaZinojums(...) rezultāts (precizētais, pareizais aprēķins)
 * iesniegtaisKopa: summa, kas bija iesniegtajā ziņojumā (samaksas[…].zinots)
 * ieraksti: [{ datums, partneris, summa }] — ceturkšņa ieņēmumi pēc naudas saņemšanas dienas
 */
export function iesniegumaTeksts({ gads, ceturksnis, z, iesniegtaisKopa, ieraksti = [] }) {
  const starpiba = r2(z.jaMaksa - iesniegtaisKopa);
  const rindas = z.rindas.map((m) => `${MENESI[m.menesis - 1]}: ienākums ${eds(m.ienakums)} €; VSAOI objekts ${eds(m.objekts)} €, iemaksas ${eds(m.vsaoi)} €; pensiju objekts ${eds(m.pensObjekts)} €, iemaksas 10 % ${eds(m.pens)} €`);
  const maksajumi = [...ieraksti].sort((a, b) => a.datums.localeCompare(b.datums)).map((e) => `${datumsLv(e.datums)} ${e.partneris}: ${eds(e.summa)} €`);
  return [
    `Lūgums atļaut precizēt ${gads}. gada ${ceturksnis}. ceturkšņa pašnodarbinātā ziņojumu`,
    '',
    'Kļūdas būtība: [ieraksti, kas tieši bija nepareizi, piemēram, kuram mēnesim un kāda summa ziņojumā norādīta nepareizi un kāpēc].',
    '',
    'Pareizais aprēķins (precizētais ziņojums):',
    ...rindas,
    `Aprēķinātās iemaksas ceturksnī kopā: ${eds(z.jaMaksa)} €.`,
    `Iesniegtajā ziņojumā: ${eds(iesniegtaisKopa)} €. Starpība: ${starpiba >= 0 ? '+' : '−'}${eds(Math.abs(starpiba))} €.`,
    '',
    `Ieņēmumi ${ceturksnis}. ceturksnī (pēc naudas saņemšanas dienas):`,
    ...(maksajumi.length ? maksajumi : ['—']),
    '',
    'Pielikumi:',
    '1. Precizētā ziņojuma drukas versija.',
    '2. Bankas izraksts par attiecīgajiem maksājumiem.',
    '3. Rēķins un līgums, uz kura pamata maksājums saņemts.',
    '',
    `Vienlaikus iesniedzu precizētu ${gads}. gada ienākumu deklarāciju (D3 un D lapas 06. rinda pēc precizētā ziņojuma).`,
    '',
    'Kā sagatavot precizētā ziņojuma veidlapu EDS: Dokumenti → Izveidot jaunu dokumentu → No veidlapas → VSAOI dokumenti → Pašnodarbinātā vai darba ņēmēja ziņojums → Pārbaudīt un saglabāt → Dokumenta drukas versija.'
  ].join('\n');
}
