# Grāmatvedības rīks — izstrādātāja rokasgrāmata

Šis dokuments ir domāts tam, kurš rīku mainīs nākotnē: īpašniekam kopā ar Claude jaunā čatā vai jebkuram izstrādātājam. Tajā ir aprakstīts, **kā rīks uzbūvēts**, **kāpēc** daudzi lēmumi pieņemti tieši tā un **kā droši izlaist jaunu versiju**.

Pēdējo reizi atjaunināts: versija **2026-12-11.2** (11.12.2026.).

> **Noteikums:** šo failu papildina katrā versijā, kurā mainās uzbūve, datu formāts, nodokļu loģika vai lēmumi. Ja kods un rokasgrāmata atšķiras, pareizs ir kods, un rokasgrāmata jāizlabo.

---

## 0. Kā sākt darbu jaunā čatā

Iekopē jaunajā čatā (vēlams claude.ai projektā „Grāmatvedības rīks”):

```
Strādāsim pie mana grāmatvedības rīka. Kods: GitHub repozitorijs traktorisccc/gramatvediba
(publicēts https://traktorisccc.github.io/gramatvediba/). Vispirms izlasi docs/ROKASGRAMATA.md
un projekta dokumentu „Grāmatvedības rīks — konteksts”. Ievēro sadaļas „Drošība un privātums”
un „Jaunas versijas izlaišana”. Nebūvē, kamēr es nesaku „aiziet”; idejas pieraksti specifikācijā.
Ja vajag testus ar īstajiem datiem, es augšupielādēšu privāto zip (mape private/).
Tagad gribu: …
```

Ko jaunajam čatam vajag:

| Kas | Kur | Publisks? |
|---|---|---|
| Kods, publiskie testi, šī rokasgrāmata | GitHub `traktorisccc/gramatvediba` | jā |
| Specifikācija ar ideju sarakstu („Nākamajai versijai”) | claude.ai dokuments „Grāmatvedības rīka specifikācija” | nē |
| Personīgais konteksts (nodokļu situācija, atvērtie darbi) | projekta dokuments „Grāmatvedības rīks — konteksts” | nē |
| Privātie testi un īstie dati | `private/` mape: tikai īpašnieka datorā / Drive kā zip | **nekad** |

---

## 1. Kas ir rīks

Rīks saimnieciskās darbības veicējam vispārējā nodokļu režīmā (Latvija, nav PVN maksātājs, vienkāršā ieraksta sistēma), kas saņem autoratlīdzības ar **nosacītajiem izdevumiem** (MK noteikumu Nr. 899 57. punkts). No rēķiniem, autorlīgumiem un bankas izrakstiem tas sagatavo:

- pašnodarbinātā **ceturkšņa ziņojuma** skaitļus EDS izkārtojumā (VSAOI);
- gada deklarācijas **D3 pielikumu un D lapu**, salīdzinājumu ar VID sagatavoto deklarāciju (XML) un soļus, kas EDS jāmaina;
- **ieņēmumu un izdevumu žurnālu** un **Excel pārskatu grāmatvedim** (ar formulām);
- **rēķinus** (PDF, e-rēķins XML, Hanzas Perons Excel paraugs) un to nosūtīšanu caur Gmail.

**Robežas:** rīks neko neiesniedz EDS un nav nodokļu konsultants. Pamatprincips: **rīks nemin** — ja nav drošs, tas jautā lietotājam (piemēram, bankas maksājums nonāk sarakstā „Jāizvērtē”, nevis tiek klusi izslēgts).

**Ārpus darbības jomas (apzināti):** PVN, mikrouzņēmumu nodoklis, faktiskie izdevumi un pamatlīdzekļi, attaisnoto izdevumu čeku ievade (tie paliek EDS/VID lietotnē; rīks tos paņem no VID XML), ienākumu prognoze, tiešs savienojums ar banku, AI un savs serveris.

---

## 2. Uzbūve

**Tehnoloģija:** viena statiska lapa (`index.html`) + JavaScript ES moduļi `src/`. **Nav ārēju bibliotēku**, nav būvēšanas soļa, nav sava servera. XLSX, PDF un XML rīks raksta pats. Darbojas jebkurā mūsdienu pārlūkā; publicēts GitHub Pages; instalējams kā PWA.

**Datu plūsma:** dati ir pārlūkā (`localStorage`) un, ja pieslēgts, lietotāja Google Drive (`Grāmatvedība/gramatvediba-dati.json`). Visi aprēķini notiek pārlūkā pēc gada noteikumu faila (`rules/<gads>.json`).

### Faili

