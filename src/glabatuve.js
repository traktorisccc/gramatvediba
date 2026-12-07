// Datu glabāšana. 1. posmā: pārlūka localStorage. 2. posmā šo failu aizstās Google Drive versija ar tādu pašu saskarni.
export const ATSLEGA = 'gramatvediba:dati';
// Teksts, ko šis logs pēdējo nolasīja vai ierakstīja. Ja pārlūka atmiņā ir cits, datus mainījis cits logs
// (piem., PWA un cilne vienā pārlūkā): tad vecā loga kopija nedrīkst pārrakstīt jaunākos datus.
let zinamais = null;
const lasit = () => { try { return localStorage.getItem(ATSLEGA); } catch { return zinamais; } };
export const mainitsCitaLoga = () => lasit() !== zinamais;

export const TUKSI_DATI = () => ({
  versija: 1,
  profils: { vards: '', personasKods: '', adrese: { iela: '', pilseta: '', indekss: '', valsts: 'LV' }, iban: '', bic: '', epasts: '', vieta: 'Rīgā', logo: '', nakamaisNr: 1 },
  pasutitaji: [], rekini: [], autorligumi: [], darijumi: [], maksataji: {},
  dzestieRekini: [], // { id, nr, datums, pasutitajsId, summa, dzests, numursAtbrivots, faili: [{ id, nosaukums, parvietots }] }
  samaksas: {},  // '2026-C1' → { zinots, maksajumi: [{ summa, datums }] }: atzīmes „Iesniegts un samaksāts”
  konti: {},     // IBAN → { nosaukums }
  izraksti: {},  // 'IBAN|no|lidz' → { konts, no, lidz }: ielādētie izraksti
  noteikumi: {}, // gads → lietotāja gada noteikumu labojumi (sk. noteikumi.js)
  gadi: {} // gads → { d1Apliekamie, d1Ieturetais, citiNodokli, dzivibasIemaksas, attaisnotie, vsaoiDeklareta }
});

export function ieladet() {
  try {
    const s = localStorage.getItem(ATSLEGA);
    zinamais = s;
    if (!s) return TUKSI_DATI();
    const d = JSON.parse(s), t = TUKSI_DATI();
    return { ...t, ...d, profils: { ...t.profils, ...d.profils, adrese: { ...t.profils.adrese, ...(d.profils?.adrese || {}) } } };
  } catch { return TUKSI_DATI(); }
}

export function saglabat(dati) {
  try { const t = JSON.stringify(dati); localStorage.setItem(ATSLEGA, t); zinamais = t; return true; } catch { return false; }
}

export function eksportet(dati) { return JSON.stringify({ ...dati, eksportets: new Date().toISOString() }, null, 1); }

export function importet(teksts) {
  const d = JSON.parse(teksts);
  if (!d || d.versija !== 1 || !Array.isArray(d.rekini)) throw new Error('Šis nav grāmatvedības rīka datu fails.');
  return d;
}
