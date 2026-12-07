# Versija 2026-12-07.1: rēķini pa mēnešiem/ceturkšņiem, dzēstie rēķini, numerācija, e-adrese, „Saglabāt kā”,
# vienoti failu nosaukumi, mēnešu mapes Drive, vairāki logi vienā pārlūkā, tukšs Google konts. Tikai izdomāti dati.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _vide import ROOT, OUT
import subprocess, time, json, re, urllib.parse, datetime
from playwright.sync_api import sync_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8127'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
BASE = 'http://localhost:8127/'
G = datetime.date.today().year                     # rīks numurus pārbauda pašreizējā gadā
kl = []
def ok(c, t):
    print(('✓ ' if c else '✗ ') + t)
    if not c: kl.append(t)
P = lambda i, n, budz=False: {"id": i, "nosaukums": n, "regNr": "90000000001" if budz else "40000000001", "adrese": {"iela": "Iela 1", "pilseta": "Rīga", "indekss": "LV-1001", "valsts": "LV"},
                              "epasts": "", "konts": "LV00TEST0000000000001", "veidne": "standarta", "budzetaIestade": budz}
R = lambda i, nr, d, pas, cena: {"id": i, "nr": nr, "datums": f"{G}-{d}", "termins": f"{G}-{d}", "pasutitajsId": pas, "valoda": "lv", "veids": "90.13", "pozicijas": [{"nosaukums": f"Darbs {nr}", "daudzums": 1, "cena": cena}]}
def dati(**papild):
    d = {"versija": 1, "profils": {"vards": "Anna Pārbaudītāja", "personasKods": "000000-00000", "adrese": {"iela": "Parauga iela 1", "pilseta": "Rīga", "indekss": "LV-1000", "valsts": "LV"},
         "iban": "LV00TEST0000000000000", "bic": "HABALV22", "epasts": "", "vieta": "Rīgā", "logo": "", "nakamaisNr": 5},
         "pasutitaji": [P('p1', 'Parauga iestāde', True), P('p2', 'Studija B')],
         "rekini": [R('r1', 1, '10-05', 'p1', 100), R('r2', 2, '11-20', 'p2', 200), R('r3', 3, '12-01', 'p1', 300), R('r4', 4, '12-03', 'p2', 50.5)],
         "autorligumi": [], "darijumi": [], "maksataji": {}, "gadi": {}}
    d.update(papild); return d
errs = []
def lapa(c, url='#rekini', ielikt=None):
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'fonts.g' not in m.text and 'ERR_FAILED' not in m.text else None)
    pg.goto(BASE)
    if ielikt is not None: pg.evaluate("d=>localStorage.setItem('gramatvediba:dati', JSON.stringify(d))", ielikt)
    pg.goto(BASE + url); pg.reload(); pg.wait_for_timeout(500)
    return pg
LS = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('gramatvediba:dati'))")

# ---------- viltots Google Drive ar mapēm un pārvietošanu ----------
faili = {}; nr = [0]
def jauns(): nr[0] += 1; return 'id%d' % nr[0]
GIS = """window.google={accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken:()=>setTimeout(()=>c.callback({access_token:'tok',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.file'}),50)}),hasGrantedAllScopes:()=>true,revoke:(t,cb)=>cb&&cb()}}};"""
def drive(route):
    try: drive2(route)
    except Exception:
        import traceback; traceback.print_exc(); route.fulfill(status=500, body='x')
