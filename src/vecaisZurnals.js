// Salīdzināšana ar lietotāja veco Excel žurnālu (2020–2025 formāts: lapa pa mēnešiem; kolonnas Apraksts, Datums, Dokumenta nr.,
// Darījuma partneris, Saņemts, Piebildes). Mērķis: atrast ienākumus, kas vecajā žurnālā ir, bet rīkā nav (piemēram, maksājums ienācis
// kontā, kura izraksts nav ielādēts), un otrādi. Fails tiek nolasīts tikai atmiņā un netiek saglabāts.
import { lasitZip } from './hanzas.js';

const unesc = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const tekstsNoXml = (x) => [...x.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unesc(m[1])).join('');
const kolNr = (k) => [...k].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;

/** Nolasa visas .xlsx lapas kā šūnu tekstu masīvus: [{ nosaukums, rindas: [[teksts, ...], ...] }]. */
export async function nolasitLapas(baiti) {
  const faili = await lasitZip(baiti), dek = new TextDecoder(), teksts = (n) => faili.has(n) ? dek.decode(faili.get(n)) : null;
  const wb = teksts('xl/workbook.xml'); if (!wb) throw new Error('Šis nav Excel (.xlsx) fails.');
  const rels = teksts('xl/_rels/workbook.xml.rels') || '';
  const merki = new Map([...rels.matchAll(/<Relationship\s[^>]*>/g)].map((m) => [/\bId="([^"]+)"/.exec(m[0])?.[1], /\bTarget="([^"]+)"/.exec(m[0])?.[1]]));
  const sst = [...(teksts('xl/sharedStrings.xml') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => tekstsNoXml(m[1]));
  const lapas = [];
  for (const m of wb.matchAll(/<sheet\s[^>]*>/g)) {
    const nosaukums = unesc(/\bname="([^"]*)"/.exec(m[0])?.[1] || ''), rid = /\br:id="([^"]+)"/.exec(m[0])?.[1], merkis = merki.get(rid);
    const cels = merkis ? (merkis.startsWith('/') ? merkis.slice(1) : 'xl/' + merkis.replace(/^\.\//, '')) : null, xml = cels && teksts(cels);
    if (!xml) continue;
    const rindas = [];
    for (const c of xml.matchAll(/<c r="([A-Z]+)(\d+)"((?:\s[^>]*?)?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const [, kol, rinda, attr, iekss = ''] = c, t = /\st="([^"]*)"/.exec(attr)?.[1];
      let v = '';
      if (t === 's') v = sst[Number(/<v>([\s\S]*?)<\/v>/.exec(iekss)?.[1])] ?? '';
      else if (t === 'inlineStr') v = tekstsNoXml(/<is>([\s\S]*?)<\/is>/.exec(iekss)?.[1] ?? '');
      else { const x = /<v>([\s\S]*?)<\/v>/.exec(iekss)?.[1]; v = x !== undefined ? unesc(x) : ''; }
      ((rindas[Number(rinda) - 1] ??= [])[kolNr(kol)]) = v;
    }
    lapas.push({ nosaukums, rindas: Array.from(rindas, (r) => r || []) });
  }
  return lapas;
}

const bezGarumzimem = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const skaitlis = (v) => { const t = String(v ?? '').replace(/[\s €]/g, '').replace(',', '.'); if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return null; return Number(t); };
/** Datums: Excel sērijas numurs vai teksts dd.mm.gggg / gggg-mm-dd. */
export function datumsNoSunas(v) {
  const t = String(v ?? '').trim(); if (!t) return '';
  if (/^\d{5}(\.\d+)?$/.test(t)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(t)) * 864e5); return d.toISOString().slice(0, 10); }
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2}|\d{4})\.?$/.exec(t); if (!m) return '';
  const g = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]), mm = String(Number(m[2])).padStart(2, '0'), dd = String(Number(m[1])).padStart(2, '0');
  return `${g}-${mm}-${dd}`;
}

/**
 * Izvelk ienākumu ierakstus no lapām. Galvenes rinda ir tā, kurā ir „Apraksts”, „Datums” un „Saņemts”.
 * Atgriež { ieraksti: [{ datums, nr, partneris, apraksts, summa, piebildes, lapa }], lapuSkaits (ar atrastu galveni) }.
 */