| Fails | Ko dara |
|---|---|
| `index.html` | Lapa, stili, CSP, manifests, fonta saites. |
| `sw.js` | Servisa skripts (PWA): visi faili kešā kā viena versija; jauna versija ieslēdzas tikai pēc „Atjaunot”. **Saraksts `FAILI` jāpapildina ar katru jaunu failu.** |
| `manifest.json`, `ikonas/` | PWA manifests un ikonas (debeszils fons, G, dzeltens pikseļu zibens). |
| `privatums.html` | Privātuma politika (Google prasa publicētai OAuth lietotnei). |
| `rules/<gads>.json`, `rules/index.json` | Gada noteikumu **sākuma vērtības**: likmes, minimālā alga, neapliekamais minimums, D3/D rindu numuri; `parbaudit` — lauki, kas vēl nav apstiprināti oficiālos avotos. Lietotājs tos var labot Iestatījumos. |
| `src/noteikumi.js` | Gada noteikumi = fails + lietotāja labojumi (`dati.noteikumi`); labojamo lauku saraksts (`LAUKI`), izmaiņas, ievades pārbaude, atgādinājums par nākamo gadu. |
| `fonts/` | `GramatvedibaSans` (Liberation Sans 2.1.5 apakškopa, SIL OFL) rēķina PDF. Virsrakstu fonts lapā: Press Start 2P (Google Fonts). |
| `src/app.js` | Visa saskarne: skati (Pārskats, Rēķini, Autorlīgumi, Banka, Žurnāls, Ceturkšņa ziņojums, Gada deklarācija, Iestatījumi), sākuma ekrāns, notikumi. Lielākais fails. |
| `src/calc.js` | Aprēķinu kodols (tīras funkcijas): ienākumi pa mēnešiem, VSAOI, ceturkšņa ziņojums, D3, D lapa, tekošā gada IIN aplēses pieņēmumi (`ieprPienemumi`) un iemaksu rezerve decembrī (`aipRezerve`). |
| `src/darbaVeidi.js` | Darba veidi un nosacīto izdevumu normas; lekcija ar autorlīgumu (`jaIzverte`, norma 0) un brīdinājuma teksts. |
| `src/iesniegums.js` | Iesnieguma teksta sagatave VID (EDS „Sarakste ar VID”) par ceturkšņa ziņojuma precizēšanu pēc termiņa. |
| `src/vecaisZurnals.js` | Vecā Excel žurnāla nolasīšana (visas lapas), salīdzināšana ar rīka ienākumiem un rēķinu numuru iztrūkumi. Fails tiek lasīts tikai atmiņā. |
| `src/banka.js` | Swedbank CSV nolasīšana, maksājumu klasifikācija un piesaiste rēķiniem/līgumiem. |
| `src/konti.js` | Vairāki konti (atpazīšana, arhīva kodu sadursmes), izrakstu periodi, ar roku ievadītu ienākumu apvienošana, nodokļu samaksas atzīmes un to salīdzināšana ar izrakstu. |
| `src/meklesana.js` | Rēķinu un bankas darījumu meklēšana/filtri (bez garumzīmēm, ar latviešu galotņu celmiem). |
| `src/zurnals.js` | Žurnāls pa ceturkšņiem (viens avots rīka skatam un Excel). |
| `src/vidDeklaracija.js` | VID sagatavotās deklarācijas XML (EDS `DokIINGDv…`) nolasīšana (tikai skaitļi) un salīdzinājums ar rīka aprēķinu. |
| `src/parskats.js`, `src/xlsx.js` | Excel pārskats grāmatvedim ar formulām; XLSX rakstītājs/lasītājs. |
| `src/pdf.js` | Rēķina PDF (iegults fonts, kopējams teksts, logo). |
| `src/rekinuSaraksts.js` | Rēķinu saraksts pa ceturkšņiem un mēnešiem; aizņemtu numuru pārbaude (tīras funkcijas). |
| `src/rekinsHtml.js`, `src/summaVardiem.js` | Rēķina numura/summas formatēšana; summa vārdiem (LV ar locījumiem, EN). |
| `src/eRekins.js` | E-rēķins XML (EN 16931 / Peppol BIS Billing 3.0). |
| `src/hanzas.js` | Hanzas Perons Excel rēķina parauga aizpildīšana (lauki tiek atrasti pēc uzrakstiem). |
| `src/rekviziti.js` | Ielīmēta pasūtītāja rekvizītu teksta sadalīšana pa laukiem. |
| `src/glabatuve.js` | Datu struktūra (`TUKSI_DATI`), localStorage, eksports/imports. |
| `src/drive.js` | Google Drive (GIS token model, `drive.file`), mapes, faili, rezerves kopijas. |
| `src/sinhronizacija.js`, `src/apvienot.js` | Sinhronizācija ar Drive; trīspusēja apvienošana pa ierakstiem. |
| `src/gmail.js` | Rēķina nosūtīšana ar `gmail.send` (atsevišķa atslēga, konta pārbaude). |
| `src/versija.js` | Rīka versija; **jābūt tādai pašai kā `sw.js`**. |

---

## 3. Datu modelis

Viens JSON objekts (`src/glabatuve.js`, `TUKSI_DATI`). **Lauki tiek tikai pievienoti, nekad pārdēvēti vai dzēsti** — vecie dati Drive un citās ierīcēs jāspēj nolasīt.

