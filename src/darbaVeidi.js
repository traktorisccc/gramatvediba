// Darba veidi un nosacīto izdevumu normas (MK noteikumu Nr. 899 57. punkts).
// Norma ir procentos no ieņēmumiem. 0 nozīmē: nosacītos izdevumus nepiemēro.
export const DARBA_VEIDI = {
  '90.13': { nosaukums: 'Mākslas jaunrade', norma: 50, noklusejums: true },
  '90.12': { nosaukums: 'Vizuālās mākslas jaunrade', norma: 50 },
  '59.11': { nosaukums: 'Video, animācija, reklāmas klipi', norma: 50 },
  '74.12': { nosaukums: 'Grafiskais dizains', norma: 50 },
  '74.14': { nosaukums: 'Cits specializētais dizains', norma: 50 },
  'darbnica-autordarbs': { nosaukums: 'Darbnīca, kuras rezultāts ir autordarbs (autorlīgums)', nace: '85.52', norma: 50 },
  // VID uzziņa (12.2026.): lekcijas lasīšana parasti nav autordarbs, tāpēc 25 % netiek piemēroti automātiski; lietotājs izvērtē pats.
  'lekcija-autorligums': { nosaukums: 'Lekcija ar autorlīgumu (jāizvērtē)', nace: '85.52', norma: 0, jaIzverte: true, piezime: 'VID nav apstiprinājis 25 % normu; aprēķinā netiek piemērota' },
  'bez-normas': { nosaukums: 'Bez nosacītajiem izdevumiem', norma: 0 }
};

export const BRIDINAJUMS_IZVERTE = 'Lekcija ar autorlīgumu: VID nav apstiprinājis 25 % normu un norāda, ka lekcijas lasīšana parasti nav autordarbs. Rīks šo ienākumu rēķina bez nosacītajiem izdevumiem; jautā grāmatvedei vai VID.';

export function norma(veids) {
  const v = DARBA_VEIDI[veids];
  if (!v) throw new Error(`Nezināms darba veids: ${veids}`);
  return v.norma;
}
