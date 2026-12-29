// 카드 한 장을 그리는 함수. drawCard(ctx, card, u, res): u(0~1) 때의 모습은 언제나 같음(시계를 보지 않음).
// 그래서 화면에서 보는 것과 영상으로 받는 것이 같음.
// 방식은 cardnews-mini(tiaz0128, MIT)를 따름: 글과 사진은 deck(데이터), 움직임은 여기.
(() => {
const W = 1080, H = 1350, SEC = 4.2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { t = clamp((t - a) / (b - a)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const mix = (a, b, u) => a + (b - a) * u;
const lengthOf = card => card.sec || SEC;

// ---------- 글 ----------
const SANS = "Pretendard, 'Apple SD Gothic Neo', sans-serif", SERIF = "'Noto Serif KR', 'Nanum Myeongjo', serif";
const setFont = (ctx, weight, size, serif) => { ctx.font = `${serif ? 600 : weight} ${size}px ${serif ? SERIF : SANS}`; ctx.letterSpacing = `${(-.032 * size).toFixed(2)}px`; };
/** 줄바꿈은 직접 넣은 자리에서, 넘치면 띄어쓰기에서(낱말 중간에서 끊지 않음) */
function layoutText(ctx, it) {
  const size = it.size, lead = it.lead || 1.26, max = it.w || 900;
  setFont(ctx, it.weight || 500, size, it.serif);
  const lines = [];
  for (const para of String(it.text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) { const next = line ? line + ' ' + word : word; if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next; }
    lines.push(line);
  }
  const m = ctx.measureText('가'), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent, lh = size * lead;
  const widths = lines.map(l => ctx.measureText(l).width), w = Math.max(20, ...widths), left = it.align === 'right' ? it.x - w : it.x;
  return { lines, lh, base: (lh - A - D) / 2 + A, box: { x: left, y: it.y, w, h: lh * lines.length } };
}
/** it.show가 true면 첫 줄은 처음부터 있고, 다음 줄이 하나씩 나타남. 마지막 줄은 조금 더 늦게 */
function drawText(ctx, it, t, T) {
  const l = layoutText(ctx, it); ctx.fillStyle = it.color; ctx.textAlign = it.align || 'left';
  const all = ctx.globalAlpha, last = l.lines.length - 1;
  l.lines.forEach((s, i) => { const at = .45 + (i - 1) * .6 + (i === last ? .25 : 0); ctx.globalAlpha = it.show && i ? all * ease(at, at + .35, t) * leave(T, t) : all; ctx.fillText(s, it.x, it.y + i * l.lh + l.base); });
}

// ---------- 사진 ----------
// 사진은 칸(x, y, w, h) 안에서만 움직임. z: 얼마나 가까이(1 = 칸에 딱 맞음), px·py: 어느 쪽을 보일지(0~1).
// move가 정하는 것은 처음 모습뿐이고(it.from이 있으면 그 모습에서 시작), 한 번 움직인 뒤에는 z·px·py에서 정한 모습으로 가만히 있음.
const MOVES = {
  still: v => v,
  in: v => ({ ...v, z: Math.max(1, v.z / 1.45) }), // 멀리서 → 가까이
  out: v => ({ ...v, z: v.z * 2.1 }),              // 아주 가까이서 → 뒤로
  right: v => ({ ...v, px: v.px - .55 }), left: v => ({ ...v, px: v.px + .55 }),
  down: v => ({ ...v, py: v.py - .5 }), up: v => ({ ...v, py: v.py + .5 }),
};
const HOLD = .45, GO = 1.35; // 0.45초에 움직이기 시작해 1.35초 동안 감
function view(it, t) {
  const end = { z: it.z || 1, px: it.px ?? .5, py: it.py ?? .5 }, u = ease(HOLD, HOLD + GO, t);
  if (it.from && (it.move === 'in' || it.move === 'out')) return { a: { ...end, ...it.from }, end, u };
  const a = (MOVES[it.move] || MOVES.still)(end);
  return { z: a.z * Math.pow(end.z / a.z, u), px: clamp(mix(clamp(a.px), end.px, u)), py: clamp(mix(clamp(a.py), end.py, u)) };
}
function cut(img, it, v) { const k = Math.max(it.w / img.width, it.h / img.height) * v.z, sw = it.w / k, sh = it.h / k; return [(img.width - sw) * v.px, (img.height - sh) * v.py, sw, sh]; }
function drawView(ctx, img, it, v) {
  // 시작과 끝의 네모 사이를 곧게 이어, 물러나는 동안 사진이 위아래로 흔들리지 않게 함
  const c = v.u === undefined ? cut(img, it, v) : cut(img, it, v.a).map((n, i) => mix(n, cut(img, it, v.end)[i], v.u));
  ctx.drawImage(img, ...c, it.x, it.y, it.w, it.h);
}
function drawPhoto(ctx, it, img, t, T) {
  if (!img) { ctx.fillStyle = '#8b9099'; ctx.fillRect(it.x, it.y, it.w, it.h); return; }
  ctx.save(); ctx.beginPath(); ctx.rect(it.x, it.y, it.w, it.h); ctx.clip();
  drawView(ctx, img, it, view(it, t));
  const back = it.move && it.move !== 'still' ? ease(T - .4, T, t) : 0; // 끝에서 처음 모습으로 스며들어 끊기지 않게 되풀이됨
  if (back) { ctx.save(); ctx.globalAlpha *= back; drawView(ctx, img, it, view(it, 0)); ctx.restore(); }
  if (it.shade) { // 글이 놓이는 아래쪽을 어둡게
    const g = ctx.createLinearGradient(0, it.y + it.h * .28, 0, it.y + it.h); g.addColorStop(0, 'rgba(15,20,30,0)'); g.addColorStop(.66, `rgba(15,20,30,${it.shade * .82})`); g.addColorStop(1, `rgba(15,20,30,${it.shade})`);
    ctx.fillStyle = g; ctx.fillRect(it.x, it.y, it.w, it.h);
  }
  if (it.dim) { ctx.fillStyle = `rgba(15,20,30,${it.dim})`; ctx.fillRect(it.x, it.y, it.w, it.h); } // 전체를 어둡게
  ctx.restore();
}

// ---------- 움직이는 그림 ----------
// 한 번에 하나만 움직임. 튕김, 기울임, 들썩임은 쓰지 않음. 내용은 it.data(줄마다 하나)에 있어 화면에서 고칠 수 있음.
const rows = it => String(it.data || '').split('\n').map(s => s.trim()).filter(Boolean);
const leave = (T, t) => 1 - ease(T - .45, T - .1, t);
/** 두 숫자를 나란히 놓아 견주게 함. 앞 숫자는 제자리에 있고, 뒤 숫자가 앞 숫자에서부터 올라감 */
function pair(ctx, it, t, T) {
  const list = rows(it).map(s => s.split('|')).slice(0, 2), w = it.w / list.length, r = leave(T, t); let size = it.h * .62;
  for (const [, n = ''] of list) { setFont(ctx, 800, 100); size = Math.min(size, 100 * (w - 36) / ctx.measureText(n + '+').width); }
  list.forEach(([name, n = ''], i) => {
    const x = i * w, hot = i > 0, from = parseFloat(list[0][1]) || 0, to = parseFloat(n) || 0, u = ease(.6, 1.7, t), now = hot && u < 1 ? Math.round(mix(from, to, u)) : n;
    ctx.globalAlpha = hot ? ease(.3, .6, t) * r : 1; ctx.textAlign = 'left'; ctx.fillStyle = hot ? it.accent : it.color;
    setFont(ctx, 700, 44); ctx.textBaseline = 'top'; ctx.fillText(name, x + 4, 0); setFont(ctx, 800, size); ctx.textBaseline = 'alphabetic'; ctx.fillText(now + '+', x - size * .03, 92 + size * .82); ctx.globalAlpha = 1;
  });
}
const SCENES = {
  /** 이름에서 뒤쪽 글자가 하나씩 사라짐. data: 처음 이름 / 남는 이름 */
  letters(ctx, it, t, T) {
    const [full = '', keep = '', left = 0] = rows(it), r = leave(T, t), tail = [...full.slice(keep.length)], size = it.h * .98; let fit = size;
    setFont(ctx, 800, 100); fit = Math.min(size, 100 * it.w / ctx.measureText(full).width); setFont(ctx, 800, fit); ctx.textBaseline = 'middle';
    const y = it.h / 2; ctx.fillStyle = it.color; ctx.fillText(keep, 0, y);
    tail.forEach((ch, i) => { const at = .75 + (tail.length - 1 - i) * .32, gone = ease(at, at + .3, t) * r, x = ctx.measureText(keep + tail.slice(0, i).join('')).width;
      ctx.save(); ctx.globalAlpha *= 1 - gone; ctx.fillStyle = it.accent; ctx.fillText(ch, x, y); if (+left) { ctx.globalAlpha = +left * gone; ctx.fillStyle = it.color; ctx.fillText(ch, x, y); } ctx.restore(); });
  },
  /** 두 숫자 견주기. data: 앞말|숫자 / 뒷말|숫자 */
  count: pair,
  /** 막대가 왼쪽부터 하나씩 올라가 그대로 있다가, 끝에서 흐려지며 처음으로 돌아감. data: 이름|값|적을 글 */
  bars(ctx, it, t, T) {
    const list = rows(it).map(s => s.split('|')), max = Math.max(1, ...list.map(r => parseFloat(r[1]) || 0)), n = list.length || 1, gap = 26, w = (it.w - gap * (n - 1)) / n, hot = list.findIndex(r => r[3] === '!'), top = 64, foot = 60, full = it.h - top - foot, r = leave(T, t);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    list.forEach(([name, value, label], i) => {
      const at = .3 + i * .38, u = ease(at, at + .42, t), h = Math.max(4, full * (parseFloat(value) || 0) / max) * u, x = i * (w + gap), y = it.h - foot, last = i === (hot < 0 ? n - 1 : hot);
      ctx.fillStyle = last ? it.accent : it.color; ctx.globalAlpha = (last ? 1 : .32) * r; ctx.fillRect(x, y - h, w, h); ctx.globalAlpha = 1;
      ctx.fillStyle = it.color; setFont(ctx, 500, 32); ctx.fillText(name, x + w / 2, it.h - 8);
      ctx.globalAlpha = u * r; setFont(ctx, 750, last ? 48 : 38); ctx.fillStyle = last ? it.accent : it.color; ctx.fillText(label || value, x + w / 2, y - h - 18); ctx.globalAlpha = 1;
    });
    ctx.fillStyle = it.color; ctx.globalAlpha = .5; ctx.fillRect(0, it.h - foot, it.w, 2); ctx.globalAlpha = 1;
  },
  /** 열 칸 가운데 몇 칸이 채워짐. data: 몇(7.5) / 전체(10) */
  dots(ctx, it, t, T) {
    const [some = 0, all = 10] = rows(it).map(Number), r = leave(T, t), gap = 18, d = Math.min(it.h, (it.w - gap * (all - 1)) / all);
    for (let i = 0; i < Math.min(all, 40); i++) {
      const x = i * (d + gap), part = clamp(some - i), u = ease(.5 + i * .12, .75 + i * .12, t) * r;
      ctx.save(); ctx.beginPath(); ctx.arc(x + d / 2, it.h / 2, d / 2, 0, 7); ctx.fillStyle = it.color; ctx.globalAlpha = .16; ctx.fill(); ctx.globalAlpha = 1;
      if (part) { ctx.clip(); ctx.globalAlpha = u; ctx.fillStyle = it.accent; ctx.fillRect(x, 0, d * part, it.h); } ctx.restore();
    }
  },
  /** 달력에서 하루가 칠해짐. data: 2025-08-29 */
  calendar(ctx, it, t, T) {
    const [Y, M, D] = (rows(it)[0] || '2025-01-01').split('-').map(Number), first = new Date(Date.UTC(Y, M - 1, 1)).getUTCDay(), days = new Date(Date.UTC(Y, M, 0)).getUTCDate() || 31;
    const cw = it.w / 7, lines = Math.ceil((first + days) / 7), head = 64, ch = (it.h - head) / lines, u = ease(.7, 1.1, t) * leave(T, t);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    [...'일월화수목금토'].forEach((s, i) => { setFont(ctx, 600, 28); ctx.fillStyle = it.color; ctx.globalAlpha = .5; ctx.fillText(s, cw * (i + .5), 20); }); ctx.globalAlpha = 1;
    for (let d = 1; d <= days; d++) {
      const i = first + d - 1, x = cw * (i % 7 + .5), y = head + ch * (Math.floor(i / 7) + .5), me = d === D;
      if (me && u) { ctx.fillStyle = it.accent; ctx.globalAlpha = u; ctx.beginPath(); ctx.arc(x, y, Math.min(cw, ch) * .46, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      setFont(ctx, me ? 800 : 500, 42); ctx.fillStyle = me && u > .5 ? '#ffffff' : it.color; ctx.globalAlpha = me ? 1 : mix(.9, .35, u); ctx.fillText(d, x, y + 2); ctx.globalAlpha = 1;
    }
  },
};
const WHAT = { letters: '처음 이름\n남는 이름\n사라진 글자를 남길 진하기(0~1, 없어도 됨)', count: '앞말|숫자\n뒷말|숫자', bars: '이름|값|적을 글 (줄마다 막대 하나, 빨갛게 할 줄 끝에 |!)', dots: '채울 칸 수\n전체 칸 수', calendar: '연-월-일' };

// ---------- 자리 ----------
function unplace(it, x, y) {
  const a = -(it.r || 0) * Math.PI / 180, s = it.s || 1, dx = x - it.x - it.w / 2, dy = y - it.y - it.h / 2;
  return [(dx * Math.cos(a) - dy * Math.sin(a)) / s + it.w / 2, (dx * Math.sin(a) + dy * Math.cos(a)) / s + it.h / 2];
}
function enter(ctx, it) {
  const s = it.s || 1;
  ctx.translate(it.x + it.w / 2, it.y + it.h / 2); ctx.rotate((it.r || 0) * Math.PI / 180); ctx.scale(s, s); ctx.translate(-it.w / 2, -it.h / 2);
}
/** GIF는 카드 길이 안에서 딱 몇 바퀴 돌도록 빠르기를 맞춤 → 끝과 처음이 이어짐 */
function frameAt(pic, u, sec) {
  if (pic.frames.length < 2) return pic.frames[0];
  const turns = Math.max(1, Math.round(sec * 1000 / pic.total)), ms = (u * turns % 1) * pic.total, i = pic.ends.findIndex(e => ms < e);
  return pic.frames[i < 0 ? pic.frames.length - 1 : i];
}

// ---------- 한 장 ----------
function drawCard(ctx, card, u, res) {
  const T = lengthOf(card), t = u * T, k = ctx.canvas.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'high'; ctx.fillStyle = card.bg; ctx.fillRect(0, 0, W, H);
  for (const it of card.items) {
    ctx.save();
    if (it.t === 'text') drawText(ctx, it, t, T);
    else if (it.t === 'photo') drawPhoto(ctx, it, res(it.src)?.frames[0], t, T);
    else if (it.t === 'stitch') { ctx.fillStyle = it.color; if (it.solid) ctx.fillRect(it.x, it.y, it.w, it.h); else for (let x = 0; x < it.w; x += 34) ctx.fillRect(it.x + x, it.y, Math.min(23, it.w - x), it.h); } // 박음질 줄
    else if (it.t === 'scene') { enter(ctx, it); SCENES[it.kind]?.(ctx, it, it.still ? T - .5 : t, T); } // 가만히 두면 다 움직인 뒤의 모습
    else if (it.t === 'pic') { const p = res(it.src); enter(ctx, it); if (p) ctx.drawImage(frameAt(p, u, T / (card.speed || 1)), 0, 0, it.w, it.h); }
    ctx.restore();
  }
}
/** 이 카드에 움직이는 것이 있는지. 없으면 이미지로 받음 */
const moves = (card, res) => card.items.some(it => it.t === 'text' ? !!it.show : it.t === 'photo' ? it.move && it.move !== 'still' : it.t === 'scene' ? !it.still : it.t === 'pic' ? (res(it.src)?.frames.length || 1) > 1 : false);
/** 고를 수 있는 네모: {x,y,w,h,r} */
function boxOf(ctx, it) {
  if (it.t === 'text') { ctx.save(); const b = layoutText(ctx, it).box; ctx.restore(); return { ...b, r: 0 }; }
  const s = it.s || 1; return { x: it.x + it.w * (1 - s) / 2, y: it.y + it.h * (1 - s) / 2, w: it.w * s, h: it.h * s, r: it.r || 0 };
}
window.Draw = { W, H, drawCard, boxOf, unplace, lengthOf, moves, MOVES, SCENES, WHAT };
})();