| Lauks | Saturs |
|---|---|
| `versija` | Datu formāta versija (1). |
| `profils` | Lietotāja rekvizīti, logo (data URL), `nakamaisNr` (nākamais rēķina numurs; numerāciju restartē lietotājs pats). |
| `pasutitaji[]` | `{ id, nosaukums, regNr, adrese{iela,pilseta,indekss,valsts}, epasts, konts, banka, bic, veidne: 'standarta'|'hanzas', budzetaIestade }` |
| `rekini[]` | `{ id, nr, datums, termins, pasutitajsId, valoda, veids, ligumaNr, periods, pozicijas[{nosaukums,daudzums,cena}], nosutits, nosutitsKam ('e-adrese' = nosūtīts no latvija.gov.lv), samaksatsCitur{datums}, pdfDrive, driveFails }`. `pdfDrive`/`driveFails` = `{ id, saite, nosaukums, cels, mapeId }` (`cels` = mape, kur fails ir, piem. `2026/Rēķini/12 decembris`; `mapeId` = Drive mapes id, no kura veido saiti „Drive mape ↗”; vecajiem ierakstiem to noskaidro pēc pirmā klikšķa). |
| `dzestieRekini[]` | Dzēsto rēķinu pēdas: `{ id, nr, datums, pasutitajsId, summa, dzests, numursAtbrivots, faili[{id,nosaukums,parvietots}] }`. Ja `numursAtbrivots` = false, sarakstā pelēka rinda „#N dzēsts” un numurs netiek izmantots atkārtoti. Nekur citur (kopsummas, žurnāls, banka) netiek skaitīti. |
| `autorligumi[]` | `{ id, nr, pasutitajsId, datums, summa, veids, izmaksatajsIetur, projekts, pdfDrive }` |
| `darijumi[]` | Bankas darījumi un ar roku ievadītie: `{ arhivaKods, bankasKods?, konts?, datums, partneris, info, summa, valuta, virziens 'K'|'D', kategorija, saite{tips:'rekins'|'autorligums',kods,nr}?, veids?, nodokluGads? (VID maksājumiem), arRoku?, avots? }` |
| `maksataji{}` | Atcerētās kategorijas: normalizēts maksātāja nosaukums → kategorija. |
| `gadi{}` | Gads → EDS dati: `d1Apliekamie, d1Ieturetais, citiNodokli, dzivibasIemaksas, attaisnotie, vsaoiDeklareta, vidDekl{…}` (VID XML skaitļi). |
| `samaksas{}` | Atzīmes „Iesniegts un samaksāts”: `'2026-C1'` (ceturkšņa VSAOI), `'2026-IIN'` → `{ zinots, maksajumi[{summa,datums}], labots?{datums,zinotsPirms} }` (`labots` — ceturkšņa ziņojums labots pēc termiņa ar VID iesniegumu); `'2025-norekinats'` → `{ datums }`. IIN atmaksa: `zinots` < 0, saņemtā atmaksa — maksājums ar mīnusu. |
| `konti{}` | IBAN → `{ nosaukums }`. |
| `izraksti{}` | `'IBAN|no|lidz'` → `{ konts, no, lidz }` — ielādētie izrakstu periodi. |
| `noteikumi{}` | Gads → lietotāja gada noteikumu labojumi: tikai vērtības, kas atšķiras no sākuma vērtībām, + `bazesGads` (rīkā izveidotam gadam bez faila), `izveidots`, `parbaudits` (datums, kad saglabāts — tad „pārbaudi” atzīmes vairs nerāda). Apvienojas pa gadiem (`KARTES`). |
| `hanzasBlanka` | Hanzas Perons Excel paraugs (base64). |
| `drive` | Drive piesaiste (konts — viena konta slēdzene). |

**Darījumu kategorijas:** `sd` (saimnieciskā darbība), `nodokli-samaksaja-izmaksatajs`, `akka` (AKKA/LAA, D1), `vid-atmaksa`, `vid-maksajums` (izejošs), `kartes-atgriesana`, `procenti`, `personigs`, `savs-konts`, `jaizverte` (tikai neapstiprinātā izrakstā).

**localStorage atslēgas:** `gramatvediba:dati` (dati), `gramatvediba:banka-sesija` (neapstiprināts izraksts), `gramatvediba:drive` (Drive stāvoklis), `gramatvediba:sinh-baze` (pēdējā kopīgā versija apvienošanai), `gramatvediba:dati-pirms-drive` (rezerve). `sessionStorage` `gramatvediba:bez-drive` — lietotājs šajā sesijā izvēlējās „Strādāt bez Drive”.

---

## 4. Glabāšana, Google Drive un sinhronizācija

- **Drive mapes:** `Grāmatvedība/` ar `gramatvediba-dati.json`, `Rezerves kopijas/` un `<gads>/Rēķini/<MM mēnesis>` (piem. `12 decembris`, pēc rēķina datuma), `<gads>/Rēķini/Dzēstie rēķini`, `<gads>/Līgumi`, `<gads>/Bankas izraksti`, `<gads>/Atskaites`.
- **Rēķinu faili Drive (`arhivetRekinus`):** 1) esošo failu, kura `cels`/`nosaukums` neatbilst rēķinam (vecais izvietojums, mainīts datums vai nosaukuma formāts), pārvieto un pārdēvē (`drive.parvietot`, PATCH addParents/removeParents); 2) dzēsto rēķinu failus pārvieto uz „Dzēstie rēķini” — **Drive faili nekad netiek dzēsti**; 3) augšupielādē trūkstošos un labotos (`driveGaida`). Padarītais tiek saglabāts arī tad, ja vēlāk notiek kļūda.
- **Atļauja `drive.file`:** rīks redz tikai paša izveidotos failus. Ar roku Drive iemestu failu rīks neredz.
- **Piekļuves atslēga (token) tikai atmiņā**, nekad localStorage. `include_granted_scopes: false`, lai Drive atslēgai nepievienojas Gmail atļauja.
- **Viena konta slēdzene:** datos ierakstīts Drive konts; ar citu kontu rīks atsakās strādāt, nevis klusi veido jaunu grāmatvedību.
- **Tukšs konts:** ja pārlūkā datu nav un Drive kontā nav mapes „Grāmatvedība” vai datu faila, rīks jautā („Šajā Google kontā rīka datu nav”): „Pieslēgties citam kontam” neko Drive neizveido un noņem konta piesaisti; „Sākt jaunu grāmatvedību” izveido. Iemesli: cits konts vai mape pārvietota prom no „Mans disks” saknes (rīks to meklē tikai tur).
- **Vairāki logi vienā pārlūkā** (cilne + PWA kopīgo localStorage, bet katram logam sava datu kopija atmiņā): `glabatuve.js` atceras pēdējo nolasīto/ierakstīto tekstu (`mainitsCitaLoga`). `storage` notikums → logs ielādē jaunos datus un pārzīmē (ja lietotājs tobrīd raksta — pēc tam). Saglabājot no novecojušas kopijas, rīks **nepārraksta**: ielādē jaunāko un lūdz atkārtot pēdējo darbību. Sinhronizācija vienmēr ņem svaigus datus (`svaigiDati`). Ja pārlūkā datu nav un nekas nav mainīts, sinhronizācija vienmēr lejupielādē no Drive (arī ja versija sakrīt).
- **Sākuma ekrāns:** ja Drive nav pieslēgts šajā sesijā, vispirms liela poga „Pieslēgties Google Drive”, mazāka „Strādāt bez Drive” (izvēle der līdz cilnes aizvēršanai).
- **Sinhronizācija (`sinhronizacija.js` → `apvienot.js`):** salīdzina Drive faila versiju. Ja dati mainīti abās vietās — **trīspusēja apvienošana pa ierakstiem** ar bāzi (pēdējā kopīgā versija). Kolekcijas pēc atslēgām: rēķini/līgumi/pasūtītāji pēc `id`, darījumi pēc `arhivaKods`; kartes (`maksataji`, `gadi`, `samaksas`, `konti`, `izraksti`) pa atslēgām; profils pa laukiem; `nakamaisNr` trīspusēji (ja mainīts abās vietās — lielākais), bet ne mazāk kā lielākais **šī gada** numurs + 1 — tā jaunā gadā sāktā numerācija no 1 netiek atcelta; dubulti numuri tiek meklēti tikai viena gada ietvaros. Dzēšana tiek pārnesta tikai, ja bāze pierāda, ka ieraksts bija un otra puse to nemainīja; bez bāzes — tikai savienība. Lietotājam jautā tikai par ierakstiem, kas laboti abās vietās. Pirms pārrakstīšanas — rezerves kopija pārlūkā un Drive; Iestatījumos var atjaunot no Drive kopijas.
- **Jauna karte datos** (piemēram, `samaksas`) jāpievieno `KARTES` sarakstam `apvienot.js`, citādi tā apvienojas kā viens vesels lauks.

