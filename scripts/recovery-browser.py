import sys,re
from datetime import date,timedelta
synthetic_day=date(2088,8,17).isoformat()
expected_day=(date.fromisoformat(synthetic_day)-timedelta(days=1)).isoformat()
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:18932'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME_PATH','/tmp/chromium'),args=['--no-sandbox'])
 for mobile in [False,True]:
  ctx=b.new_context(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 900},is_mobile=mobile,has_touch=mobile)
  ctx.add_init_script("const OriginalAudio=window.AudioContext;if(OriginalAudio){window.AudioContext=class extends OriginalAudio{constructor(...args){super(...args);window.recoveryAudio=this;} createOscillator(){window.recoveryTones=(window.recoveryTones||0)+1;return super.createOscillator()}}}")
  page=ctx.new_page();page.set_default_timeout(9000)
  req=[];page.on('request',lambda r:req.append((r.method,r.url)));page.on('pageerror',lambda e:print('JS error',e))
  def visit(path):
   r=page.goto(base+path,wait_until='domcontentloaded');assert r.status==200,(path,r.status)
  for path in ['/','/en','/gr','/es','/ar']:visit(path)
  for path in ['/en/birth-chart','/gr/genethlios-chartis','/es/carta-natal','/ar/kharitat-almilad']:
   visit(path);assert page.locator('form.natal-form-inner').count()==1
  visit('/')
  if mobile:page.locator('[data-drawer-open]').first.click();page.locator('#astro-mobile-drawer').get_by_role('link',name=re.compile('Doğum Haritası')).first.click()
  else:page.locator('a[href="/dogum-haritasi"]:visible').first.click()
  page.locator('#birth-date').fill(synthetic_day);page.locator('#birth-hour').select_option('00');page.locator('#birth-min').select_option('30');page.locator('#birth-place').fill('Istanbul')
  page.locator('form.natal-form-inner [data-calculate]').click();page.locator('#natal-results').wait_for();actual=page.locator('#natal-results').inner_text();assert expected_day in actual and '21:30' in actual,'reference UTC mismatch'
  page.locator('#birth-place').fill('Unknown-test-place');page.locator('form.natal-form-inner [data-calculate]').click();page.locator('[role=alert]').wait_for();assert page.locator('#natal-results').count()==0
  visit('/sinastri');page.locator('form [data-calculate]').click();out=page.locator('div[aria-live=polite]').last.inner_text();assert 'Uyumlu Açılar' in out,out[:300]
  visit('/ebced');page.locator('#aName').fill('Test');page.locator('#aArabic').fill('اب');page.locator('#ebced-form button[type=submit]').click();out=page.locator('#result').inner_text();assert re.search(r'\b3\b',out),out[:300]
  visit('/meditasyon-ve-frekans');assert page.evaluate('!window.recoveryAudio');page.locator('[data-sanc-play]').first.click();page.wait_for_function("""document.querySelector('[data-sanc-play]').getAttribute('aria-pressed')==='true'""");page.wait_for_function("window.recoveryAudio?.state==='running' && window.recoveryAudio.currentTime>0");page.locator('[data-sanc-play]').first.click()
  assert not ctx.cookies() and page.evaluate('localStorage.length+sessionStorage.length')==0
  assert all(m=='GET' and synthetic_day not in u and 'p1_date' not in u for m,u in req)
  for path in ['/account','/api/auth/providers','/api/payment/webhook']:assert page.request.get(base+path).status==503
  print('passed',mobile,base,flush=True);ctx.close()
 b.close()
