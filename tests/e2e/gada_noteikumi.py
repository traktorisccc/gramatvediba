# Gada noteikumi Iestatījumos: aizslēgti pēc noklusējuma, labošana ar izmaiņu kopsavilkumu, atjaunošana, jauna gada izveide,
# atgādinājums no 1. decembra, labotās vērtības Excel pārskatā. Izdomāti dati.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _vide import ROOT, OUT
import subprocess, time, json
from playwright.sync_api import sync_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8129'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
BASE = 'http://localhost:8129/'
kl = []; errs = []
def ok(c, t):
    print(('✓ ' if c else '✗ ') + t)
    if not c: kl.append(t)
dati = {"versija": 1, "profils": {"vards": "Anna Pārbaudītāja", "personasKods": "000000-00000", "adrese": {}, "iban": "LV00TEST0000000000000", "nakamaisNr": 1},
        "pasutitaji": [], "rekini": [], "autorligumi": [], "darijumi": [
            {"arhivaKods": "k1", "datums": "2026-02-10", "partneris": "Fonds C", "info": "x", "summa": 2000, "virziens": "K", "kategorija": "sd", "veids": "90.13"}],
        "maksataji": {}, "gadi": {}}
LS = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('gramatvediba:dati'))")
with sync_playwright() as pw:
    b = pw.chromium.launch()
    def lapa(laiks=None):
        c = b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        c.add_init_script("window.showSaveFilePicker=undefined;sessionStorage.setItem('gramatvediba:bez-drive','1')")
        c.route('https://fonts.googleapis.com/**', lambda r: r.abort()); c.route('https://fonts.gstatic.com/**', lambda r: r.abort())
        pg = c.new_page()
        if laiks: pg.clock.set_fixed_time(laiks)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE); pg.evaluate("d=>localStorage.setItem('gramatvediba:dati', JSON.stringify(d))", dati)
        pg.goto(BASE + '#iestatijumi'); pg.reload(); pg.wait_for_timeout(500)
        return pg
    pg = lapa('2026-12-07T10:00:00')
    inp = lambda k: pg.locator(f'input[name="nt_{k}"]')
    ok(pg.locator('#noteikumi').count() == 1 and pg.input_value('#ntGads') == '2026', 'sadaļa „Gada noteikumi”, pašreizējais gads')
    ok(inp('minimalaAlga').get_attribute('readonly') is not None and inp('minimalaAlga').input_value() == '780', 'pēc noklusējuma aizslēgts, 2026: 780')
    ok(pg.locator('#ntIzveidot').count() == 0, '2027. gada noteikumi jau ir — poga „Izveidot” nav vajadzīga')
    pg.select_option('#ntGads', '2027'); pg.wait_for_timeout(300)
    ok(inp('minimalaAlga').input_value() == '820' and inp('neapliekamaisMinimumsMenesi').input_value() == '570', '2027: 820 € un 570 €')
    ok(pg.locator('#noteikumi tr:has(input[name="nt_vsaoiLikme"]) .tag.warn').count() == 1 and pg.locator('#noteikumi tr:has(input[name="nt_minimalaAlga"]) .tag.warn').count() == 0, 'nepārbaudītie 2027 lauki atzīmēti „pārbaudi”')
    pg.screenshot(path=OUT + '/shots/v6_noteikumi.png', full_page=True)
    # labošana 2026
    pg.select_option('#ntGads', '2026'); pg.wait_for_timeout(200)
    pg.click('#ntAtslegt'); pg.wait_for_timeout(200)
    ok(inp('minimalaAlga').get_attribute('readonly') is None and pg.locator('#ntGads').is_disabled(), 'atslēgts: lauki labojami, gada izvēle bloķēta')
    inp('minimalaAlga').fill('790'); pg.click('#ntSaglabat'); pg.wait_for_selector('dialog.dlg')
    ok('780 → 790' in pg.inner_text('dialog.dlg'), 'pirms saglabāšanas kopsavilkums „780 → 790”')
    pg.click('dialog.dlg button[data-id=ja]'); pg.wait_for_timeout(300)
    x = LS(pg)
    ok(x['noteikumi']['2026'] == {'minimalaAlga': 790, 'parbaudits': x['noteikumi']['2026'].get('parbaudits')} and x['noteikumi']['2026']['parbaudits'], 'saglabāta tikai atšķirība')
    ok(inp('minimalaAlga').get_attribute('readonly') is not None and 'tavs labojums' in pg.inner_text('#noteikumi'), 'pēc saglabāšanas aizslēdzas, redzams „tavs labojums”')
    # Excel pārskats: labotā vērtība atzīmēta
    pg.goto(BASE + '#deklaracija'); pg.wait_for_timeout(400); pg.select_option('#g', '2026'); pg.wait_for_timeout(300)
    with pg.expect_download() as dl: pg.click('#parskats')
    import openpyxl
    dl.value.save_as(OUT + '/noteikumi.xlsx'); wb = openpyxl.load_workbook(OUT + '/noteikumi.xlsx'); ws = wb['Noteikumi']
    rinda = next(r for r in ws.iter_rows(values_only=True) if r[0] and str(r[0]).startswith('Minimālā'))
    ok(rinda[1] == 790 and 'tavs labojums' in str(rinda[2]), 'Excel „Noteikumi”: 790 ar atzīmi „tavs labojums”')
    # aizejot no Iestatījumiem — aizslēdzas
    pg.goto(BASE + '#iestatijumi'); pg.wait_for_timeout(300); pg.click('#ntAtslegt'); pg.wait_for_timeout(200)
    pg.goto(BASE + '#parskats'); pg.wait_for_timeout(200); pg.goto(BASE + '#iestatijumi'); pg.wait_for_timeout(300)
    ok(inp('minimalaAlga').get_attribute('readonly') is not None, 'aizejot no Iestatījumiem, noteikumi aizslēdzas')
    # atjaunot sākotnējo
    pg.click('#ntAtslegt'); pg.wait_for_timeout(200); pg.click('[data-nt-atj="minimalaAlga"]')
    ok(inp('minimalaAlga').input_value() == '780', '„atjaunot sākotnējo” ieliek faila vērtību')
    pg.click('#ntSaglabat'); pg.wait_for_selector('dialog.dlg'); pg.click('dialog.dlg button[data-id=ja]'); pg.wait_for_timeout(300)
    ok('2026' not in (LS(pg).get('noteikumi') or {}), 'bez atšķirībām ieraksts tiek noņemts')
    # atcelt
    pg.click('#ntAtslegt'); inp('iinLikme').fill('30'); pg.click('#ntAtcelt'); pg.wait_for_timeout(200)
    ok(inp('iinLikme').input_value() == '25,5' and not LS(pg).get('noteikumi'), '„Atcelt” neko nesaglabā')
    # nepareiza vērtība
    pg.click('#ntAtslegt'); inp('vsaoiLikme').fill('150'); pg.click('#ntSaglabat'); pg.wait_for_timeout(300)
    ok('līdz 100' in pg.inner_text('#toast') and pg.locator('dialog.dlg').count() == 0, 'nepareizu vērtību saglabāt neļauj')
    pg.click('#ntAtcelt')
    pg.context.close()

    # ---------- 1. decembrī bez nākamā gada noteikumiem: atgādinājums un jauna gada izveide ----------
    pg = lapa('2027-12-02T10:00:00'); inp = lambda k: pg.locator(f'input[name="nt_{k}"]')
    pg.goto(BASE + '#parskats'); pg.wait_for_timeout(400)
    ok('2028. gada noteikumi vēl nav sagatavoti' in pg.inner_text('#view'), 'Pārskatā atgādinājums par 2028. gadu')
    pg.goto(BASE + '#iestatijumi'); pg.wait_for_timeout(400)
    pg.click('#ntIzveidot'); pg.wait_for_timeout(400)
    ok(pg.input_value('#ntGads') == '2028' and inp('minimalaAlga').input_value() == '820' and inp('minimalaAlga').get_attribute('readonly') is None, 'izveidots 2028 no 2027, uzreiz atslēgts labošanai')
    ok('vispirms minimālo algu' in pg.inner_text('#noteikumi') and pg.locator('#noteikumi .tag.warn').count() == 11, 'visi lauki jāpārbauda, norāde sākt ar minimālo algu')
    pg.screenshot(path=OUT + '/shots/v6_jauns_gads.png', full_page=True)
    inp('minimalaAlga').fill('860'); pg.click('#ntSaglabat'); pg.wait_for_selector('dialog.dlg')
    ok('820 → 860' in pg.inner_text('dialog.dlg') and 'pārbaudīti' in pg.inner_text('dialog.dlg'), 'kopsavilkums un apstiprinājums, ka pārbaudīts')
    pg.click('dialog.dlg button[data-id=ja]'); pg.wait_for_timeout(300)
    n28 = LS(pg)['noteikumi']['2028']
    ok(n28['bazesGads'] == 2027 and n28['minimalaAlga'] == 860 and n28.get('parbaudits') and n28.get('izveidots'), '2028 saglabāts ar bāzes gadu')
    ok(pg.locator('#noteikumi .tag.warn').count() == 0 and 'vēl nav sagatavoti' not in pg.inner_text('#view'), 'pēc saglabāšanas nav ne „pārbaudi”, ne atgādinājuma')
    b.close()
ok(not errs, 'nav JS kļūdu ' + '; '.join(errs[:3]))
srv.terminate(); sys.exit(1 if kl else 0)