### Google Cloud

- OAuth Client ID (Web) ir `src/drive.js` (`CLIENT_ID`). Client ID nav slepens; Google to pieņem tikai no atļautā JavaScript avota (`https://traktorisccc.github.io`). **Client secret rīkā nav un nekad nav vajadzīgs.**
- Atļaujas: `drive.file`; Gmail sūtīšanai atsevišķi `openid email gmail.send`. Gmail atslēga tiek pārbaudīta ar `oauth2.googleapis.com/tokeninfo` (`aud`, `scope`, e-pasts = Drive konts).
- Ja maina domēnu vai pievieno atļaujas: Google Cloud Console → APIs & Services → Credentials (atļautie avoti) un OAuth consent screen (atļaujas); papildina `privatums.html` un CSP.

---

## 5. Nodokļu loģika (ar pamatojumu)

Visi aprēķini ir mehāniski, pēc konkrētā gada noteikumiem (`gadaNoteikumi` = `rules/<gads>.json` + lietotāja labojumi); noapaļošana līdz centiem katrā solī kā EDS (`r2`).

### Gada noteikumi Iestatījumos (`noteikumi.js`)
- Sadaļa „Gada noteikumi”: gada izvēle un 11 lauki (minimālā alga, VSAOI likme, pensiju likme, neapliekamais minimums, IIN likme, slieksnis, augstākā likme, attaisnoto izdevumu limits, dzīvības apdrošināšanas % un €, IIN viena maksājuma robeža) ar skaidrojumu un vietu, kur pārbaudīt.
- **Aizslēgti pēc noklusējuma.** „🔒 Atslēgt labošanai” → „Saglabāt” (kopsavilkums „Minimālā alga 2027: 780 → 820” un apstiprinājums) vai „Atcelt”. Pēc saglabāšanas, atcelšanas vai aizejot no Iestatījumiem — atkal aizslēgts. Labotās vērtības atzīmētas „tavs labojums” (ar „atjaunot sākotnējo”), arī Excel lapā „Noteikumi”.
- **Jauns gads:** „Izveidot <gads>. gada noteikumus” (no oktobra vai ja gads jau sācies bez noteikumiem) nokopē iepriekšējā gada skaitļus (`bazesGads` = tuvākais faila gads, D rindu numuri no tā), atver labošanai, visi lauki „pārbaudi”, vispirms minimālā alga.
- **Atgādinājums** Pārskatā un Iestatījumos no 1. decembra, ja nākamajam gadam nav ne faila, ne rīkā izveidotu noteikumu (`vajagAtgadinajumu`).
- Lietotāja labojums vienmēr ir pārāks par faila vērtību (arī ja vēlāk pievieno failu tam gadam).

### Ieņēmumi un normas
- Ieņēmumi tiek uzskaitīti **naudas saņemšanas dienā** (bankas izraksta datums), nevis rēķina datumā.
- Nosacītie izdevumi = ieņēmumi × darba veida norma (`src/darbaVeidi.js`). 50 % mākslas jaunradei (90.13 — noklusējums), 90.12, 59.11, 74.12, 74.14. 
- **Lekcijas un darbnīcas (VID uzziņa, 12.2026.):**
  - *Lekcija ar autorlīgumu* (`lekcija-autorligums`, `jaIzverte`): VID 25 % nav apstiprinājis un raksta, ka lekcijas lasīšana parasti nav autordarbs, tāpēc norma automātiski ir **0** (nevis 25 %), un rīks tikai brīdina „jāizvērtē”. Tas neliedz 50 % pārējiem ienākumiem.
  - *Darbnīca, kuras rezultāts ir autordarbs* (`darbnica-autordarbs`) ar autorlīgumu → 50 %.
  - Lietotājs lekcijas nepieņem kā pakalpojumu: tādus darbus veido kā radošas darbnīcas ar autorlīgumu. Darba veida „lekcija kā pakalpojums” un 50 % normas liegšanas visam gadam rīkā nav (izņemts versijā 2026-12-11.2).
