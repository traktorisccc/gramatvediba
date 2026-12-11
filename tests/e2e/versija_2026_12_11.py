# Versija 2026-12-11.1: maināms apmaksas termiņš, lekcija ar autorlīgumu, D06 un VID iesniegums, vecā žurnāla salīdzināšana,
# visi gada ienākumi, saskarnes izmaiņas (versijas rinda, lejupielādes pogas, Drive mapes saites). Tikai izdomāti dati.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _vide import ROOT, OUT
import subprocess, time, json, tempfile
from playwright.sync_api import sync_playwright
import openpyxl
PORT = 8131
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = f'http://localhost:{PORT}/'
P = lambda i, n: {"id": i, "nosaukums": n, "regNr": "40000000000", "adrese": {"iela": "Iela 1", "pilseta": "Rīga", "indekss": "LV-1001", "valsts": "LV"}, "epasts": "", "konts": "LV00TEST0000000000001", "veidne": "standarta"}
dati = {"versija": 1, "profils": {"vards": "Anna Pārbaudītāja", "personasKods": "000000-00000", "adrese": {"iela": "Parauga iela 1", "pilseta": "Rīga", "indekss": "LV-1000", "valsts": "LV"}, "iban": "LV00TEST0000000000000", "bic": "HABALV22", "epasts": "", "vieta": "Rīgā", "logo": "", "nakamaisNr": 4},
 "drive": {"konts": "anna@example.com"},
 "pasutitaji": [P('p1', 'Parauga teātris VSIA')],
 "rekini": [{"id": "r1", "nr": 1, "datums": "2026-01-05", "termins": "2026-01-19", "pasutitajsId": "p1", "valoda": "lv", "veids": "90.13", "pozicijas": [{"nosaukums": "Animācija", "daudzums": 1, "cena": 1000}],
             "pdfDrive": {"id": "f1", "saite": "https://drive.google.com/file/d/f1/view", "nosaukums": "x.pdf", "cels": "2026/Rēķini/01 janvāris", "mapeId": "mapeABC"}},
            {"id": "r3", "nr": 3, "datums": "2026-02-05", "termins": "2026-02-19", "pasutitajsId": "p1", "valoda": "lv", "veids": "90.13", "pozicijas": [{"nosaukums": "Plakāts", "daudzums": 1, "cena": 200}]}],
 "autorligumi": [],
 "darijumi": [
   {"arhivaKods": "k1", "datums": "2026-01-15", "partneris": "Parauga teātris VSIA", "info": "Rēķins 1", "summa": 1000, "virziens": "K", "kategorija": "sd", "saite": {"tips": "rekins", "kods": "r1", "nr": 1}},
   {"arhivaKods": "k2", "datums": "2026-05-05", "partneris": "Skola C", "info": "Lekcija", "summa": 150, "virziens": "K", "kategorija": "sd", "veids": "lekcija-autorligums", "arRoku": True, "avots": "cits"},
   {"arhivaKods": "k3", "datums": "2026-03-03", "partneris": "AKKA/LAA", "info": "Autoratlīdzība", "summa": 80, "virziens": "K", "kategorija": "akka"},
   {"arhivaKods": "k4", "datums": "2025-01-20", "partneris": "Parauga teātris VSIA", "info": "Rēķins", "summa": 5000, "virziens": "K", "kategorija": "sd", "veids": "90.13"},
   {"arhivaKods": "k5", "datums": "2025-02-20", "partneris": "Parauga teātris VSIA", "info": "Rēķins", "summa": 800, "virziens": "K", "kategorija": "sd", "veids": "90.13"}],
 "maksataji": {}, "gadi": {"2025": {"vsaoiDeklareta": "200"}}, "samaksas": {"2025-C1": {"zinots": 100, "maksajumi": [{"summa": 100, "datums": "2025-04-20"}]}}}
