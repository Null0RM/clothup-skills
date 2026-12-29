// 편집 화면. 움직이는 카드는 고치는 동안에도 계속 움직이고, 멈춘 카드는 이미지로 받음.
(() => {
const $ = id => document.getElementById(id), { W, H, drawCard, boxOf, unplace, lengthOf, moves, WHAT } = Draw;
const clone = o => JSON.parse(JSON.stringify(o)), FPS = 30, KEY = `clothup-${BRAND.key}-`, EPS = Object.keys(START);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const decks = clone(START); // 편마다 { name, cards }
let ep = EPS[0], deck = decks[ep], cur = 0, sel = null, playing = true, u = 0, sheet = false, busy = false;
const card = () => deck.cards[cur], item = () => card().items.find(i => i.id === sel);
const alive = c => moves(c, res), borrowed = c => c.items.find(i => i.t === 'photo' && i.owner);
const seconds = c => lengthOf(c) / (c.speed || 1);
const main = $('card').getContext('2d');

// ---------- 그림 읽기 ----------
const pics = {}, isFile = src => src.startsWith('img:');
const urlOf = src => isFile(src) ? `img/${src.slice(4)}.jpg` : '/_blob/' + src;
const res = src => pics[src]?.frames ? pics[src] : null;
/** GIF·WebP는 장마다 풀어 둠(브라우저의 ImageDecoder) */
async function decode(blob) {
  const type = blob.type, limit = (w, h, most = 900) => { const k = Math.min(1, most / Math.max(w, h)); return { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'high' }; };
  if (/gif|webp/.test(type) && 'ImageDecoder' in window && await ImageDecoder.isTypeSupported(type)) {
    const d = new ImageDecoder({ data: await blob.arrayBuffer(), type }); await d.tracks.ready; await d.completed;
    const n = Math.min(300, d.tracks.selectedTrack.frameCount), frames = [], ends = []; let t = 0;
    for (let i = 0; i < n; i++) { const { image } = await d.decode({ frameIndex: i }); t += image.duration ? image.duration / 1000 : 100;
      frames.push(await createImageBitmap(image, limit(image.displayWidth, image.displayHeight))); ends.push(t); image.close(); }
    d.close(); return { frames, ends, total: t };
  }
  const b = await createImageBitmap(blob); return { frames: [Math.max(b.width, b.height) > 2700 ? await createImageBitmap(b, limit(b.width, b.height, 2700)) : b], ends: [1], total: 1 };
}
async function needPics(cards = deck.cards) {
  const ids = new Set(cards.flatMap(c => c.items).filter(i => i.src).map(i => i.src));
  await Promise.all([...ids].filter(id => !pics[id]).map(id => { const p = pics[id] = {}; return p.wait = (async () => { try { const r = await fetch(urlOf(id)); if (!r.ok) throw 0; pics[id] = await decode(await r.blob()); } catch { delete pics[id]; } })(); }));
  await Promise.all([...ids].map(id => pics[id]?.wait));
}

// ---------- 저장 ----------
const me = Math.random().toString(36).slice(2), say = s => { $('saved').textContent = s; };
const usable = d => d && Array.isArray(d.cards) && d.cards.length > 0 && d.cards.every(c => c && Array.isArray(c.items) && typeof c.bg === 'string');
const stores = Object.fromEntries(EPS.map(k => [k, { doc: null, ready: false, timer: 0, writing: false, dirty: false, seen: '', text: '여는 중' }]));
const tell = (k, s) => { stores[k].text = s; if (k === ep) say(s); };
const local = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, set(k) { try { localStorage.setItem(KEY + k, JSON.stringify(decks[k])); return true; } catch { return false; } } };
function changed(k = ep) { const s = stores[k]; s.dirty = true; tell(k, '저장하는 중'); clearTimeout(s.timer); s.timer = setTimeout(save, 700, k); }
async function save(k) {
  const s = stores[k]; if (!s.ready || !s.dirty || s.writing) return;
  if (!s.doc) { s.dirty = false; return tell(k, local.set(k) ? '이 브라우저에만 저장됨' : '저장할 수 없음'); }
  s.writing = true; s.dirty = false;
  try { const text = JSON.stringify(decks[k]); s.seen = text; await s.doc.set({ deck: text, by: me, at: new Date().toISOString() }); if (!s.dirty) tell(k, '저장됨'); }
  catch (e) { s.dirty = true; tell(k, '저장하지 못했어요. 잠시 뒤 다시 할게요'); console.error(e); await new Promise(r => setTimeout(r, 4000)); }
  s.writing = false; if (s.dirty && s.doc) { clearTimeout(s.timer); s.timer = setTimeout(save, 700, k); }
}
/** 다른 곳(스레드의 Claude, 다른 창)에서 고친 것을 화면으로. 보던 중이면 되돌리기로 돌아갈 수 있음 */
function take(k, next, live) {
  if (k !== ep) { decks[k] = clone(next); return; }
  if (live) mark(); setDeck(clone(next)); if (!item()) sel = null; needPics(); panel(); buttons();
}
function setDeck(d) { deck = decks[ep] = d; cur = Math.min(cur, d.cards.length - 1); strip(); }
async function connect() {
  let db = null; try { db = await Promise.race([window.claude?.use?.('db') ?? null, new Promise(r => setTimeout(r, 10000, null))]); } catch {}
  for (const k of EPS) {
    const s = stores[k]; let away = false;
    const offline = () => { if (s.ready) return; s.ready = away = true; const l = local.get(k); if (usable(l) && !s.dirty) take(k, l); tell(k, '고치면 이 브라우저에 저장돼요'); save(k); };
    if (!db) { offline(); continue; }
    const d = db.doc('deck/' + k), timer = setTimeout(offline, 10000);
    d.onSnapshot(snap => {
      const v = snap.exists ? snap.data() : null;
      if (v && v.by !== me && v.deck !== s.seen && !s.dirty && !s.writing) { try { const n = JSON.parse(v.deck); if (usable(n)) { s.seen = v.deck; take(k, n, s.ready); } } catch (e) { console.error(e); } }
      if (snap.metadata?.fromCache) return; // 저장소가 확인해 준 뒤에만 저장을 시작함
      clearTimeout(timer); s.doc = d; s.ready = true; if (away && undo.some(p => p.ep === k)) s.dirty = true; away = false;
      if (s.dirty) save(k); else tell(k, v ? '저장됨' : '고치면 바로 저장돼요');
    }, e => { console.error(e); clearTimeout(timer); s.doc = null; s.ready = false; offline(); });
  }
}
addEventListener('beforeunload', e => { if (EPS.some(k => stores[k].dirty && stores[k].doc)) e.preventDefault(); });

// ---------- 되돌리기 ----------
let undo = [], redo = [], lastTag = '', lastTime = 0;
/** 고치기 직전에 부름. 같은 곳을 이어서 고치면 한 번으로 침 */
function mark(tag) { const now = Date.now(); if (tag && tag === lastTag && now - lastTime < 1200) { lastTime = now; return; } lastTag = tag; lastTime = now; undo.push({ s: JSON.stringify(deck), cur, ep }); if (undo.length > 200) undo.shift(); redo = []; buttons(); }
function step(from, to) { const p = from.pop(); if (!p) return; if (p.ep !== ep) go(p.ep); to.push({ s: JSON.stringify(deck), cur, ep }); cur = p.cur; setDeck(JSON.parse(p.s)); lastTag = ''; if (!item()) sel = null; needPics(); panel(); buttons(); changed(); }
function buttons() { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; [...$('strip').children].forEach((b, i) => b.setAttribute('aria-current', i === cur && !sheet)); }
$('undo').onclick = () => step(undo, redo); $('redo').onclick = () => step(redo, undo);

// ---------- 오른쪽 판 ----------
const TEXTS = ['#ffffff', '#dfe5ee', '#22262c', '#565c66', '#e5533d', '#e0a21b', '#7fa0ff'], GROUNDS = ['#f3eee3', '#fffdf8', '#dcdde2', '#22262c', '#14181f', '#e5533d', '#e0a21b'];
const WAYS = [['가만히', 'still'], ['다가가기', 'in'], ['물러나기', 'out'], ['오른쪽', 'right'], ['왼쪽', 'left'], ['아래로', 'down'], ['위로', 'up']];
function slider(name, min, max, stepBy, value, show, set) {
  const o = el('output', { textContent: show(value) }), i = el('input', { type: 'range', min, max, step: stepBy, value, ariaLabel: name });
  i.oninput = () => { mark(name + sel + cur); set(+i.value); o.textContent = show(+i.value); changed(); };
  return el('label', { className: 'row' }, name, i, o);
}
function colors(name, list, get, set) {
  const box = el('div', { className: 'dots' }), dots = list.map(c => { const b = el('button', { type: 'button', title: c, ariaLabel: `${name} ${c}` }); b.style.background = c; b.onclick = () => { mark(); set(c); changed(); show(); }; return b; });
  const free = el('input', { type: 'color', ariaLabel: `${name} 직접 고르기` }); free.oninput = () => { mark(name + sel + cur); set(free.value); changed(); show(); };
  const show = () => { dots.forEach((b, i) => b.setAttribute('aria-pressed', list[i] === get())); free.value = get(); }; show(); box.append(...dots, free);
  return el('div', { className: 'row' }, name, box);
}
function choose(name, list, get, set) {
  const box = el('div', { className: 'seg' }), show = () => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', list[i][1] === get()));
  list.forEach(([label, v]) => { const b = el('button', { type: 'button', textContent: label }); b.onclick = () => { mark(); set(v); changed(); show(); }; box.append(b); }); show();
  return el('div', { className: 'row' }, name, box);
}
const removeButton = it => { const b = el('button', { type: 'button', className: 'del', textContent: '지우기' }); b.onclick = () => remove(it); return b; };
function remove(it) { mark(); card().items = card().items.filter(i => i !== it && i.credit !== it.id); sel = null; changed(); panel(); }
function panel() {
  const c = card(), p = $('panel'), words = [], shapes = [];
  for (const it of c.items) {
    const box = el('div', { className: 'item' }), more = el('div', { className: 'more' }); box.dataset.id = it.id;
    if (it.t === 'text') {
      const a = el('textarea', { value: it.text, rows: it.text.split('\n').length, ariaLabel: '글', spellcheck: false });
      const fit = () => { a.rows = a.value.split('\n').length; if (!CSS.supports('field-sizing', 'content')) { a.style.height = 'auto'; a.style.height = a.scrollHeight + 'px'; } };
      a.onfocus = () => pick(it.id); a.oninput = () => { mark('글' + it.id + cur); it.text = a.value; fit(); changed(); };
      more.append(slider('크기', 20, 160, 1, it.size, v => v + '', v => it.size = v));
      more.append(choose('굵기', [['보통', 500], ['굵게', 700], ['제목', 800]], () => it.weight, v => it.weight = v), choose('글꼴', [['고딕', false], ['명조', true]], () => !!it.serif, v => it.serif = v), choose('움직임', [['가만히', false], ['한 줄씩 나타나기', true]], () => !!it.show, v => { it.show = v; u = 0; kind(); }), slider('줄 간격', 1, 2, .02, it.lead || 1.26, v => v.toFixed(2), v => it.lead = v));
      more.append(slider('줄 폭', 300, 984, 4, it.w || 900, v => v + '', v => it.w = v), colors('색', TEXTS, () => it.color, v => it.color = v), removeButton(it));
      box.append(a, more); words.push(box); requestAnimationFrame(fit);
    } else {
      const b = el('button', { type: 'button', className: 'name', textContent: it.label || '넣은 그림' }); b.onclick = () => pick(it.id);
      if (it.t === 'photo') {
        const swap = el('button', { type: 'button', textContent: '사진 바꾸기' }), pct = v => Math.round(v * 100) + '%'; swap.onclick = () => { swapping = it.id; $('file').click(); };
        more.append(swap, choose('움직임', WAYS, () => it.move || 'still', v => { it.move = v; u = 0; kind(); }), slider('가까이', 1, 4, .01, it.z || 1, v => v.toFixed(2) + '배', v => it.z = v),
          slider('좌우', 0, 1, .01, it.px ?? .5, pct, v => it.px = v), slider('위아래', 0, 1, .01, it.py ?? .5, pct, v => it.py = v), slider('칸 높이', 200, 1350, 10, it.h, v => v + '', v => it.h = v),
          slider('글 쪽 어둡게', 0, 1, .02, it.shade || 0, pct, v => it.shade = v), slider('전체 어둡게', 0, .9, .02, it.dim || 0, pct, v => it.dim = v), removeButton(it));
      } else if (it.t === 'scene') {
        const a = el('textarea', { value: it.data || '', rows: String(it.data || '').split('\n').length, className: 'data', ariaLabel: '내용', spellcheck: false, title: WHAT[it.kind] || '' }); a.oninput = () => { mark('내용' + it.id + cur); it.data = a.value; a.rows = a.value.split('\n').length; changed(); };
        more.append(a, el('p', { className: 'note', textContent: '적는 법: ' + (WHAT[it.kind] || '').replace('\n', ' / ') }), choose('움직임', [['가만히', true], ['움직이기', false]], () => !!it.still, v => { it.still = v; u = 0; kind(); }), slider('크기', .2, 3, .01, it.s || 1, v => Math.round(v * 100) + '%', v => it.s = v), colors('색', TEXTS, () => it.color, v => it.color = v), colors('포인트 색', TEXTS, () => it.accent, v => it.accent = v), removeButton(it));
      } else if (it.t === 'stitch') more.append(slider('길이', 40, 888, 2, it.w, v => v + '', v => it.w = v), colors('색', TEXTS, () => it.color, v => it.color = v), removeButton(it));
      else more.append(slider('크기', .2, 3, .01, it.s || 1, v => Math.round(v * 100) + '%', v => it.s = v), slider('기울기', -20, 20, .5, it.r || 0, v => v + '°', v => it.r = v), removeButton(it));
      box.append(b, more); shapes.push(box);
    }
  }
  const text = el('button', { type: 'button', textContent: '+ 글' }), full = el('button', { type: 'button', textContent: '+ 사진' }), pic = el('button', { type: 'button', textContent: '+ 그림·GIF' });
  text.onclick = () => { mark(); const dark = parseInt(c.bg.slice(1, 3), 16) < 128, it = { id: 'n' + Date.now().toString(36), t: 'text', text: '새 글', x: 96, y: 640, size: 60, weight: 800, lead: 1.26, color: dark ? '#ffffff' : '#22262c' }; c.items.push(it); changed(); panel(); pick(it.id, true); };
  pic.onclick = () => { swapping = null; $('file').click(); }; full.onclick = () => { swapping = 'new'; $('file').click(); };
  const act = (name, fn, off) => { const b = el('button', { type: 'button', textContent: name, disabled: !!off }); b.onclick = () => { mark(); fn(deck.cards); sel = null; changed(); setDeck(deck); needPics(); panel(); buttons(); }; return b; };
  const key = () => 'k' + Date.now().toString(36), first = START[ep].cards.find(x => x.key === c.key), last = deck.cards.length - 1;
  const swap = to => list => { [list[cur], list[to]] = [list[to], list[cur]]; cur = to; };
  p.replaceChildren(el('h2', { textContent: '글' }), ...words, el('h2', { textContent: '사진과 그림' }), ...shapes, el('div', { className: 'add' }, text, full, pic),
    el('h2', { textContent: '이 카드' }), el('div', { className: 'item set' }, colors('배경', GROUNDS, () => c.bg, v => c.bg = v), ...(alive(c) ? [slider('빠르기', .5, 2, .05, c.speed || 1, v => v.toFixed(2) + '배', v => c.speed = v)] : [])),
    el('div', { className: 'add' }, act('앞으로', swap(cur - 1), cur === 0), act('뒤로', swap(cur + 1), cur === last),
      act('복사', list => { list.splice(cur + 1, 0, { ...clone(c), key: key() }); cur++; }, last >= 19), act('새 카드', list => { list.splice(cur + 1, 0, { key: key(), name: '새 카드', bg: '#f3eee3', items: [{ id: key(), t: 'text', text: '새 글', x: 96, y: 560, size: 66, weight: 800, lead: 1.24, color: '#22262c' }] }); cur++; }, last >= 19),
      act('카드 지우기', list => { list.splice(cur, 1); cur = Math.min(cur, list.length - 1); }, last === 0), ...(first ? [act('처음 상태로', list => { list[cur] = clone(first); })] : [])),
    el('p', { className: 'note', textContent: '글은 끌면 옮겨지고, 사진은 끌면 칸 안에서 보이는 자리가 바뀌어요. 휴대폰에서는 먼저 한 번 눌러 고른 뒤에 끌어 주세요. 파란 점을 끌면 크기가 바뀌고, 방향키로 조금씩 옮길 수 있어요.' }));
  pick(sel); kind();
}
/** 움직이는 카드인지, 사진 임자가 따로 있는지에 따라 화면을 바꿈 */
function kind() {
  const on = alive(card()), b = borrowed(card()); $('play').hidden = !on; $('one').textContent = on ? '이 카드 영상 받기' : '이 카드 이미지 받기';
  $('owner').hidden = !b; if (b) $('owner').textContent = `사진: ${b.owner}`; labels();
}
function pick(id, focus) {
  sel = id; for (const b of $('panel').querySelectorAll('[data-id]')) { const on = b.dataset.id === id; b.classList.toggle('on', on); if (on && focus !== undefined) { b.scrollIntoView({ block: 'nearest' }); if (focus) { const a = b.querySelector('textarea'); a?.focus(); a?.select(); } } }
}

// ---------- 카드 위에서 고르고 옮기기 ----------
const cv = $('card'), at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
function hit(x, y) {
  const list = card().items, order = [...list].sort((a, b) => (a.t === 'text') - (b.t === 'text') || (b.t === 'photo') - (a.t === 'photo'));
  for (const it of order.reverse()) { const b = boxOf(main, it), [lx, ly] = unplace({ ...b, s: 1 }, x, y), m = it.t === 'text' || it.t === 'stitch' ? 10 : 0; if (lx >= -m && ly >= -m && lx <= b.w + m && ly <= b.h + m) return it; }
}
let drag = null, tapped = null, lastTap = { id: null, time: 0 };
/** 끌다가 카드 밖으로 사라지지 않게, 가운데가 늘 카드 안에 있게 함 */
function keepIn(it) { const b = boxOf(main, it), cx = b.x + b.w / 2, cy = b.y + b.h / 2; it.x += Math.round(Math.min(W, Math.max(0, cx)) - cx); it.y += Math.round(Math.min(H, Math.max(0, cy)) - cy); }
// 손가락: 화면을 넘기다가 글이 딸려 가지 않게, 한 번 눌러 고른 것만 끌어서 옮김. 고르지 않은 곳을 쓸면 화면이 넘어감
cv.addEventListener('touchstart', e => { const t = e.touches[0]; if (e.touches.length === 1 && sel && hit(...at(t))?.id === sel) e.preventDefault(); }, { passive: false });
/** 사진을 칸 안에서 끎 */
function slide(it, px, py, dx, dy) {
  const img = res(it.src)?.frames[0]; if (!img) return; const k = Math.max(it.w / img.width, it.h / img.height) * (it.z || 1), rx = img.width * k - it.w, ry = img.height * k - it.h, one = v => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
  if (rx > 1) it.px = one(px - dx / rx); if (ry > 1) it.py = one(py - dy / ry);
}
cv.onpointerdown = e => { const [x, y] = at(e), it = hit(x, y); if (e.pointerType === 'touch' && (!it || it.id !== sel)) { tapped = { id: it?.id ?? null, x, y }; return; } cv.focus({ preventScroll: true }); if (e.pointerType !== 'touch') pick(it?.id ?? null, false); if (it) { drag = { it, x, y, ox: it.t === 'photo' ? it.px ?? .5 : it.x, oy: it.t === 'photo' ? it.py ?? .5 : it.y, moved: false }; cv.setPointerCapture(e.pointerId); } };
cv.onpointermove = e => {
  const [x, y] = at(e); if (tapped && Math.hypot(x - tapped.x, y - tapped.y) > 30) tapped = null; if (!drag) { cv.style.cursor = hit(x, y) ? 'move' : 'default'; return; }
  let dx = x - drag.x, dy = y - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  if (!drag.moved) { mark(); drag.moved = true; } if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0;
  if (drag.it.t === 'photo') return slide(drag.it, drag.ox, drag.oy, dx, dy);
  drag.it.x = Math.round(drag.ox + dx); drag.it.y = Math.round(drag.oy + dy); keepIn(drag.it);
};
cv.onpointerup = cv.onpointercancel = e => {
  if (e.type === 'pointerup' && e.pointerType === 'touch' && !drag?.moved && (tapped || drag)) { const id = tapped ? tapped.id : drag.it.id, now = Date.now(), twice = id && id === lastTap.id && now - lastTap.time < 400; lastTap = { id, time: now }; pick(id, twice ? true : undefined); }
  tapped = null; if (drag?.moved) { changed(); if (drag.it.t === 'photo') panel(); } drag = null; };
cv.ondblclick = e => { const it = hit(...at(e)); if (it) pick(it.id, true); };
$('grip').onpointerdown = e => {
  const it = item(), g = $('grip'); if (!it) return; e.preventDefault(); mark(); g.setPointerCapture(e.pointerId);
  const b = boxOf(main, it), free = it.t === 'text', ph = it.t === 'photo', wide = it.t === 'stitch', y0 = at(e)[1], x0 = at(e)[0], h0 = it.h, w0 = it.w, [cx, cy] = free ? [it.align === 'right' ? b.x + b.w : b.x, b.y] : [b.x + b.w / 2, b.y + b.h / 2], len = p => Math.hypot(p[0] - cx, p[1] - cy), d0 = len(at(e)), v0 = free ? it.size : it.s || 1;
  g.onpointermove = m => { if (ph) { it.h = Math.round(Math.min(1350, Math.max(200, h0 + at(m)[1] - y0))); return; } if (wide) { it.w = Math.round(Math.min(888, Math.max(40, w0 + at(m)[0] - x0))); return; } const k = len(at(m)) / d0; if (free) it.size = Math.round(Math.min(160, Math.max(20, v0 * k))); else it.s = Math.round(Math.min(3, Math.max(.2, v0 * k)) * 100) / 100; };
  g.onpointerup = g.onpointercancel = () => { g.onpointermove = g.onpointerup = g.onpointercancel = null; changed(); panel(); };
};
addEventListener('keydown', e => {
  if (busy) return; const typing = /TEXTAREA|INPUT/.test(e.target.tagName) && e.target.type !== 'range', z = e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey);
  if (z) { e.preventDefault(); e.shiftKey ? step(redo, undo) : step(undo, redo); return; }
  if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
  const it = item(), way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.target !== cv) return;
  if (e.key === ' ') { e.preventDefault(); $('toggle').click(); }
  else if (e.key === 'Escape') pick(null);
  else if (it && way) { e.preventDefault(); mark('방향키' + sel); const n = e.shiftKey ? 10 : 2; if (it.t === 'photo') slide(it, it.px ?? .5, it.py ?? .5, way[0] * n * 3, way[1] * n * 3); else { it.x += way[0] * n; it.y += way[1] * n; keepIn(it); } changed(); }
  else if (it && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); remove(it); }
});