- **Lēmums:** rēķini bez autorlīguma par to pašu darba veidu arī saņem 50 % normu (lietotājam to apstiprinājis VID), ja darbības joma reģistrēta VID profilā.
- **Lēmums:** ienākumi, no kuriem nodokļus ieturēja izmaksātājs (`nodokli-samaksaja-izmaksatajs`), un AKKA/LAA **neiet** saimnieciskās darbības ieņēmumos, ceturkšņa ziņojumos un D3 (tie ir D1, ko EDS aizpilda pats). Žurnālā tie redzami kolonnā „Nodokļi jau samaksāti”.

### Ceturkšņa VSAOI (`calc.js`)
Pa mēnešiem: ienākums = ieņēmumi − nosacītie izdevumi. Ja ienākums ≥ minimālā alga: objekts = minimālā alga × `vsaoiLikme` (31,07 %) + 10 % pensiju apdrošināšanai no pārējā. Ja mazāks: tikai 10 % no ienākuma. Ceturkšņa summa = 3 mēnešu summa. Termiņi: iesniegt līdz 17., samaksāt līdz 23. datumam nākamajā mēnesī pēc ceturkšņa; labot bez soda vēl mēnesi.

### D3 un D lapa (`gadaDeklaracija` `calc.js`)
- D3: ieņēmumi (5. rinda), nosacītie izdevumi (6.), apliekamie (8.). Rindu numuri — `rules/<gads>.json` (`d3Rindas`, `dRindas`).
- **D01** = D1 apliekamie + D3 apliekamie.
- **D06** = VSAOI. Prioritāte: iesniegtā summa (`gadi.vsaoiDeklareta`, no VID XML D06) → atzīmētajos ceturkšņos iesniegtā (`samaksas.zinots`) → aprēķinātā. EDS izmanto iesniegtos ziņojumus, nevis „pareizo” summu.
  - **VID salīdzinājumā** (`vidDeklaracija.salidzinat`, 5. parametrs `d06Lietotaja`) D06 ir lietotāja labotā vērtība (`gadi.vsaoiDeklareta`), nevis VID XML; ja tā atšķiras no XML, D lapas 6. rinda ir „ieraksti EDS” ar skaitli un pastāv piezīme par vienlaicīgu iesniegumu.
  - **Ziņojuma labošana pēc termiņa:** pašnodarbinātā ziņojumu EDS var precizēt tikai vienu mēnesi pēc maksāšanas termiņa. Vēlāk: iesniegums EDS „Sarakste ar VID” (kļūdas būtība, pareizais aprēķins, pamatojošie dokumenti, precizētā ziņojuma veidlapa) **vienlaikus** ar precizētu gada deklarāciju (D3 un D06). Ceturkšņa panelī pēc termiņa ir poga „Labots ar VID iesniegumu” (`samaksas[…].labots`; jaunā iesniegtā summa iet `zinots`, un gada D06 `vsaoiDeklareta` var tikt mainīta par starpību ar apstiprinājumu) un poga „Iesnieguma teksts VID” (`src/iesniegums.js`).
- **D09** = min(šī gada pensiju fondu / dzīvības apdr. iemaksas, 10 % no D01, 4000).
- **D08** = min(600 €, pieejamie attaisnotie izdevumi ieskaitot pārnestos no iepriekšējiem gadiem, max(0, D01 − D06 − D09 − D11)). Pārējais tiek pārnests (VID „LimitsKopa”).
- **D11** = neapliekamais minimums × 12.
- **D18** = progresīvi: `iinLikme` līdz `iinSlieksnis`, virs tā `iinAugstaLikme`.
- **D24 / D25** = D18 + D19 − D23: pozitīvs — jāmaksā, negatīvs — pārmaksa (atmaksa).
- Šīs formulas pārbaudītas ar īstu gada deklarāciju līdz centam (privātajos testos): VID sagatavotā versija un pareizā versija sakrīt ar EDS pārrēķinu.

### VID deklarācijas XML imports (`vidDeklaracija.js`)
No EDS lejupielādētā `DokIINGDv…` XML tiek nolasīti **tikai skaitļi** (D1, D1¹, D3, D4 ar `SummaIA` un pārnestajiem gadiem, AIP iemaksas, D rindas). Personas kods, IBAN, adrese, tālrunis netiek nolasīti. `gadaLauki()` aizpilda gada laukus; `salidzinat()` dod rindas „VID versija / pareizi / ko darīt” un soļus, kas parādās arī Excel lapā „Kā aizpildīt EDS”.

### Tekošā gada IIN aplēse (`gadaAprekins` `app.js`, `calc.ieprPienemumi`)
Ja gadam (tekošajam vai nākamajam) nav EDS datu (nav ielādēta VID deklarācija), bet iepriekšējam gadam ir, tukšos laukus aizpilda ar **pieņēmumiem**: tās pašas pensiju fondu/dzīvības apdrošināšanas iemaksas (D09, līdz 10 % no D01) un iepriekšējos gados uzkrātie, uz šo gadu pārnestie attaisnotie izdevumi (D08, līdz 600 €). Lietotāja ievadīta vērtība (arī 0) pieņēmumu aizstāj. Pārskatā un Deklarācijā redzama piezīme „pieņemts kā iepriekšējā gadā”. Decembrī Pārskatā ir padoms (`aipRezerve`): cik vēl var izmantot iemaksām līdz 31.12. un cik IIN tas aptuveni ietaupa.

### Atlikums ar VID (`nodokluAtlikums` `app.js`)
Atlikums = VSAOI (D06 loģika) + IIN (D24 − D25) − samaksātais. Samaksāto ņem no **atzīmēm „Iesniegts un samaksāts”**; ja gadam atzīmju nav — no bankas izrakstu VID maksājumiem (tikai aplēse). **Lēmums:** starpību pēc izrakstiem nesaukt par parādu — VID vienotais nodokļu konts ir viens maks, VID var ieskaitīt pārmaksu, ko izrakstā neredz. Galīgā pārbaude ir EDS „Nodokļu parāds 0,00”; tad lietotājs atzīmē „Ar VID viss norēķināts” (`samaksas['<gads>-norekinats']`).