def drive2(route):
    req = route.request; u = urllib.parse.urlparse(req.url); qs = urllib.parse.parse_qs(u.query); p = u.path; m = req.method
    J = lambda o, st=200: route.fulfill(status=st, content_type='application/json', body=json.dumps(o))
    if p.endswith('/about'): return J({'user': {'emailAddress': 'Test@Example.com'}})
    if p == '/drive/v3/files' and m == 'GET':
        q = qs['q'][0]; par = re.search(r"'([^']*)' in parents", q).group(1)
        if "name='" not in q: return J({'files': [{'id': k, 'name': f['name'], 'modifiedTime': 'x'} for k, f in faili.items() if f['parent'] == par and not f['folder']]})
        name = re.search(r"name='((?:[^'\\]|\\.)*)'", q).group(1).replace("\\'", "'"); fold = 'folder' in q
        return J({'files': [{'id': k, 'version': str(f['version'])} for k, f in faili.items() if f['name'] == name and f['parent'] == par and f['folder'] == fold]})
    if p == '/drive/v3/files' and m == 'POST':
        b = json.loads(req.post_data); k = jauns(); faili[k] = {'name': b['name'], 'parent': (b.get('parents') or ['root'])[0], 'folder': True, 'version': 1, 'saturs': ''}; return J({'id': k})
    if p == '/upload/drive/v3/files' and m == 'POST':
        body = req.post_data_buffer.decode('latin-1'); meta = json.loads(re.search(r'\r\n\r\n(\{.*?\})\r\n--', body, re.S).group(1).encode('latin-1').decode('utf-8')); saturs = body.split('\r\n\r\n', 2)[2].rsplit('\r\n--', 1)[0]
        k = jauns(); faili[k] = {'name': meta['name'], 'parent': meta['parents'][0], 'folder': False, 'version': 1, 'saturs': saturs}; return J({'id': k, 'version': '1', 'webViewLink': 'https://drive/' + k})
    mm = re.match(r'/upload/drive/v3/files/([^/]+)$', p)
    if mm and m == 'PATCH':
        f = faili[mm.group(1)]; f['saturs'] = req.post_data_buffer.decode('latin-1'); f['version'] += 1; return J({'id': mm.group(1), 'version': str(f['version']), 'webViewLink': 'https://drive/' + mm.group(1)})
    mm = re.match(r'/drive/v3/files/([^/]+)/copy$', p)
    if mm: b = json.loads(req.post_data); k = jauns(); faili[k] = {**faili[mm.group(1)], 'name': b['name'], 'parent': b['parents'][0]}; return J({'id': k})
    mm = re.match(r'/drive/v3/files/([^/]+)$', p)
    if mm:
        f = faili.get(mm.group(1))
        if not f: return J({'error': 'nav'}, 404)
        if m == 'PATCH':                                   # pārvietošana / pārdēvēšana
            if qs.get('addParents'):
                if qs['addParents'][0] not in faili: return J({'error': 'nav mapes'}, 404)
                f['parent'] = qs['addParents'][0]
            b = json.loads(req.post_data or '{}')
            if 'name' in b: f['name'] = b['name']
            return J({'id': mm.group(1), 'webViewLink': 'https://drive/' + mm.group(1)})
        if qs.get('alt') == ['media']: return route.fulfill(status=200, content_type='application/json', body=f['saturs'])
        return J({'id': mm.group(1), 'version': str(f['version']), 'trashed': False, 'parents': [f['parent']]})
    return J({'error': '?'}, 400)
def cels(k):
    c = []
    while k in faili: c.insert(0, faili[k]['name']); k = faili[k]['parent']
    return '/'.join(c)
def mape_id(*c):
    vec = 'root'
    for d in c:
        vec = next((k for k, f in faili.items() if f['folder'] and f['name'] == d and f['parent'] == vec), None)
        if not vec: return None
    return vec