// ---------- 그림·GIF 넣기 ----------
let swapping = null; // 사진 바꾸기: 그 사진의 id, 'new': 새 사진, null: 그림·GIF
$('file').onchange = async () => {
  const f = $('file').files[0], target = swapping; $('file').value = ''; if (!f) return; say('사진을 넣는 중');
  try {
    const p = await decode(f), assets = await window.claude?.use?.('assets'); let id;
    if (assets) id = (await assets.upload(f)).id; else id = 'local-' + Date.now();
    pics[id] = p; const old = target && card().items.find(i => i.id === target); mark(); let it = old;
    if (old) { Object.assign(old, { src: id, label: '넣은 사진', px: .5, py: .5 }); delete old.owner; card().items = card().items.filter(i => i.credit !== old.id); }
    else if (target === 'new') { it = { id: 'p' + Date.now().toString(36), t: 'photo', src: id, label: '넣은 사진', x: 0, y: 0, w: W, h: 780, z: 1, px: .5, py: .5, move: 'still', shade: 0, dim: 0 }; card().items.unshift(it); }
    else { const { width, height } = p.frames[0], k = Math.min(1, 480 / Math.max(width, height)); it = { id: 'p' + Date.now().toString(36), t: 'pic', src: id, label: '넣은 그림', x: Math.round((W - width * k) / 2), y: Math.round((H - height * k) / 2), w: Math.round(width * k), h: Math.round(height * k), s: 1, r: 0 }; card().items.push(it); }
    changed(); panel(); pick(it.id, false);
  } catch (e) { console.error(e); say('사진을 넣지 못했어요. ' + (e.message || '')); }
};

