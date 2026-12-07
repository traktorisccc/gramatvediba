// Gada noteikumi: sākuma vērtības no rules/<gads>.json + lietotāja labojumi (dati.noteikumi). Tīras funkcijas.
//
// dati.noteikumi: { '<gads>': { <lauks>: skaitlis, …, bazesGads?, izveidots?, parbaudits? } }
//   — glabā tikai vērtības, kas atšķiras no sākuma vērtībām; bazesGads — gads, no kura nokopēts, ja tam gadam nav faila;
//   parbaudits — datums, kad lietotājs saglabāja (tad „jāpārbauda” atzīmes vairs nerāda).

/** Labojamie lauki: [atslēga, nosaukums, mērvienība, skaidrojums, kur pārbaudīt]. Secība = secība saskarnē. */
export const LAUKI = [
  ['minimalaAlga', 'Minimālā alga mēnesī', '€', 'VSAOI pilnā likme tiek rēķināta no mēneša ienākuma līdz šai summai.', 'MK noteikumi Nr. 656 (lm.gov.lv „Minimālā darba alga”)'],
  ['vsaoiLikme', 'VSAOI likme pašnodarbinātajam', '%', 'Likme no ienākuma līdz minimālajai algai.', 'vid.gov.lv „Pašnodarbinātā obligātās iemaksas”'],
  ['pensijuLikme', 'Pensiju apdrošināšanas likme', '%', 'No ienākuma virs minimālās algas (vai no visa ienākuma, ja tas mazāks par minimālo algu).', 'likums „Par valsts sociālo apdrošināšanu”, vid.gov.lv'],
  ['neapliekamaisMinimumsMenesi', 'Neapliekamais minimums mēnesī', '€', 'Gada deklarācijā (D lapā) tiek ņemts × 12.', 'likums „Par iedzīvotāju ienākuma nodokli”, vid.gov.lv'],
  ['iinLikme', 'IIN likme', '%', 'Gada apliekamajam ienākumam līdz slieksnim.', 'likums „Par iedzīvotāju ienākuma nodokli”'],
  ['iinSlieksnis', 'IIN slieksnis gadā', '€', 'Ienākumam virs šīs summas piemēro augstāko likmi.', 'likums „Par iedzīvotāju ienākuma nodokli”'],
  ['iinAugstaLikme', 'IIN augstākā likme', '%', 'Ienākuma daļai virs sliekšņa.', 'likums „Par iedzīvotāju ienākuma nodokli”'],
  ['attaisnotieMaxPersonai', 'Attaisnoto izdevumu limits gadā', '€', 'Izglītība, ārstniecība u. c.; pārējo pārnes uz nākamajiem gadiem.', 'vid.gov.lv „Attaisnotie izdevumi”'],
  ['dzivibasApdrosinasanaMaxDala', 'Pensiju fondi un dzīvības apdrošināšana: daļa no ienākuma', '%', 'Iemaksas samazina apliekamo ienākumu ne vairāk kā par šo daļu.', 'likums „Par iedzīvotāju ienākuma nodokli”'],
  ['dzivibasApdrosinasanaMaxSumma', 'Pensiju fondi un dzīvības apdrošināšana: maksimums gadā', '€', '', 'likums „Par iedzīvotāju ienākuma nodokli”'],
  ['iinVienaMaksajumaRobeza', 'IIN viena maksājuma robeža', '€', 'Ja IIN pēc deklarācijas ir lielāks, to var maksāt trīs daļās.', 'vid.gov.lv „Gada ienākumu deklarācija”']
];
const ATSLEGAS = LAUKI.map((l) => l[0]);
const tuvakais = (faili, gads) => Object.keys(faili).map(Number).sort((a, b) => Math.abs(a - gads) - Math.abs(b - gads) || b - a)[0];

