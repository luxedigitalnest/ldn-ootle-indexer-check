"""Offline Chromium QA. Public endpoints intercepted with the separately recorded observations."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
import json, os
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
url="https://ootle-qa.invalid/"
# Intercept the entire virtual origin locally. No requests go to that host.
info={'version':'0.56.0','network':'esmeralda','network_byte':38,'current_epoch':13422,'transaction_retention_epochs':50,'transaction_receipt_retention_epochs':1000,'event_retention_epochs':1000,'verify_substate_proofs':True,'substate_cache_max_serve_lag_secs':300}
health={'version':'0.56.0','current_epoch':13422,'db_ok':True,'epoch_manager_ok':True,'network_ok':True,'status':'ok'}
with sync_playwright() as p, TemporaryDirectory() as tmp:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1240,'height':960},accept_downloads=True)
    errors=[]; page.on('pageerror',lambda err:errors.append(str(err)))
    requests=[];mode={'failure':False}
    def route(r):
        requests.append((r.request.method,r.request.url));path=r.request.url.rsplit('/',1)[-1]
        if mode['failure'] and 'indexer-b' in r.request.url: r.abort();return
        payload={'health':health,'ready':{},'info':info}[path]
        r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps(payload))
    page.route('https://**.ootle.tari.com/**',route)
    def asset(r):
        filename=r.request.url.removeprefix(url) or 'index.html'
        allowed={'index.html':'text/html','style.css':'text/css','app.mjs':'text/javascript','core.mjs':'text/javascript','capture.mjs':'text/javascript'}
        if filename not in allowed: r.fulfill(status=404,body='Not found');return
        r.fulfill(status=200,content_type=allowed[filename],body=(ROOT/filename).read_text())
    page.route(url+'**',asset)
    page.goto(url); expect(page.locator('#export')).to_be_disabled(); assert page.locator('h1').inner_text()=='Ootle Indexer Check'
    page.get_by_role('button',name='Replay captured testnet sample').click();expect(page.locator('#result')).to_contain_text('CAPTURED SAMPLE');expect(page.locator('#cards article')).to_have_count(2);assert requests==[]
    page.locator('#epoch').fill('13300');page.locator('#kind').select_option('body');page.locator('#estimate').click();expect(page.locator('#estimate-result')).to_contain_text('At or beyond configured retention window')
    page.locator('#kind').select_option('receipts');page.locator('#estimate').click();expect(page.locator('#estimate-result')).to_contain_text('Within configured window')
    page.locator('#epoch').fill('1e4');page.locator('#estimate').click();expect(page.locator('#estimate-result')).to_contain_text('positive integer')
    with page.expect_download() as d:page.locator('#export').click()
    path=Path(tmp)/'report.json';d.value.save_as(str(path));report=json.loads(path.read_text());assert report['mode']=='captured';assert report['comparison']['status']=='REPORTS_AGREE';assert 'lastEstimate' not in report
    print('PASS 1: captured replay, retention, invalid input, labeled report export')
    page.locator('#refresh').click();expect(page.locator('#result')).to_contain_text('LIVE PUBLIC HTTP OBSERVATIONS',timeout=10000);expect(page.locator('#result')).to_contain_text('Reports agree');assert len(requests)==6;assert all(method=='GET' for method,_ in requests)
    print('PASS 2: six intercepted GETs, comparison, no writes')
    mode['failure']=True;page.locator('#refresh').click();expect(page.locator('#result')).to_contain_text('Insufficient or unhealthy',timeout=10000);expect(page.locator('#cards article')).to_have_count(2);assert page.locator('#cards').inner_text().count('Check required')==1
    print('PASS 3: failed indexer cannot be presented as ready')
    page.locator('#network').select_option('mainnet');expect(page.locator('#cards article')).to_have_count(0);expect(page.locator('#export')).to_be_disabled();expect(page.locator('#result')).to_contain_text('No current measurement')
    print('PASS 4: network change clears stale results and export')
    page.locator('#replay').click();page.screenshot(path=str(ROOT/'desktop-preview.png'),full_page=True)
    page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(ROOT/'mobile-preview.png'),full_page=True);assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
    assert not errors, errors
    print('PASS 5: desktop/mobile responsive layout, no JS errors')
    b.close()