// ---------- 받기 ----------
/** 멈춘 카드는 이미지 한 장 */
function picture(c) { const cnv = el('canvas', { width: W, height: H }); drawCard(cnv.getContext('2d'), c, 0, res); return new Promise((ok, no) => cnv.toBlob(b => b ? ok(b) : no(new Error('이미지를 만들지 못했어요')), 'image/jpeg', .95)); }
async function make(c, onProgress) {
  const cnv = el('canvas', { width: W, height: H }), g = cnv.getContext('2d'), one = Math.round(seconds(c) * FPS), frames = one * Math.ceil(3 * FPS / one); // 인스타는 3초보다 짧은 영상을 받지 않아 짧으면 되풀이함
  return Encode.mp4({ width: W, height: H, fps: FPS, frames, onProgress, draw: i => { drawCard(g, c, i % one / one, res); return cnv; } });
}
async function hand(blob, filename) {
  const d = await window.claude?.use?.('downloads'); if (d) return d.save({ filename, data: blob });
  const a = el('a', { href: URL.createObjectURL(blob), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function exportCards(list, done) {
  if (busy) return; busy = true; $('busy').hidden = false; $('busyBar').value = 0;
  try {
    await needPics(); const files = [];
    for (const [n, i] of list.entries()) {
      const c = deck.cards[i], on = alive(c), name = `${BRAND.key}-${ep.slice(2)}-${i + 1}`; $('busyText').textContent = `${i + 1}번 카드를 ${on ? '영상으로' : '이미지로'} 만드는 중`;
      files.push(on ? { name: name + '.mp4', blob: await make(c, v => { $('busyBar').value = (n + v) / list.length; }) } : { name: name + '.jpg', blob: await picture(c) }); $('busyBar').value = (n + 1) / list.length;
    }
    $('busyText').textContent = '저장 창을 확인해 주세요'; await done(files); $('busy').hidden = true;
  } catch (e) { console.error(e); $('busy').hidden = true; if (!/declin|cancel|denied/i.test(e.code + ' ' + e.message)) say(e.message || '영상을 받지 못했어요'); }
  busy = false;
}
$('one').onclick = () => exportCards([cur], ([f]) => hand(f.blob, f.name));
$('all').onclick = () => exportCards(deck.cards.map((_, i) => i), async files => hand(await Encode.zip(files), `${BRAND.key}-${ep.slice(2)}.zip`));

// ---------- 움직이기 ----------
let minis = [];
function strip() {
  const w = sheet ? 540 : 168, h = sheet ? 675 : 210;
  if (minis.length !== deck.cards.length) {
    minis = deck.cards.map((_, i) => { const m = el('canvas', { width: w, height: h }), b = el('button', { type: 'button' }, m, el('span')); b.onclick = () => { if (sheet) $('sheet').click(); if (cur !== i) { cur = i; sel = null; u = 0; panel(); } buttons(); }; return m.getContext('2d'); });
    $('strip').replaceChildren(...minis.map(g => g.canvas.parentElement)); $('all').textContent = `${minis.length}장 모두 받기`;
  }
  labels();
}
function labels() { minis.forEach((g, i) => { const c = deck.cards[i]; if (c) g.canvas.nextElementSibling.textContent = `${i + 1} ${c.name || ''}${alive(c) ? ' · 움직임' : ''}`; }); }
/** 다른 편으로 */
function go(k) { if (k === ep) return; ep = k; deck = decks[k]; cur = 0; sel = null; u = 0; minis = []; strip(); tabs(); say(stores[k].text); needPics(); panel(); buttons(); }
function tabs() { $('eps').replaceChildren(...EPS.map(k => { const b = el('button', { type: 'button', role: 'tab', textContent: START[k].name, ariaSelected: String(k === ep) }); b.onclick = () => go(k); return b; })); }
$('sheet').onclick = () => { sheet = !sheet; document.body.classList.toggle('sheet', sheet); $('sheet').setAttribute('aria-pressed', sheet); minis.forEach(g => { g.canvas.width = sheet ? 540 : 168; g.canvas.height = sheet ? 675 : 210; }); buttons(); };
$('toggle').onclick = () => { playing = !playing; $('toggle').textContent = playing ? '멈추기' : '움직이기'; };
$('seek').oninput = () => { if (playing) $('toggle').click(); u = +$('seek').value; };
let last = performance.now(), turn = 0; const start = last;
function outline() {
  const it = item(), p = $('pick'); p.hidden = !it; if (!it) return; const b = boxOf(main, it), pct = (v, of) => v / of * 100 + '%';
  Object.assign(p.style, { left: pct(b.x, W), top: pct(b.y, H), width: pct(b.w, W), height: pct(b.h, H), transform: `rotate(${b.r}deg)` });
}
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!busy) {
    const c = card(), T = seconds(c); if (playing) u = (u + dt / T) % 1;
    if (!sheet) { drawCard(main, c, u, res); outline(); $('seek').value = u; $('clock').textContent = `${(u * T).toFixed(1)} / ${T.toFixed(1)}초`; }
    for (let n = 0; n < (sheet ? 3 : 1); n++) { const i = turn++ % minis.length, m = deck.cards[i]; if (m) drawCard(minis[i], m, (now - start) / 1000 / seconds(m) % 1, res); }
  }
  requestAnimationFrame(tick);
}
(async () => {
  try {
    const faces = [['Pretendard', 'pretendard.woff2', '45 920'], ['Noto Serif KR', 'serif-kr.woff2', '600', 'U+1100-11FF, U+3000-318F, U+AC00-D7AF, U+FF00-FFEF'], ['Noto Serif KR', 'serif-latin.woff2', '600', 'U+0000-00FF, U+2000-206F']].map(([name, file, weight, unicodeRange]) => new FontFace(name, `url(${file})`, { weight, ...(unicodeRange ? { unicodeRange } : {}) }));
    await Promise.all(faces.map(f => f.load().then(() => document.fonts.add(f)))); await needPics();
  } catch (e) { console.error(e); say('화면을 열지 못했어요. 새로고침해 주세요'); return; }
  tabs(); strip(); panel(); buttons(); requestAnimationFrame(tick); connect();
  for (const k of EPS) needPics(decks[k].cards); // 다른 편 사진은 뒤에서 미리 받아 둠
})();
window.editor = {
  get deck() { return deck; }, get name() { return START[ep].name; }, get ep() { return ep; }, go, res, get cur() { return cur; }, get sel() { return sel; }, make: i => make(deck.cards[i]), picture: i => picture(deck.cards[i]),
  box: it => boxOf(main, it), photo: () => new Promise(r => $('card').toBlob(r, 'image/jpeg', .85)),
  /** 한 번에 고침 = 되돌리기도 한 번 */
  edit(fn) { mark(); fn(deck); if (!item()) sel = null; changed(); setDeck(deck); needPics(); panel(); buttons(); },
};
})();
