// Rēķinu saraksts pa ceturkšņiem un mēnešiem (jaunākie augšā). Tīras funkcijas, bez saskarnes.

/**
 * ieraksti: [{ datums: 'GGGG-MM-DD', nr, summa, dzests? }] — rēķini un dzēsto rēķinu rindas.
 * Atgriež secīgu sarakstu zīmēšanai:
 *   { tips: 'ceturksnis', gads, c, skaits, summa }
 *   { tips: 'menesis', gads, m, skaits, summa }      (m: 1–12)
 *   { tips: 'rinda', x }                              (x: sākotnējais ieraksts)
 * Skaitā un summā ir tikai nedzēstie rēķini.
 */
export function grupetRekinus(ieraksti) {
  const sak = [...ieraksti].sort((a, b) => String(b.datums || '').localeCompare(String(a.datums || '')) || (Number(b.nr) || 0) - (Number(a.nr) || 0));
  const kopa = new Map();                                       // 'G-Cc' / 'G-Mm' → { skaits, summa }
  const pieskaitit = (k, x) => { const v = kopa.get(k) || { skaits: 0, summa: 0 }; if (!x.dzests) { v.skaits++; v.summa = Math.round((v.summa + (Number(x.summa) || 0)) * 100) / 100; } kopa.set(k, v); };
  const atsl = (x) => { const g = Number(String(x.datums).slice(0, 4)), m = Number(String(x.datums).slice(5, 7)); return { g, m, c: Math.ceil(m / 3) }; };
  for (const x of sak) { const { g, m, c } = atsl(x); pieskaitit(`${g}-C${c}`, x); pieskaitit(`${g}-M${m}`, x); }
  const rez = []; let pedC = '', pedM = '';
  for (const x of sak) {
    const { g, m, c } = atsl(x);
    if (`${g}-C${c}` !== pedC) { pedC = `${g}-C${c}`; pedM = ''; rez.push({ tips: 'ceturksnis', gads: g, c, ...kopa.get(pedC) }); }
    if (`${g}-M${m}` !== pedM) { pedM = `${g}-M${m}`; rez.push({ tips: 'menesis', gads: g, m, ...kopa.get(pedM) }); }
    rez.push({ tips: 'rinda', x });
  }
  return rez;
}

/**
 * Vai rēķina numurs ir aizņemts gadā: ir rēķins ar tādu numuru vai dzēsts rēķins, kura numurs nav atbrīvots.
 * Atgriež aprakstu (piem. „rēķins #29”) vai ''.
 */
export function aiznemtsNumurs(nr, gads, rekini = [], dzestie = []) {
  const g = String(gads), n = Number(nr);
  if (rekini.some((r) => Number(r.nr) === n && String(r.datums).slice(0, 4) === g)) return `rēķins #${n}`;
  if (dzestie.some((x) => !x.numursAtbrivots && Number(x.nr) === n && String(x.datums).slice(0, 4) === g)) return `dzēstais rēķins #${n}`;
  return '';
}

/** Lielākais gadā izmantotais numurs (rēķini un neatbrīvotie dzēstie). */
export function lielakaisNumurs(gads, rekini = [], dzestie = []) {
  const g = String(gads);
  return Math.max(0, ...rekini.filter((r) => String(r.datums).slice(0, 4) === g).map((r) => Number(r.nr) || 0),
    ...dzestie.filter((x) => !x.numursAtbrivots && String(x.datums).slice(0, 4) === g).map((x) => Number(x.nr) || 0));
}