kl = []; errs = []
def ok(c, t):
    print(('✓ ' if c else '✗ ') + t)
    if not c: kl.append(t)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(accept_downloads=True, viewport={'width': 1280, 'height': 900})
    c.add_init_script("window.showSaveFilePicker=undefined;sessionStorage.setItem('gramatvediba:bez-drive','1')")
    c.route('https://fonts.googleapis.com/**', lambda r: r.abort()); c.route('https://fonts.gstatic.com/**', lambda r: r.abort())
    pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(e.stack[:400])); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    pg.goto(URL + '?bez-sw'); pg.evaluate("d=>localStorage.setItem('gramatvediba:dati', JSON.stringify(d))", dati)
    W = pg.wait_for_timeout
    # ---- 9. Apmaksas termiņš ----
    pg.goto(URL + '?bez-sw#rekini'); pg.reload(); W(500)
    ok(pg.locator('button.lejupl[data-pdf]').first.inner_text().strip() == '↓ PDF', 'rēķinu sarakstā poga „↓ PDF” (sārtā)')
    ok(pg.locator('button.lejupl[data-xml]').first.inner_text().strip() == '↓ XML', 'poga „↓ XML”')
    ok('Drive mape' in pg.inner_text('#rTab') and pg.locator('a[href="https://drive.google.com/drive/folders/mapeABC"]').count() == 1, 'Drive saite atver mapi (mapes id), teksts „Drive mape”')
    pg.click('#jauns'); W(300)
    f = '#rf '
    pg.select_option(f + '[name=pas]', 'p1'); pg.locator(f + '.dtxt').nth(0).fill('10.12.2026'); pg.locator(f + '.dtxt').nth(0).blur(); W(300)
    ok(pg.input_value(f + '[name=termins]') == '2026-12-24', 'noklusētais termiņš = datums + 14 dienas')
    ok('14 dienas' in pg.inner_text('#terminsTeksts'), 'piezīme: 14 dienas (noklusējums)')
    pg.locator(f + '.dtxt').nth(1).fill('31.12.2026'); pg.locator(f + '.dtxt').nth(1).blur(); W(300)
    ok(pg.input_value(f + '[name=termins]') == '2026-12-31' and '21 dienas' in pg.inner_text('#terminsTeksts'), 'termiņu var mainīt ar roku (21 diena)')
    pg.locator(f + '.dtxt').nth(0).fill('12.12.2026'); pg.locator(f + '.dtxt').nth(0).blur(); W(300)
    ok(pg.input_value(f + '[name=termins]') == '2026-12-31', 'ar roku mainīts termiņš nemainās līdz ar datumu')
    pg.select_option(f + '[name=veids]', 'lekcija-autorligums'); W(200)
    ok(pg.locator('#veidaBr').is_visible() and 'jautā grāmatvedei' in pg.inner_text('#veidaBr'), 'brīdinājums pirms rēķina ar lekciju ar autorlīgumu')
    pg.select_option(f + '[name=veids]', '90.13'); W(200); ok(not pg.locator('#veidaBr').is_visible(), 'brīdinājums pazūd parastam darba veidam')
    pg.fill(f + '[name=pn0]', 'Test pozīcija'); pg.fill(f + '[name=pc0]', '100'); pg.click(f + 'button[type=submit]'); W(500)
    sad = pg.evaluate("JSON.parse(localStorage.getItem('gramatvediba:dati')).rekini.find(r=>r.nr===4)")
    ok(sad and sad['termins'] == '2026-12-31' and sad['datums'] == '2026-12-12', 'saglabātajam rēķinam termiņš 31.12.2026: ' + str(sad and sad.get('termins')))
    # rēķina labošana saglabā mainīto termiņu
    pg.click('[data-labot="' + sad['id'] + '"]'); W(300)
    ok(pg.input_value(f + '[name=termins]') == '2026-12-31', 'labojot rēķinu termiņš saglabājies')
    pg.click('#atcelt'); W(200)
    # ---- 1. Lekcija ar autorlīgumu: tikai brīdinājums, 50 % pārējiem paliek ----
    ok(pg.locator(f + '[name=veids] option[value=lekcija-pakalpojums]').count() == 0, 'darba veida izvēlē nav „lekcija kā pakalpojums”')
    pg.goto(URL + '?bez-sw#ceturksnis'); W(400); pg.select_option('#g', '2026'); W(300); pg.select_option('#c', '1'); W(300)
    t = pg.inner_text('#v') if pg.locator('#v').count() else pg.inner_text('main')
    ok('Jāizvērtē' in t and 'netiek piemēroti' not in t, 'Ceturkšņos: tikai brīdinājums „Jāizvērtē”, nav soda')
    ok('(50 %)' in t, 'Ceturkšņos: parastajam ienākumam norma 50 % saglabājas')
    pg.goto(URL + '?bez-sw#deklaracija'); W(400); pg.select_option('#g', '2026'); W(300)
    t = pg.inner_text('main'); ok('Jāizvērtē' in t and 'netiek piemēroti' not in t, 'Deklarācijā: tikai brīdinājums')
    pg.goto(URL + '?bez-sw#parskats'); W(400); pg.select_option('#pg', '2026'); W(300)
    t = pg.inner_text('main'); ok('Jāizvērtē' in t and 'netiek piemēroti' not in t, 'Pārskatā: tikai brīdinājums')
    # ---- 5. Visi gada ienākumi ----
    ok('Visi 2026. gada ienākumi' in t and 'Visi ienākumi kopā' in t and 'AKKA/LAA (D1)' in t, 'Pārskatā: „Visi gada ienākumi” tabula')
    ok(pg.locator('main th', has_text='2025').count() >= 1, 'tabulā redzams arī iepriekšējais gads (2025)')
    # ---- 2. Ceturkšņa ziņojuma labošana ar VID iesniegumu, D06 ----
    pg.goto(URL + '?bez-sw#ceturksnis'); W(400); pg.select_option('#g', '2025'); W(300); pg.select_option('#c', '1'); W(400)
    ok(pg.locator('#atzIesniegums').count() == 1 and pg.locator('#atzLabots').count() == 1, 'pēc labošanas termiņa ir poga „Labots ar VID iesniegumu” (un parastā „Labots”)')
    pg.click('#atzTeksts'); W(300)
    dl = pg.inner_text('dialog.dlg'); ok('precizēt 2025. gada 1. ceturkšņa' in dl and 'Pielikumi' in dl and 'Iesniegtajā ziņojumā: 100,00' in dl, 'iesnieguma teksta sagatave')
    pg.click('dialog.dlg button[data-id=aizvert]'); W(200)
    pg.once('dialog', lambda d: d.accept()); pg.click('#atzIesniegums'); W(500)
    st = pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('gramatvediba:dati'));return {z:d.samaksas['2025-C1'],g:d.gadi['2025'].vsaoiDeklareta}})()")
    ok(st['z'].get('labots') and st['z']['labots']['zinotsPirms'] == 100 and st['z']['zinots'] > 100, 'atzīme „labots ar VID iesniegumu” un jaunā iesniegtā summa: ' + str(st['z']))
    ok(abs(float(st['g']) - (200 + st['z']['zinots'] - 100)) < 0.01, 'D06 (VSAOI deklarētā) mainīta par starpību: ' + str(st['g']))
    ok('labots ar VID iesniegumu' in pg.inner_text('#atzP'), 'panelī redzama atzīme')
    # ---- 4. Vecais žurnāls ----
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Janvāris'
    ws.append(['Žurnāls 2026']); ws.append(['Apraksts', 'Datums', 'Dokumenta nr.', 'Darījuma partneris', 'Saņemts', 'Piebildes'])
    ws.append(['Animācija', '15.01.2026', '001', 'Parauga teātris VSIA', 1000, '']); ws.append(['Video darbs', '20.02.2026', '005', 'Opera B', 5300, 'citā kontā'])
    fn = os.path.join(tempfile.gettempdir(), 'vecais_zurnals_tests.xlsx'); wb.save(fn)
    pg.goto(URL + '?bez-sw#zurnals'); W(400); pg.select_option('#zg', '2026'); W(300)
    pg.set_input_files('#vzFails', fn); W(800)
    t = pg.inner_text('main')
    ok('Žurnālā ir, rīkā nav (1)' in t and 'Opera B' in t and 'Sakrīt ar rīku: 1' in t, 'vecā žurnāla salīdzinājums: 1 sakrīt, 1 trūkst rīkā')
    ok('Rēķinu numuru iztrūkumi' in t and 'nav numuru: 2' in t, 'numuru iztrūkumi: starp 1 un 5 trūkst 2')
    pg.click('[data-vzp]'); W(500)
    n = pg.evaluate("JSON.parse(localStorage.getItem('gramatvediba:dati')).darijumi.filter(d=>d.arRoku&&d.partneris==='Opera B').length")
    ok(n == 1, 'pievienots kā ienākums ar roku'); ok('Žurnālā ir, rīkā nav' not in pg.inner_text('main'), 'pēc pievienošanas salīdzinājumā vairs nav trūkstošo')
    # ---- 6. Versijas rinda ----
    pg.goto(URL + '?bez-sw#iestatijumi'); W(500)
    ok(pg.evaluate("(()=>{const r=document.querySelector('#versijaRinda'),d=document.querySelector('#dzestVisu');return !!r&&!!d&&(d.compareDocumentPosition(r)&Node.DOCUMENT_POSITION_FOLLOWING)>0&&!r.nextElementSibling})()"), '„Rīka versija” ir lapas pašā apakšā, zem sadaļas „Dati”')
    pg.screenshot(path=OUT + '/shots/v12_11_iestatijumi.png', full_page=True)
    pg.goto(URL + '?bez-sw#rekini'); W(400); pg.screenshot(path=OUT + '/shots/v12_11_rekini.png', full_page=True)
    b.close()
srv.terminate()
print('kļūdas:', errs); print('NEIZDEVĀS:', kl if kl else 'nav'); sys.exit(1 if (kl or errs) else 0)
