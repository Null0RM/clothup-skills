"""브랜드 이야기 카드와 본문을 기계로 셀 수 있는 것만 점검한다. 재미와 흐름은 사람이 읽어서 본다.
쓰는 법: python3 check.py 1편.json 2편.json [--caption 1편.txt 2편.txt]
카드 JSON은 편집 화면 저장소의 deck/ep1, deck/ep2 안 deck 값({name, cards:[{name, items}]})."""
import json, re, sys

def load(p):
    d = json.loads(open(p, encoding='utf8').read().strip().split('\n')[0]) if p.endswith('.txt') else json.load(open(p, encoding='utf8'))
    d = d.get('data', d)
    return json.loads(d['deck']) if isinstance(d.get('deck'), str) else d

args = sys.argv[1:]
caps = args[args.index('--caption') + 1:] if '--caption' in args else []
decks = [load(p) for p in (args[:args.index('--caption')] if caps else args)]
found = []
say = lambda where, what: found.append(f'{where}: {what}')
sents = lambda s: [x.strip() for x in re.split(r'(?<=[.?!])\s+|\n\n', s.replace('\n', ' ').replace('  ', '\n\n')) if x.strip()]

for e, d in enumerate(decks, 1):
    ep, cards = f'{e}편', d['cards']
    words = lambda c: ' '.join(i['text'].replace('\n', ' ') for i in c['items'] if i['t'] == 'text')
    top = max((i for i in cards[0]['items'] if i['t'] == 'text'), key=lambda i: i['size'], default=None)
    if top and not re.search(r'까\??$|\?$|[은는을를이가] ?\??$|이유$|까닭$', top['text'].strip()): say(f'{ep} 1장', f'표지 제목이 묻는 말이 아님 "{top["text"]}". 결과만 보여 주고 방법은 숨김'.replace('\n', ' '))
    if '파헤쳐 볼까요' not in words(cards[-1]): say(ep, '맨 끝에 공통 마지막 장이 없음')
    for k, c in enumerate(cards, 1):
        for bad in re.findall(r'수 있지만|찾지 못했|확인되지 않|직접 읽었|직접 조사', words(c)): say(f'{ep} {k}장', f'"{bad}" 같은 단서나 수고를 내세우는 말. 카드에서 빼고 본문이나 출처 표로')
    body_all, stock_run, big = [], [], []
    if len(cards) > 10: say(ep, f'{len(cards)}장. 공통 마지막 장까지 8~10장')
    n_photo = n_stock = 0
    for k, c in enumerate(cards, 1):
        w = f'{ep} {k}장'
        T = [i for i in c['items'] if i['t'] == 'text' and i['text'] != 'clothup']
        P = [i for i in c['items'] if i['t'] == 'photo']
        S = [i for i in c['items'] if i['t'] == 'scene']
        body = [i for i in T if 34 <= i['size'] <= 46]
        title = [i for i in T if i['size'] >= 54]
        full = any(p['w'] >= 1000 and p['h'] >= 700 for p in P)
        if k > 1 and full and any(t['size'] >= 60 for t in title): big.append(k)
        for t in title:
            if re.search(r'[가-힣]다\.?$', t['text'].strip()): say(w, f'제목이 ~다로 맺음 "{t["text"].strip()[-14:]}"'.replace('\n', ' '))
        body_all += [(k, s) for i in body for s in sents(i['text'])]
        chars = sum(len(i['text']) for i in body)
        if chars > 170: say(w, f'본문 {chars}자. 줄일 것')
        for p in P:
            n_photo += 1
            own = bool(p.get('owner'))
            n_stock += not own
            if own and not any('©' in t['text'] or '공식몰' in t['text'] for t in T): say(w, '브랜드 사진인데 ©가 없음')
            if p.get('mark') and not any(p['mark'] in t['text'] for t in T): say(w, f'{p["mark"]} 사진인데 그 표시가 카드에 없음')
            if not own and not any(re.search(r'Unsplash|Pexels|직접|©', t['text']) for t in T): say(w, '대신 쓴 사진인데 찍은 사람이 없음')
        stock_run.append(bool(P) and all(not p.get('owner') for p in P))
        moving = any(p.get('move', 'still') != 'still' for p in P) or any(not s.get('still') for s in S) or any(t.get('show') for t in T)
        if k <= 2 and not moving: say(w, '움직임이 없음. 1장과 2장은 작게라도 움직임')
    if len(big) > 2: say(ep, f'표지처럼 큰 사진에 큰 제목인 안쪽 장이 {len(big)}장: {big}')
    run = 0
    for k, s in enumerate(stock_run, 1):
        run = run + 1 if s else 0
        if run == 3: say(ep, f'{k-2}~{k}장이 이어서 대신 쓴 사진. 실제 사진을 부탁하거나 하나를 글이나 그림으로')
    if n_photo and n_stock / n_photo > .5: say(ep, f'사진 {n_photo}장 중 {n_stock}장이 대신 쓴 사진')
    end = lambda s: (re.search(r'(대요|[가-힣]{2})[.?!”"]*$', s) or [None, ''])[1]
    ends = [(k, end(s)) for k, s in body_all]
    da = [k for k, s in body_all if re.search(r'다\.?$', s)]
    if len(da) > len(body_all) / 3: say(ep, f'카드 본문 {len(body_all)}문장 중 {len(da)}문장이 ~다')
    dae = [k for k, s in ends if s == '대요']
    if len(dae) > 3: say(ep, f'~대요가 {len(dae)}번 ({dae}장). 두세 번까지')

for e, p in enumerate(caps, 1):
    s = open(p, encoding='utf8').read().strip(); w = f'{e}편 본문'
    if len(s) > 2200: say(w, f'{len(s)}자. 인스타그램은 2,200자까지')
    if len(re.findall(r'(?m)(?<!\w)#\S+', s)) not in (4, 5): say(w, '태그가 네다섯 개가 아님')
    if '사진 ·' not in s: say(w, '사진 출처(사진 · …)가 없음')
    if len(caps) > 1:
        other = 2 if e == 1 else 1
        if f'{other}편' not in s: say(w, f'{other}편으로 가는 안내가 없음')
    if e <= len(decks):
        for k, c in enumerate(decks[e-1]['cards'], 1):
            if any(i['t'] == 'photo' for i in c['items']) and f'{k}장' not in s: say(w, f'{k}장 사진 출처가 없음')
# 카드만 읽어도 이해되는지: 본문에만 있는 숫자를 찾는다. 이야기를 아는 데 필요하면 카드로 옮기고, 아니면 둔다.
NUM = r'\d[\d,.]*(?:억 ?\d*천?만?|천만|만|천)?\s?(?:원|명|%|년|월|일|번|벌|곳|배|장|개)'
norm = lambda s: re.sub(r'[\s,]', '', s)
for e, p in enumerate(caps, 1):
    if e > len(decks): break
    story = re.split(r'(?m)^(?:참고|사진) ·', open(p, encoding='utf8').read())[0]
    onto = norm(' '.join(str(i.get('text') or i.get('data') or '') for c in decks[e-1]['cards'] for i in c['items']))
    miss = [m for m in dict.fromkeys(x.strip() for x in re.findall(NUM, story)) if re.match(r'[\d.억천만]+', norm(m))[0] not in onto]
    if miss: say(f'{e}편', '본문에만 있는 숫자: ' + ', '.join(miss) + '. 이야기에 꼭 필요하면 카드에도')
print('\n'.join(found) or '걸린 곳 없음'); print(f'\n모두 {len(found)}곳')