Ja pēc atzīmēšanas aprēķins mainās (piemēram, vēlāk ielādēts ienākums), rīks brīdina un piedāvā „Labots un piemaksāts”. Bankas VID maksājuma nodokļu gads: janvāra maksājumi — iepriekšējam gadam (4. ceturksnis); marts–augusts — iepriekšējam, ja summa sakrīt ar iepriekšējā gada IIN (vai tā trešdaļu); citādi — tam pašam gadam; lietotājs var mainīt.

---

## 6. Banka

- **Formāts:** Swedbank CSV (`;`, pēdiņas). Ieraksta tipi: `10` sākuma atlikums, `20` darījums, `82` apgrozījums (K/D), `86` beigu atlikums. Ienākošo kopsumma tiek salīdzināta ar bankas kredīta apgrozījumu.
- **Klasifikācija (`klasificet`, bez AI), secība:** rēķina numurs mērķī + tieši tāda summa + rēķins vēl nav apmaksāts → pasūtītājs un summa vienīgajam neapmaksātajam rēķinam → autorlīgums → zināmi maksātāji (AKKA/LAA, VID, kartes atgriešana, procenti, savs vārds = `savs-konts`) → atcerētie maksātāji → citādi „Jāizvērtē”. Izejošie: tikai maksājumi VID, pārējie ignorēti.
- **Vairāki konti:** katram darījumam glabājas `konts`. Dublikāts = tas pats konts + arhīva kods (veciem ierakstiem bez konta — tikai kods). Ja cita konta darījumam kods jau aizņemts, glabā kā `<kods>@<4 pēdējie IBAN cipari>`, oriģinālu `bankasKods`. Atkārtoti ielādējot izrakstu, vecajiem ierakstiem tiek pierakstīts konts.
- **Ienākums ar roku:** `arhivaKods 'roku-…'`, `arRoku`, `avots`. Ielādējot izrakstu, maksājums ar to pašu summu, ±7 dienām un to pašu maksātāju vai rēķinu piedāvā aizstāt ar roku ievadīto.
- Neapstiprinātais izraksts glabājas localStorage, līdz to apstiprina vai atmet; apstiprinātais CSV tiek saglabāts Drive.

---

## 7. Rēķini

