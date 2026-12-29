"""카드 JSON을 그림으로 뽑는다(평가용). 쓰는 법:
python3 -I render.py 카드.json 사진폴더 나올폴더 [u]
u는 움직임의 어느 때를 그릴지(0~1, 기본 .75). 장마다 1.png, 2.png …와 모두 모은 all.png가 나온다.
글자 상자가 겹치거나 카드 밖으로 나가면 글로 알려 준다."""
from concurrent.futures import ThreadPoolExecutor
import json, os, sys, pathlib, subprocess, shutil, tempfile, re, html
here = pathlib.Path(__file__).resolve().parent; base = here / 'new-editor/base'
deck, imgs, out = map(pathlib.Path, sys.argv[1:4]); u = sys.argv[4] if len(sys.argv) > 4 else '.75'
d = json.load(open(deck, encoding='utf8')); out.mkdir(parents=True, exist_ok=True)
CHROME = next((c for c in (os.environ.get('CHROME'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', shutil.which('google-chrome'), shutil.which('chromium'), shutil.which('chrome'), r'C:\Program Files\Google\Chrome\Application\chrome.exe') if c and pathlib.Path(c).exists()), None)
if not CHROME: sys.exit('크롬을 못 찾음. CHROME=크롬 실행 파일 경로를 앞에 붙여 다시 실행')
tmp = pathlib.Path(tempfile.mkdtemp())
for f in ('draw.js', 'style.css', 'pretendard.woff2', 'serif-kr.woff2', 'serif-latin.woff2'): shutil.copy(base / f, tmp)
shutil.copytree(imgs, tmp / 'img')
css = '\n'.join(re.findall(r'@font-face\s*{[^}]*}', (base / 'style.css').read_text('utf8')))
fams = sorted(set(re.findall(r'font-family:\s*([^;]+);', css)))
JS = '''const C=%s,U=%s,ONE=%s,F=%s;(async()=>{for(const f of F)for(const w of[500,600,700,800])await document.fonts.load(w+' 40px '+f,'가A1').catch(()=>0);
const I={};for(const c of C)for(const i of c.items)if(i.src&&!I[i.src]){const m=new Image();await new Promise(r=>{m.onload=m.onerror=r;m.src='img/'+i.src.slice(4)+'.jpg'});I[i.src]={frames:[m],ends:[1],total:1}}
const L=[];C.forEach((c,n)=>{const e=document.createElement('canvas');e.width=1080;e.height=1350;document.body.append(e);const g=e.getContext('2d');Draw.drawCard(g,c,U,s=>I[s]||null);
const T=c.items.filter(i=>i.t==='text').map(i=>[i.text.slice(0,12),Draw.boxOf(g,i)]);T.forEach(([t,b],q)=>{if(b.x<0||b.x+b.w>1040||b.y+b.h>1320)L.push((n+1)+'장 넘침 '+t+' 오른쪽 '+Math.round(b.x+b.w)+' 아래 '+Math.round(b.y+b.h));
T.slice(q+1).forEach(([m,a])=>{if(b.x<a.x+a.w&&a.x<b.x+b.w&&b.y<a.y+a.h-4&&a.y<b.y+b.h-4)L.push((n+1)+'장 겹침 '+t+' / '+m)})})});
const p=document.createElement('pre');p.id='log';p.style.display='none';p.textContent=L.join('\\n')||'겹치거나 넘친 글 없음';document.body.append(p)})()'''
def shot(cards, name, w, h, style, dump=False):
    page = tmp / (name + '.html')
    page.write_text(f'<meta charset=utf-8><style>{css}body{{margin:0;background:#888}}{style}</style><script src=draw.js></script><script>{JS % (json.dumps(cards), u, 0, json.dumps(fams))}</script>', 'utf8')
    a = [CHROME, '--headless=new', f'--user-data-dir={tmp}/p-{name}', '--allow-file-access-from-files', '--hide-scrollbars', f'--window-size={w},{h}', '--virtual-time-budget=9000']
    if dump:
        s = subprocess.run(a + ['--dump-dom', page.as_uri()], capture_output=True).stdout.decode('utf8','ignore')
        m = re.search(r'<pre id="log"[^>]*>(.*?)</pre>', s, re.S); print(html.unescape(m[1]) if m else '검사 결과를 읽지 못함')
    subprocess.run(a + [f'--screenshot={(out / name).resolve()}', page.as_uri()], capture_output=True, timeout=60)
rows = -(-len(d['cards']) // 4)
jobs = [(d['cards'], 'all.png', 4 * 440, rows * 545, 'body{display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px}canvas{width:430px;height:537px}', True)]
jobs += [([c], f'{n}.png', 1080, 1350, 'canvas{display:block}') for n, c in enumerate(d['cards'], 1)]
with ThreadPoolExecutor(3) as ex: list(ex.map(lambda j: shot(*j), jobs))  # 셋씩 함께 뽑아 빠르게
shutil.rmtree(tmp, ignore_errors=True); print(out / 'all.png')