export function ierakstiNoLapam(lapas) {
  const ieraksti = []; let lapuSkaits = 0;
  for (const lapa of lapas) {
    let kol = null, bijaGalvene = false;
    for (const r of lapa.rindas) {
      const n = Array.from(r, bezGarumzimem), atrast = (f) => n.findIndex(f);
      const ap = atrast((x) => x === 'apraksts'), dat = atrast((x) => x === 'datums'), san = atrast((x) => x === 'sanemts' || x.startsWith('sanemts'));
      if (ap >= 0 && dat >= 0 && san >= 0) {
        kol = { ap, dat, san, nr: atrast((x) => x.startsWith('dokumenta nr') || x === 'dok. nr.' || x === 'nr.'), par: atrast((x) => x.includes('partner')), pie: atrast((x) => x.startsWith('piebild')) };
        bijaGalvene = true; continue;
      }
      if (!kol) continue;
      const datums = datumsNoSunas(r[kol.dat]), summa = skaitlis(r[kol.san]);
      if (!datums || summa === null || summa <= 0) continue;
      ieraksti.push({ datums, nr: kol.nr >= 0 ? String(r[kol.nr] ?? '').trim() : '', partneris: kol.par >= 0 ? String(r[kol.par] ?? '').trim() : '', apraksts: String(r[kol.ap] ?? '').trim(),
        summa: Math.round(summa * 100) / 100, piebildes: kol.pie >= 0 ? String(r[kol.pie] ?? '').trim() : '', lapa: lapa.nosaukums });
    }
    if (bijaGalvene) lapuSkaits++;
  }
  return { ieraksti, lapuSkaits };
}

const dienuStarpiba = (a, b) => Math.abs(Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5));

/**
 * Salīdzina vecā žurnāla ierakstus ar rīka ienākumiem (tikai tiem gadiem, kurus žurnāls aptver).
 * rika: [{ datums, summa, partneris?, ... }] — SD ienākumi un ienākumi, kur nodokli samaksāja cits.
 * Atbilstība: tā pati summa (±0,005) un datums ne tālāk kā `dienas` dienas; vispirms tuvākie.
 * Atgriež { tikaiZurnala, tikaiRika, sakrit }.
 */
export function salidzinatZurnalu(zurnala, rika, { dienas = 10 } = {}) {
  const gadi = new Set(zurnala.map((e) => e.datums.slice(0, 4)));
  const kandidati = rika.filter((e) => gadi.has(e.datums.slice(0, 4)));
  const pari = [];
  zurnala.forEach((z, i) => kandidati.forEach((r, j) => { if (Math.abs(z.summa - r.summa) < 0.005) { const d = dienuStarpiba(z.datums, r.datums); if (d <= dienas) pari.push({ i, j, d }); } }));
  pari.sort((a, b) => a.d - b.d || a.i - b.i);
  const zIzm = new Set(), rIzm = new Set();
  for (const p of pari) if (!zIzm.has(p.i) && !rIzm.has(p.j)) { zIzm.add(p.i); rIzm.add(p.j); }
  return { sakrit: zIzm.size, tikaiZurnala: zurnala.filter((_, i) => !zIzm.has(i)), tikaiRika: kandidati.filter((_, j) => !rIzm.has(j)) };
}

/** Dokumenta numura skaitliskā daļa: „007”, „Nr. 25”, „#22” → 7, 25, 22; citādi null. */
export function numursNoTeksta(t) { const m = /(\d{1,6})\s*$/.exec(String(t ?? '').trim()); return m ? Number(m[1]) : null; }

/**
 * Numuru iztrūkumi starp mazāko un lielāko numuru (piemēram, ir 1, 3, 7 → trūkst 2, 4, 5, 6).
 * Trūkstošais numurs var nozīmēt rēķinu, kas samaksāts citā kontā un nav ienācis rīkā, vai nenodarbinātu numuru.
 */
export function numuruIztrukumi(numuri) {
  const k = [...new Set(numuri.filter((x) => Number.isInteger(x) && x > 0))].sort((a, b) => a - b);
  if (k.length < 2) return [];
  const ir = new Set(k), rez = [];
  for (let x = k[0] + 1; x < k[k.length - 1]; x++) if (!ir.has(x)) rez.push(x);
  return rez;
}