- Numerācija viena visiem rēķiniem, automātiska; izskats atkarīgs no pasūtītāja veidnes („#22” vai „Nr. 025”). Termiņš pēc noklusējuma = datums + 14 dienas (`TERMINA_DIENAS`); rēķina formā to var mainīt (`rekini[].termins`). Kamēr termiņš nav mainīts ar roku, tas mainās līdzi datumam; mainītais termiņš nonāk PDF, e-rēķina XML un Hanzas Perons Excel (visi lieto `r.termins`).
- **Standarta veidne:** PDF (logo, „Rēķins sagatavots elektroniski un ir derīgs bez paraksta”, summa vārdiem) + e-rēķins XML. Budžeta iestādēm XML saglabājas arī Drive.
- **Hanzas Perons:** viņu Excel paraugs, ko lietotājs ielādē vienreiz; rīks aizpilda tikai noteiktās šūnas, atrodot tās pēc uzrakstiem.
- **Faili un nosaukumi:** PDF un XML — `Vards_Uzvards_rekins_<nr>_<gads>_<Pasutitajs>.pdf/.xml` (`rekinaFailaVards`, `pdf.js`), tāpat arī Drive; Hanzas Perons — `blankasFailaVards`. Pogas PDF/XML/Excel: Chrome un Edge atver „Saglabāt kā” (`showSaveFilePicker`, saturs tiek sagatavots pēc vietas izvēles, jo logs jāatver uzreiz pēc klikšķa); Firefox un Safari šo logu lapai neļauj — tur parasta lejupielāde kā `application/octet-stream`, lai pārlūks failu neatvērtu cilnē.
- **Saraksts:** pa ceturkšņiem un mēnešiem (jaunākie augšā), katrai grupai skaits un kopsumma (`grupetRekinus`). Lejupielādes pogas „↓ PDF”, „↓ XML”, „↓ Excel” ir sārtas (`button.lejupl`), lai tās nesajauktu ar Drive saiti „Drive mape ↗”, kas atver mapi, kurā fails ir (`mapeId`). Budžeta iestādēm poga „Nosūtīts caur e-adresi” (atzīme, ko var atcelt).
- **Dzēšana:** tikai neapmaksātu. Apstiprinājuma logā redzams, kuri Drive faili tiks pārvietoti uz „Dzēstie rēķini”. Pēdējā rēķina numurs tiek atbrīvots; citādi paliek `dzestieRekini` ieraksts un pelēka rinda.
- **Numerācija:** numurs gadā nekad neatkārtojas (`aiznemtsNumurs`: rēķini un neatbrīvotie dzēstie). Jaunam rēķinam, ja nākamais numurs aizņemts, tiek piešķirts pirmais brīvais (ar paziņojumu). Iestatījumos „Nākamais rēķina nr.” nevar būt ≤ lielākajam šogad izmantotajam; jaunā gadā numerāciju var sākt no 1.
- **Sūtīšana:** Gmail (`gmail.send`) no rīka loga ar labojamu Kam/Temats/Teksts; MIME ar pielikumu; galvenes aizsargātas pret injekcijām. Tīkla kļūda = „neskaidrs” iznākums (vēstule var būt aizgājusi) — rīks nesaka „nenosūtīts”, bet iesaka pārbaudīt „Nosūtītie”.

---

## 8. Excel pārskats grāmatvedim (`parskats.js`)

Lapas: **Kopsavilkums, Žurnāls** (pa ceturkšņiem ar SUBTOTAL), **Ceturkšņi** (mēneši, VSAOI, atzīmes „Iesniegts un samaksāts”), **Deklarācija** (D3 un D lapa ar formulām; dzeltenās šūnas maināmas), **Kā aizpildīt EDS** (soļi ar skaitļiem), **Banka** (darījumi ar kategorijām; personīgie tikai kopsummā bez vārdiem), **Rēķini un līgumi** (ja ir), **Noteikumi**. Visi aprēķini ir Excel formulas, lai grāmatvedis var pārbaudīt.

---

## 9. PWA un versijas

- `sw.js` kešo visus failus kā vienu versiju (`gramatvediba-<VERSIJA>`). Jauna versija tiek lejupielādēta fonā; lietotājs redz joslu „Pieejama jauna rīka versija — Atjaunot”; tikai tad `skipWaiting` un pārlāde. Tā vecie un jaunie faili nekad nesajaucas. Pirmajā apmeklējumā lapa netiek pārlādēta.
- `?bez-sw` lapas adresē izslēdz servisa skriptu (atkļūdošanai).
- Firefox uz Mac PWA instalēt nevar (Firefox to atbalsta tikai Windows); Mac: Chrome vai Safari → „Add to Dock”; iPhone: Safari → „Add to Home Screen” (atsevišķa atmiņa — dati nāk no Drive).

---

## 10. Drošība un privātums — obligāti

1. **Publiskajā repozitorijā nedrīkst būt īstu personas datu:** vārds, personas kods, IBAN, adrese, tālrunis, e-pasts, īsti klientu dati, īstas summas no lietotāja dokumentiem. Testos — tikai izdomāti dati (`Anna Paraugs`, `LV00TEST…`).
2. Viss ar īstiem datiem — tikai mapē `private/` (ir `.gitignore`). Pirms katras publicēšanas pārbaudi publiskos failus ar meklēšanu (sk. 12. sadaļu).
3. Google tokeni tikai atmiņā. Client secret nekad. CSP `index.html` atļauj skriptus tikai no pašas vietnes un Google pieslēgšanās; savienojumus tikai ar Google API. Jaunu ārēju adresi pievieno CSP apzināti.
4. Atļaujas minimālas: `drive.file`, `gmail.send`. Nekad `drive` pilnā vai `gmail.readonly`/`modify`.
5. No VID XML glabā tikai skaitļus.
6. Lietotājam: divu soļu pārbaude Google un GitHub kontam; rīku lietot savās ierīcēs; uz svešas ierīces — Iestatījumos „dzēst datus no šī pārlūka”.
7. Personas dati netiek sūtīti nekādiem trešo pušu servisiem (izņemot lietotāja paša Google kontu).

---

## 11. Testi

| Kas | Komanda | Saturs |
|---|---|---|
| Vienību testi | `npm test` (Node 20+) | VID metodiskie piemēri, aprēķini, banka, apvienošana, sinhronizācija, e-rēķins, PDF, XLSX, Gmail MIME, PWA failu saraksts, konti, filtri. |
| Privātie vienību testi | `npm run test:privatie` | Ar īstiem datiem (tikai `private/`). |
| Pārlūka testi | `python3 tests/e2e/palaist.py` | Playwright + Chromium (testos `showSaveFilePicker` izslēgts, lai notiek parasta lejupielāde; „Saglabāt kā” testē ar viltotu `showSaveFilePicker`); palaiž arī `private/e2e/`, ja tā ir. Vajag `pip install playwright openpyxl && playwright install chromium`, `poppler-utils`. Rezultāti un ekrānuzņēmumi: `$E2E_OUT` vai `<tmp>/gramatvediba-e2e/shots`. |

Pārlūka testi lieto viltotu Google (GIS, Drive, Gmail tiek aizstāti ar `page.route`), tāpēc īsts konts nav vajadzīgs. Pēc vizuālām izmaiņām apskati ekrānuzņēmumus (arī telefona platumā 390 px).

---

## 12. Jaunas versijas izlaišana (kontrolsaraksts)

1. Izmaiņas kodā. Jauns fails `src/` → pievieno `sw.js` sarakstam `FAILI` (to pārbauda vienību tests).
2. Versija formātā `GGGG-MM-DD.N` **abās vietās**: `sw.js` (`const VERSIJA`) un `src/versija.js`.
3. `npm test`, `npm run test:privatie` (ja ir `private/`), `python3 tests/e2e/palaist.py` — viss zaļš. Jaunai funkcijai — jauns tests.
4. **Privātuma pārbaude:** publiskajos failos meklē īpašnieka vārdu, personas kodu, IBAN un citus `private/` atrodamus identifikatorus; jābūt tukšam.
5. Atjauno šo rokasgrāmatu (un specifikācijā atzīmē uzbūvēto).
6. Publicē: `git push` vai visu publisko failu augšupielāde GitHub (bez `private/`). GitHub Pages atjaunojas dažās minūtēs; lietotāji redz „Atjaunot”.
7. Atgriešanās: iepriekšējā versija ir GitHub vēsturē.

---

## 13. Ikgadējais darbs

- **Decembrī/janvārī:** lietotājs var pats izveidot gada noteikumus Iestatījumos (sk. 5. sadaļu). Lai sākuma vērtības būtu gatavas visiem, jauns `rules/<gads>.json` (nokopē iepriekšējo un pārbaudi: `minimalaAlga`, `vsaoiLikme`, `pensijuLikme`, `iinLikme`, `iinSlieksnis`, `iinAugstaLikme`, `neapliekamaisMinimumsMenesi`, `dzivibasApdrosinasanaMaxDala`, `dzivibasApdrosinasanaMaxSumma`, `attaisnotieMaxPersonai`, `iinVienaMaksajumaRobeza`, `avots`, `parbaudit` — nepārbaudītie lauki). Avoti: VID metodiskie materiāli, likumi (likumi.lv). Pievieno gadu `rules/index.json` un failu `sw.js` sarakstam. Bez faila rīks rāda brīdinājumu un lieto tuvākā gada noteikumus.
- **Pavasarī (deklarāciju laikā):** pārbaudi, vai D3 un D lapas rindu numuri EDS nav mainījušies (`d3Rindas`, `dRindas`), un vai VID XML formāts (`DokIINGDv…`) joprojām nolasās (vienību tests ar sintētisku XML + privātais ar īsto).
- Rēķinu numerāciju (ja vajag) restartē lietotājs Iestatījumos.

---

## 14. Lēmumi, kurus nemainīt bez iemesla

- Nav sava servera un ārēju bibliotēku (drošība, neatkarība, rīks strādā bez Claude).
- Ieņēmumi pēc naudas saņemšanas datuma; neatpazīts ienākums nekad netiek klusi izslēgts.
- Izmaksātāja ieturētie un AKKA/LAA ienākumi nav saimnieciskās darbības ieņēmumi (sk. 5. sadaļu).
- Sinhronizācija apvieno, nevis pārraksta; dzēšana tikai ar bāzes pierādījumu. Novecojis logs nekad nepārraksta jaunākus datus.
- Rīks Drive failus nedzēš, tikai pārvieto (dzēstie rēķini → „Dzēstie rēķini”).
- Datu lauki tikai tiek pievienoti.
- Attaisnotos izdevumus rīkā neievada (tie nāk no VID XML).
- Žurnālam paliek rīka kolonnu izkārtojums (nevis VID 24 ailes); `.xlsx`, nevis `.xls`.
- Samaksātie nodokļi — no atzīmēm, bankas izraksts tikai pārbaudei; EDS vienotais nodokļu konts ir galīgā patiesība.
- Datuma formāts saskarnē: `dd.mm.gggg`.

---

## 15. Zināmie ierobežojumi un idejas

- Bankas formāts: tikai Swedbank CSV.
- Iespējamās nākotnes idejas un atvērtie jautājumi ir specifikācijas sadaļās „Atklātie jautājumi” un „Nākamajai versijai”.
- E-rēķina `EndpointID` shēma ar personas kodu jāpārbauda Latvijas nacionālajā standartā.
- Vecā žurnāla salīdzināšana (`vecaisZurnals.js`) darbojas ar žurnāla formātu 2020–2025 (kolonnas Apraksts, Datums, Dokumenta nr., Darījuma partneris, Saņemts, Piebildes); citu formātu galvene var netikt atpazīta.

---

## Versiju vēsture (īsi)

- **2026-12-11.1** — lekcijas/darbnīcas pēc VID uzziņas (cita veida SD ienākums liedz 50 % normu visam gadam, brīdinājumi, lekcija ar autorlīgumu „jāizvērtē”); D06 kļūda VID salīdzinājumā labota; ceturkšņa ziņojuma labošana ar VID iesniegumu (poga, iesnieguma teksta sagatave); precīzāka tekošā gada IIN aplēse (D09/D08 pieņēmumi, decembra padoms); vecā Excel žurnāla salīdzināšana un numuru iztrūkumi; „Visi gada ienākumi” Pārskatā; maināms rēķina apmaksas termiņš; versijas rinda Iestatījumu apakšā; sārtās lejupielādes pogas; Drive saites uz mapi.
- **2026-12-11.2** — izņemts darba veids „Lekcija vai darbnīca kā pakalpojums” un 50 % normas liegums visam gadam (un tā brīdinājumi); „Lekcija ar autorlīgumu” paliek kā tikai brīdinājums (norma 0, pārējiem ienākumiem 50 % saglabājas).
- **2026-12-07.2** — gada noteikumi Iestatījumos (aizslēgti, labošana ar kopsavilkumu, „tavs labojums”, jauna gada izveide, atgādinājums no 1. decembra); `rules/2027.json` (820 € / 570 €, nepārbaudītie lauki atzīmēti); numerācijas restarts jaunā gadā drošs arī apvienojot. Kopā ar 2026-12-07.1 (nepublicēta atsevišķi):
- **2026-12-07.1** — vairāku logu aizsardzība (cilne + PWA); jautājums, ja Google kontā nav datu; „Saglabāt kā” (Chrome/Edge) un lejupielāde bez atvēršanas; vienoti PDF/XML nosaukumi; Drive mapes pa mēnešiem ar esošo failu pārvietošanu; dzēstie rēķini (mape Drive, pelēka rinda, `dzestieRekini`); numerācijas pārbaude; „Nosūtīts caur e-adresi”; saraksts pa ceturkšņiem un mēnešiem.
- **2026-11-25.4** — bankas meklēšana un filtri; vairāki konti un izrakstu periodi; ienākums ar roku; atzīmes „Iesniegts un samaksāts” ceturkšņiem un IIN; kopsavilkums ar IIN atmaksu; „Ar VID viss norēķināts”; kolonna „Nodokļi jau samaksāti”; pārlūka testi repozitorijā; šī rokasgrāmata.
- **2026-11-25.1–.3** — droša sinhronizācija ar apvienošanu, sākuma ekrāns, PWA, VID XML imports un „Kā aizpildīt EDS”; žurnāla galvene paliek redzama.
- **24.11.2026.** — Gmail sūtīšana, žurnāla sadaļa, rēķinu meklēšana, dizains.
- **23.11.2026.** — Google Drive, Hanzas Perons, savs PDF, pasūtītāju imports.
- **Līdz 14.11.2026.** — pirmā versija, aprēķinu pārbaude.