with sync_playwright() as pw:
    b = pw.chromium.launch()
    def ctx(picker=False, ar_drive=False):
        c = b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        c.add_init_script(("" if picker else "window.showSaveFilePicker=undefined;") + ("" if ar_drive else "sessionStorage.setItem('gramatvediba:bez-drive','1')"))
        c.route('https://fonts.googleapis.com/**', lambda r: r.abort()); c.route('https://fonts.gstatic.com/**', lambda r: r.abort())
        if ar_drive:
            c.route('https://accounts.google.com/gsi/client', lambda r: r.fulfill(status=200, content_type='application/javascript', body=GIS))
            c.route('https://www.googleapis.com/**', drive)
        return c

    # ---------- Saraksts pa ceturkšņiem un mēnešiem ----------
    C = ctx(); pg = lapa(C, ielikt=dati())
    grupas = pg.eval_on_selector_all('#rTab tr.r-cet, #rTab tr.r-men', 'x=>x.map(t=>t.innerText.replace(/\\s+/g," ").trim())')
    ok(len(grupas) == 4 and grupas[0].startswith(f'{G}. gada 4. ceturksnis') and '4 rēķini' in grupas[0] and '650,50' in grupas[0].replace(' ', ''), 'ceturkšņa virsraksts ar skaitu un kopsummu')
    ok([g.split(' ')[0].lower() for g in grupas[1:]] == ['decembris', 'novembris', 'oktobris'], 'mēneši jaunākie augšā')
    nrs = pg.eval_on_selector_all('#rTab tbody tr:not(.r-cet):not(.r-men) td:first-child', 'x=>x.map(t=>t.innerText)')
    ok(nrs == ['#4', '#3', '#2', '#1'], 'rēķini mēneša iekšienē pēc numura')
    pg.screenshot(path=OUT + '/shots/v5_rekini_menesi.png', full_page=True)

    # ---------- E-adrese ----------
    ok(pg.locator('[data-eadrese="r3"]').count() == 1 and pg.locator('[data-eadrese="r4"]').count() == 0, 'poga „Nosūtīts caur e-adresi” tikai budžeta iestādei')
    pg.click('[data-eadrese="r3"]'); pg.wait_for_timeout(300)
    r3 = next(r for r in LS(pg)['rekini'] if r['id'] == 'r3')
    ok(r3.get('nosutitsKam') == 'e-adrese' and r3.get('nosutits') and 'caur e-adresi' in pg.inner_text('#rTab'), 'atzīmēts kā nosūtīts caur e-adresi')
    pg.click('[data-eadrese-atcelt="r3"]'); pg.wait_for_timeout(300)
    ok('nosutits' not in next(r for r in LS(pg)['rekini'] if r['id'] == 'r3'), 'atzīmi var atcelt')

    # ---------- XML: vienots nosaukums, lejupielāde (ne atvēršana) ----------
    with pg.expect_download() as dl: pg.click('[data-xml="r3"]')
    d = dl.value
    ok(d.suggested_filename == f'Anna_Parbauditaja_rekins_3_{G}_Parauga_iestade.xml', f'XML nosaukums kā PDF ({d.suggested_filename})')
    ok('<cbc:ID>3</cbc:ID>' in open(d.path(), encoding='utf-8').read(), 'XML saturs')
    with pg.expect_download() as dl: pg.click('[data-pdf="r3"]')
    ok(dl.value.suggested_filename == f'Anna_Parbauditaja_rekins_3_{G}_Parauga_iestade.pdf', 'PDF nosaukums nemainīgs')

    # ---------- Dzēšana: ne pēdējais → pelēka rinda; pēdējais → numurs atbrīvots ----------
    pg.click('[data-dzest="r2"]'); pg.wait_for_selector('dialog.dlg')
    ok('pelēka rinda' in pg.inner_text('dialog.dlg'), 'brīdina par robu numerācijā')
    pg.click('dialog.dlg button[data-id=dzest]'); pg.wait_for_timeout(300)
    x = LS(pg)
    ok(not any(r['id'] == 'r2' for r in x['rekini']) and x['dzestieRekini'][0]['nr'] == 2 and not x['dzestieRekini'][0]['numursAtbrivots'] and x['profils']['nakamaisNr'] == 5, 'r2 dzēsts, ieraksts saglabāts, numurs netiek atbrīvots')
    ok(pg.locator('#rTab tr.dzests').count() == 1 and '#2' in pg.inner_text('#rTab tr.dzests') and 'dzēsts' in pg.inner_text('#rTab tr.dzests'), 'pelēka rinda „#2 dzēsts”')
    ok('3 rēķini' in pg.inner_text('#rTab tr.r-cet'), 'dzēstais neiet kopsummā')
    pg.click('[data-dzest="r4"]'); pg.wait_for_selector('dialog.dlg'); pg.click('dialog.dlg button[data-id=dzest]'); pg.wait_for_timeout(300)
    x = LS(pg)
    ok(x['profils']['nakamaisNr'] == 4 and pg.locator('#rTab tr.dzests').count() == 1, 'pēdējā dzēšana atbrīvo numuru, pelēkas rindas nav')
    pg.screenshot(path=OUT + '/shots/v5_dzesti.png', full_page=True)

    # ---------- Numerācija Iestatījumos ----------
    pg.goto(BASE + '#iestatijumi'); pg.wait_for_timeout(400)
    pg.fill('input[name=nakamaisNr]', '2'); pg.click('#pf button[type=submit]'); pg.wait_for_timeout(300)
    ok(LS(pg)['profils']['nakamaisNr'] == 4 and 'vismaz 4' in pg.inner_text('#toast'), 'aizņemtu numuru (dzēstais #2) saglabāt neļauj')
    pg.fill('input[name=nakamaisNr]', '10'); pg.click('#pf button[type=submit]'); pg.wait_for_timeout(300)
    ok(LS(pg)['profils']['nakamaisNr'] == 10, 'brīvu numuru var iestatīt')
    # aizņemts nākamais numurs (piem., no citas ierīces) → jaunais rēķins saņem pirmo brīvo
    x = LS(pg); x['profils']['nakamaisNr'] = 3; pg.evaluate("d=>localStorage.setItem('gramatvediba:dati', JSON.stringify(d))", x)
    pg.goto(BASE + '#rekini'); pg.reload(); pg.wait_for_timeout(400)
    pg.click('#jauns'); pg.wait_for_timeout(200)
    pg.select_option('select[name=pas]', 'p2'); pg.fill('textarea[name=pn0]', 'Jauns darbs'); pg.fill('input[name=pc0]', '10')
    pg.click('#rf button[type=submit]'); pg.wait_for_timeout(400)
    x = LS(pg)
    ok(any(r['nr'] == 4 for r in x['rekini']) and x['profils']['nakamaisNr'] == 5 and 'piešķirts #4' in pg.inner_text('#toast'), 'aizņemts #3 tiek izlaists, rēķinam #4')

    # ---------- „Saglabāt kā” (Chrome/Edge): logs ar gatavu nosaukumu, saturs ierakstīts ----------
    C2 = ctx(picker=True); pg2 = lapa(C2, ielikt=dati())
    pg2.evaluate("""() => { window.__sv = []; window.showSaveFilePicker = async (o) => { const z = { o, dati: [] }; window.__sv.push(z);
        return { createWritable: async () => ({ write: async (b) => { z.dati.push(await b.text()); }, close: async () => { z.closed = true; } }) }; }; }""")
    pg2.click('[data-xml="r1"]'); pg2.wait_for_timeout(500)
    sv = pg2.evaluate('window.__sv')
    ok(len(sv) == 1 and sv[0]['o']['suggestedName'] == f'Anna_Parbauditaja_rekins_1_{G}_Parauga_iestade.xml' and sv[0].get('closed') and '<cbc:ID>1</cbc:ID>' in sv[0]['dati'][0], '„Saglabāt kā” logs ar nosaukumu, fails ierakstīts')
    pg2.evaluate("() => { window.showSaveFilePicker = async () => { throw new DOMException('atcelts', 'AbortError'); }; }")
    pg2.evaluate("() => { document.querySelector('#toast').textContent = ''; }")
    pg2.click('[data-pdf="r1"]'); pg2.wait_for_timeout(1200)
    ok(pg2.inner_text('#toast').strip() == '' and len(pg2.evaluate('window.__sv')) == 1, 'atceļot nekas netiek saglabāts')
    C2.close()

    # ---------- Divi logi vienā pārlūkā (PWA + cilne) ----------
    C3 = ctx(); B = lapa(C3, ielikt=None)
    B.evaluate("localStorage.clear()"); B.reload(); B.wait_for_timeout(400)
    ok('Rēķinu vēl nav' in B.inner_text('#view'), 'logs B: tukšs')
    A = lapa(C3, ielikt=dati())                         # cilne A ielādē datus
    B.wait_for_timeout(600)
    ok(B.locator('[data-xml="r1"]').count() == 1, 'logs B pats ielādē datus, ko ierakstīja logs A')
    B.goto(BASE + '#iestatijumi'); B.wait_for_timeout(400)
    B.fill('input[name=vards]', 'Anna B'); B.focus('input[name=vards]')
    x = LS(A); x['profils']['epasts'] = 'no-a@example.com'; A.evaluate("d=>localStorage.setItem('gramatvediba:dati', JSON.stringify(d))", x)
    B.wait_for_timeout(500)
    ok(B.input_value('input[name=vards]') == 'Anna B', 'rakstot logā B, ievadītais nepazūd')
    B.click('#pf button[type=submit]'); B.wait_for_timeout(400)
    y = LS(B)
    ok(B.locator('dialog.dlg').count() == 1 and 'citā logā' in B.inner_text('dialog.dlg'), 'logs B brīdina: dati mainīti citā logā')
    ok(y['profils']['epasts'] == 'no-a@example.com' and len(y['rekini']) == 4 and y['profils']['vards'] == 'Anna Pārbaudītāja', 'vecā kopija nepārrakstīja loga A datus')
    C3.close()

    # ---------- Drive: tukšs konts → jautā, neko neizveido ----------
    C4 = ctx(ar_drive=True); pg4 = lapa(C4, url='#iestatijumi')
    pg4.click('#sBez') if pg4.locator('#sBez').count() else None; pg4.wait_for_timeout(300)
    pg4.click('#drSinh'); pg4.wait_for_selector('dialog.dlg'); pg4.click('dialog.dlg button[data-id=ja]'); pg4.wait_for_timeout(600)
    ok('rīka datu nav' in pg4.inner_text('dialog.dlg'), 'tukšā kontā jautā, vai pareizais konts')
    pg4.click('dialog.dlg button[data-id=cits]'); pg4.wait_for_timeout(400)
    ok(not faili and 'Pieslēgt Google Drive' in pg4.inner_text('#drive'), '„citam kontam”: Drive nekas netiek izveidots, konts atsaistīts')
    C4.close()

    # ---------- Drive: mēnešu mapes, esošo failu pārvietošana un pārdēvēšana, dzēstie ----------
    sak = jauns(); faili[sak] = {'name': 'Grāmatvedība', 'parent': 'root', 'folder': True, 'version': 1, 'saturs': ''}
    gm = jauns(); faili[gm] = {'name': str(G), 'parent': sak, 'folder': True, 'version': 1, 'saturs': ''}
    rm = jauns(); faili[rm] = {'name': 'Rēķini', 'parent': gm, 'folder': True, 'version': 1, 'saturs': ''}
    vp = jauns(); faili[vp] = {'name': f'Anna_Parbauditaja_rekins_3_{G}_Parauga_iestade.pdf', 'parent': rm, 'folder': False, 'version': 1, 'saturs': 'pdf'}
    vx = jauns(); faili[vx] = {'name': 'Rekins_3_Parauga_iestade.xml', 'parent': rm, 'folder': False, 'version': 1, 'saturs': 'xml'}
    d0 = dati(drive={'konts': 'test@example.com'})
    for r in d0['rekini']:
        if r['id'] == 'r3': r['pdfDrive'] = {'id': vp, 'saite': 'x', 'nosaukums': faili[vp]['name']}; r['driveFails'] = {'id': vx, 'saite': 'x', 'nosaukums': faili[vx]['name']}
    df = jauns(); faili[df] = {'name': 'gramatvediba-dati.json', 'parent': sak, 'folder': False, 'version': 1, 'saturs': json.dumps(d0)}
    C5 = ctx(ar_drive=True); pg5 = lapa(C5, url='#rekini', ielikt=d0)
    pg5.click('#sPieslegt'); pg5.wait_for_timeout(6000)
    ok(cels(vp) == f'Grāmatvedība/{G}/Rēķini/12 decembris/Anna_Parbauditaja_rekins_3_{G}_Parauga_iestade.pdf', f'esošais PDF pārvietots uz mēneša mapi ({cels(vp)})')
    ok(cels(vx) == f'Grāmatvedība/{G}/Rēķini/12 decembris/Anna_Parbauditaja_rekins_3_{G}_Parauga_iestade.xml', f'esošais XML pārvietots un pārdēvēts ({cels(vx)})')
    okt = mape_id('Grāmatvedība', str(G), 'Rēķini', '10 oktobris')
    ok(okt and sorted(f['name'] for f in faili.values() if f['parent'] == okt) == [f'Anna_Parbauditaja_rekins_1_{G}_Parauga_iestade.pdf', f'Anna_Parbauditaja_rekins_1_{G}_Parauga_iestade.xml'], 'jaunie faili oktobra mapē')
    ok(not [f for f in faili.values() if f['parent'] == rm and not f['folder']], 'mapē „Rēķini” vairs nav vaļēju failu')
    x = LS(pg5); r3 = next(r for r in x['rekini'] if r['id'] == 'r3')
    ok(r3['pdfDrive']['id'] == vp and r3['pdfDrive']['cels'] == f'{G}/Rēķini/12 decembris', 'rēķinā pierakstīts faila ceļš (otrreiz nepārvieto)')
    # datuma maiņa → faili pārvietojas līdzi
    pg5.click('[data-labot="r3"]'); pg5.wait_for_timeout(300)
    pg5.locator('#rf .dtxt').first.fill(f'15.11.{G}'); pg5.locator('#rf .dtxt').first.blur(); pg5.click('#rf button[type=submit]'); pg5.wait_for_timeout(6000)
    ok(cels(vp).startswith(f'Grāmatvedība/{G}/Rēķini/11 novembris/'), 'pēc datuma maiņas PDF novembra mapē')
    ok(len([f for f in faili.values() if f['name'].startswith('Anna_Parbauditaja_rekins_3_') and not f['folder']]) == 2, 'nav dubultu failu pēc labošanas')
    # dzēšana → „Dzēstie rēķini”
    pid = next(r for r in LS(pg5)['rekini'] if r['id'] == 'r1')['pdfDrive']['id']
    pg5.click('[data-dzest="r1"]'); pg5.wait_for_selector('dialog.dlg')
    ok('Dzēstie rēķini' in pg5.inner_text('dialog.dlg') and 'rekins_1_' in pg5.inner_text('dialog.dlg'), 'dzēšot parāda, kuri Drive faili tiks pārvietoti')
    pg5.click('dialog.dlg button[data-id=dzest]'); pg5.wait_for_timeout(5000)
    ok(cels(pid) == f'Grāmatvedība/{G}/Rēķini/Dzēstie rēķini/Anna_Parbauditaja_rekins_1_{G}_Parauga_iestade.pdf' and pid in faili, 'dzēstā rēķina PDF pārvietots, nevis izdzēsts')
    ok(all(f['parvietots'] for f in LS(pg5)['dzestieRekini'][0]['faili']), 'atzīmēts kā pārvietots')
    pg5.screenshot(path=OUT + '/shots/v5_drive.png', full_page=True)
    b.close()

ok(not errs, 'nav JS kļūdu ' + ('; '.join(errs[:3]) if errs else ''))
srv.terminate()
sys.exit(1 if kl else 0)