/**
 * Gada noteikumi, ko lieto aprēķini.
 * faili: { gads: rules/<gads>.json }, lietotaja: dati.noteikumi.
 * Atgriež { n, provizoriski, no, labotie: [atslēgas], parbaudit: [atslēgas], bazesGads, izveidotsRika, baze }.
 */
export function gadaNoteikumi(faili, lietotaja, gads) {
  const g = Number(gads), L = lietotaja?.[g] || lietotaja?.[String(g)] || null, fails = faili[g];
  const bazesGads = fails ? g : (L?.bazesGads && faili[L.bazesGads] ? Number(L.bazesGads) : tuvakais(faili, g));
  const baze = faili[bazesGads];
  if (!baze) return { n: null, provizoriski: true, no: null, labotie: [], parbaudit: [], bazesGads: null, izveidotsRika: false, baze: null };
  const n = { ...baze, gads: g };
  const labotie = [];
  if (L) for (const k of ATSLEGAS) if (typeof L[k] === 'number' && Number.isFinite(L[k])) { n[k] = L[k]; if (L[k] !== baze[k]) labotie.push(k); }
  const izveidotsRika = !fails && !!L;
  if (izveidotsRika) n.avots = `${g}. gada noteikumi izveidoti rīkā${L.izveidots ? ` ${L.izveidots}` : ''} no ${bazesGads}. gada noteikumiem${labotie.length ? '; ar taviem labojumiem' : ''}`;
  else if (labotie.length) n.avots = `${baze.avots || ''}; ar taviem labojumiem`.replace(/^; /, '');
  const parbaudit = L?.parbaudits ? [] : izveidotsRika ? [...ATSLEGAS] : (fails?.parbaudit || []).filter((k) => ATSLEGAS.includes(k));
  return { n, provizoriski: !fails && !L, no: fails ? null : bazesGads, labotie, parbaudit, bazesGads, izveidotsRika, baze };
}

/** Lietotāja ieraksts pēc saglabāšanas: tikai vērtības, kas atšķiras no bāzes. vertibas: { atslēga: skaitlis }. */
export function jaunsIeraksts(baze, vertibas, vecais = {}, papild = {}) {
  const ier = {};
  for (const k of ['bazesGads', 'izveidots']) if (vecais[k] !== undefined) ier[k] = vecais[k];
  for (const k of ATSLEGAS) if (typeof vertibas[k] === 'number' && Number.isFinite(vertibas[k]) && vertibas[k] !== baze[k]) ier[k] = vertibas[k];
  return { ...ier, ...papild };
}

/** Izmaiņas starp divām noteikumu kopām: [{ k, nosaukums, mervieniba, no, uz }]. */
export function izmainas(veci, jauni) {
  return LAUKI.filter(([k]) => veci[k] !== jauni[k]).map(([k, nos, mv]) => ({ k, nosaukums: nos, mervieniba: mv, no: veci[k], uz: jauni[k] }));
}

/** Pārbauda ievadi. Atgriež kļūdas tekstu vai ''. */
export function parbauditVertibu(k, v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return 'jābūt skaitlim, ne mazākam par 0';
  if (['minimalaAlga', 'iinSlieksnis', 'neapliekamaisMinimumsMenesi'].includes(k) && v <= 0) return 'jābūt lielākam par 0';
  if (LAUKI.find((l) => l[0] === k)?.[2] === '%' && v > 100) return 'procentiem jābūt līdz 100';
  return '';
}

/** Vai nākamajam gadam vajag atgādinājumu (no 1. decembra, ja tam nav ne faila, ne rīkā izveidotu noteikumu). */
export function vajagAtgadinajumu(faili, lietotaja, sodienIso) {
  const g = Number(sodienIso.slice(0, 4)), m = Number(sodienIso.slice(5, 7));
  const trukst = (x) => !faili[x] && !(lietotaja?.[x] || lietotaja?.[String(x)]);
  if (trukst(g)) return g;                       // jau iesācies gads bez noteikumiem
  if (m === 12 && trukst(g + 1)) return g + 1;
  return null;
}
