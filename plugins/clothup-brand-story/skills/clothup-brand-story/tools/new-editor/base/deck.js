// 처음 상태. 고친 내용은 페이지의 저장소에 편마다 따로 남음.
// 브랜드가 바뀌면 여기만 고침. parts는 전체 편 수.
// asked: 정말로 신청받은 브랜드일 때만 신청한 사람의 아이디('@아이디'). 표지 제목 아래에 작게 '(@아이디 신청)'이 붙음(hy 12-26)
window.BRAND = { key: '__키__', name: '__이름__', en: '__영문__', mark: '©__영문__', owner: '__사진 주인__', parts: 2, asked: '' };
(() => {
const RED = '#e5533d', PAPER = '#f3eee3', INK = '#22262c', SOFT = '#565c66', WHITE = '#ffffff', NIGHT = '#14181f';
let n = 0; const id = k => k + ++n;
const text = (text, x, y, size, o = {}) => ({ id: id('t'), t: 'text', text, x, y, size, weight: 500, lead: 1.5, color: INK, ...o });
// 이름이 b_로 시작하는 사진은 브랜드 것이라 ©브랜드가 붙음. 기사나 스튜디오처럼 남의 사진은 { owner: '주인', mark: '©주인' }을 함께 넘김
const photo = (src, label, o = {}) => ({ id: id('p'), t: 'photo', src: 'img:' + src, label, x: 0, y: 0, w: 1080, h: 1350, z: 1, px: .5, py: .5, move: 'still', shade: 0, dim: 0, ...(src.startsWith('b_') ? { owner: BRAND.owner } : {}), ...o });
const scene = (kind, label, data, x, y, w, h, o = {}) => ({ id: id('s'), t: 'scene', kind, label, data, x, y, w, h, s: 1, r: 0, color: INK, accent: RED, still: false, ...o }); // 그래프와 통계 그림은 늘 움직임(hy 12-24)
const logo = color => text('clothup', 1000, 1262, 30, { weight: 800, lead: 1.26, color, align: 'right' });
const note = (s, x, y, color, o = {}) => text(s, x, y, 27, { color, lead: 1.4, ...o });
// 브랜드 사진에는 모두 ©를 적음. 사진 바로 밑 오른쪽이 기본이고, 사진이 가득 찬 카드는 어두운 아래쪽 clothup 위.
// credit: 어느 사진의 표기인지. 사진을 다른 것으로 바꾸거나 지우면 app.js가 같이 지움
const credit = (p, y, color) => ({ ...text(p.mark || BRAND.mark, Math.min(1000, p.x + p.w), y ?? (p.h > 1000 ? 1206 : p.y + p.h + 14), 26, { weight: 600, lead: 1.4, color: color || (p.h > 1000 ? WHITE : SOFT), align: 'right' }), credit: p.id });
const card = (key, name, bg, items, sec) => ({ key, name, bg, ...(sec ? { sec } : {}), items });
const title = (s, x, y, size, o = {}) => text(s, x, y, size, { weight: 800, lead: 1.22, ...o });
const body = (s, x, y, o = {}) => text(s, x, y, 38, { lead: 1.6, color: SOFT, w: 888, ...o });
const line = (x, y, w = 124) => ({ id: id('l'), t: 'stitch', label: '박음질 줄', x, y, w, h: 7, color: RED });
/** 표의 구분선: 끊기지 않는 가는 줄. 표를 넣으면 줄 사이에 둠(hy 12-25) */
const rule = (y, o = {}) => ({ id: id('g'), t: 'stitch', solid: true, label: '구분선', x: 96, y, w: 888, h: 2, color: '#c9c3b5', ...o });
/** 표지: 사진 위에 큰 제목. 큰 사진에 큰 제목은 표지에만 씀 */
const cover = (key, part, src, words, view) => { const y = 1350 - 104 - words.split('\n').length * 104, p = photo(src, '표지 사진', { shade: .96, ...view });
  return card(key, '표지', NIGHT, [p, text(`브랜드 이야기 · ${BRAND.name}(${BRAND.en})${BRAND.parts > 1 ? ` ${part}/${BRAND.parts}` : ''}`, 96, y - 110, 34, { weight: 600, lead: 1.3, color: WHITE }), line(96, y - 38, 158), title(words, 96, y, 88, { lead: 1.18, color: WHITE }), ...(BRAND.asked ? [text(`(${BRAND.asked} 신청)`, 96, 1262, 30, { lead: 1.26, color: '#dfe5ee' })] : []), logo(WHITE), credit(p)]); };
/** 작은 사진과 설명: 여백 안에 사진, 바로 밑에 무엇을 찍은 사진인지, 그 아래에 글 */
const inset = (key, name, src, view, what, words, text2) => { const p = photo(src, '사진', { x: 96, y: 96, w: 888, h: 620, ...view });
  return card(key, name, PAPER, [p, note(what, 96, 730, SOFT), title(words, 96, 822, 60), body(text2, 96, 822 + words.split('\n').length * 73 + 24), logo(INK), ...(p.owner ? [credit(p)] : [])]); };

// 장 종류마다 한 장씩 넣은 견본. 글과 사진을 바꾸고 순서를 정한 뒤 안 쓰는 장은 지움.
// [ ] 안의 글은 자리 표시라서 하나라도 남아 있으면 test/sheet.js가 알려 줌
/** 둘 나란히: 서로 다른 상품이나 앞뒤 비교. a, b는 [사진 이름, 밑에 적을 이름, { px, py, owner, mark }] */
const pair = (key, name, a, b, words, text2) => { const ps = [a, b].map(([src, , o], i) => photo(src, '사진', { x: i ? 548 : 96, y: 96, w: 436, h: 620, ...o })), one = (ps[0].mark || BRAND.mark) === (ps[1].mark || BRAND.mark);
  return card(key, name, PAPER, [...ps, ...[a, b].map(([, what], i) => note(what, ps[i].x, 728, SOFT, { size: 20, w: 436 })), title(words, 96, 822, 60), body(text2, 96, 822 + words.split('\n').length * 73 + 24), logo(INK), ...(one ? ps.slice(1) : ps).filter(p => p.owner).map(p => ({ ...credit(p, 762), size: one ? 26 : 20 }))]); };
/** 본인의 말: 큰따옴표와 명조는 실제로 한 말에만. more는 그 말의 앞뒤 사정(한두 덩이) */
const quote = (key, name, words, who, more = []) => { let y = 104 + words.split('\n').length * 107 + 28; const head = [text(words, 96, 104, 76, { serif: true, lead: 1.4, color: WHITE, w: 940 }), text(who, 96, y, 32, { color: '#c3c9d3' }), line(96, y + 80, 158)]; y += 136;
  return card(key, name, NIGHT, [...head, ...more.map(s => { const t = text(s, 96, y, 40, { lead: 1.6, color: '#dfe5ee', w: 888 }); y += Math.ceil(s.length / 23) * 64 + 44; return t; }), logo(WHITE)]); };
/** 반반: 왼쪽 글, 오른쪽 사진 */
const half = (key, name, src, view, what, words, text2, size = 60) => { const p = photo(src, '사진', { x: 540, w: 540, ...view });
  return card(key, name, PAPER, [p, title(words, 72, 110, size, { w: 440 }), body(text2, 72, 110 + words.split('\n').length * size * 1.22 + 36, { w: 420, size: 36 }), note(what, 72, 1220, SOFT, { w: 420 }), ...(p.owner ? [{ ...credit(p, 1262, SOFT), x: 72, align: 'left' }] : [])]); };
/** 정리: 번호, 작은 말, 큰 말 */
const three = (key, name, words, rows, end) => card(key, name, PAPER, [title(words, 96, 130, 70),
  ...rows.flatMap(([small, big], i) => [title(String(i + 1), 96, 402 + i * 206, 84, { color: RED, lead: 1.2 }), ...(small ? [text(small, 196, 398 + i * 206, 30, { color: SOFT, lead: 1.4 })] : []), text(big, 196, (small ? 442 : 418) + i * 206, 46, { weight: 700, lead: 1.35, w: 790 })]), ...(end ? [end] : []), logo(INK)]);
/** 모든 글의 끝에 쓰는 공통 마지막 장(hy 12-26). 주제마다 색이 달라도 이 장은 늘 같음. 문구를 바꾸면 틀(new-editor/base)도 같이 바꿈 */
const MUSTARD = '#e0a21b';
const ending = key => card(key, '공통 마지막 장', NIGHT, [title('다음엔 어디를\n파헤쳐 볼까요?', 96, 130, 112, { lead: 1.22, color: WHITE }), { ...line(96, 442, 158), color: MUSTARD },
  text('알고 싶은 브랜드나 매장이 있다면', 96, 540, 36, { weight: 600, color: MUSTARD }), text('댓글로 남겨 주세요.\n저희가 직접 파헤쳐 보고 알려 드릴게요.', 96, 604, 46, { weight: 600, color: WHITE, w: 888 }),
  rule(800, { color: '#3a414d' }),
  text('직접 들려주고 싶은 이야기가 있다면', 96, 856, 36, { weight: 600, color: MUSTARD }), text('인터뷰를 신청해 주세요.\n브랜드든 매장이든, 크기와 종류는 가리지 않아요.', 96, 920, 46, { weight: 600, color: WHITE, w: 888 }),
  text('@clothup.magazine DM으로 편하게 보내 주세요.', 96, 1076, 34, { color: '#c3c9d3' }), logo(WHITE)]);

window.START = {
  ep1: { name: '1편 [제목]', cards: [
    // 표지. 움직임: 가까이에서 시작해 물러남
    cover('p1', 1, 'b_cover', '[표지 첫 줄]\n[표지 둘째 줄]\n[브랜드 이름 빼고]', { move: 'out', from: { z: 1.6, px: .5, py: .4 } }),
    // 글만. 움직임: 제목이 한 줄씩 나타남
    card('p2', '글만', PAPER, [title('[짧은 사실]\n[짧은 사실]\n[뒤집는 말]', 96, 150, 128, { lead: 1.24, show: true }), line(96, 742), body('[누가 언제 무엇을 했는지 두세 줄]\n[둘째 줄]\n[셋째 줄]', 96, 800), logo(INK)]),
    inset('p3', '작은 사진', 'b_detail', {}, '[무엇을 찍은 사진인지]', '[물건이나 장소 이름]', '[그 일이 왜 일어났는지 두세 문장. 폭에 맞춰 저절로 줄이 바뀜]'),
    // 둘 나란히. 상품 이야기를 하는 장은 이걸 씀(hy)
    pair('p7', '상품 둘', ['b_cover', '[상품 이름]', {}], ['b_detail', '[다른 상품 이름]', {}], '[두 상품이 말해 주는 것]\n[둘째 줄]', '[왜 이 상품이 나왔는지 두세 문장]'),
    // 사진만
    card('p4', '사진만', '#dcdde2', [photo('mood', '사진', { shade: .46 }), text('[사진과 이어지는 짧은 글]\n[둘째 줄]', 96, 110, 42, { weight: 600, color: INK }), note('[찍은 사람], Unsplash', 96, 1266, WHITE), logo(WHITE)]),
    // 반반
    card('p5', '반반', PAPER, [photo('mood', '사진', { x: 540, w: 540 }), title('[물건]\n[이름]', 72, 110, 62), body('[짧은 글]\n[둘째 줄]\n[셋째 줄]', 72, 372, { w: 420 }), note('[찍은 사람], Unsplash', 72, 1262, SOFT)]),
    ending('p6'),
  ] },
  ep2: { name: '2편 [제목]', cards: [
    cover('q1', 2, 'b_cover', '[표지 첫 줄]\n[표지 둘째 줄]', { move: 'out', from: { z: 1.6, px: .5, py: .4 } }),
    // 숫자 막대. 한 줄에 '이름|값|보이는 글'. 마지막 막대가 빨강이고, 다른 막대가 결론이면 그 줄 끝에 '|!'
    card('q2', '숫자 · 막대', PAPER, [title('[처음 값]에서\n[끝 값]까지', 96, 110, 80, { lead: 1.2 }), body('[숫자가 바뀐 까닭 두 줄]\n[둘째 줄]', 96, 330), scene('bars', '막대', '2023|10|10억\n2024|40|40억\n2025|100|100억', 96, 560, 888, 560, { still: false }), logo(INK)]),
    quote('q6', '그의 말 · 글', '“[실제로 한 말]\n[둘째 줄]”', '[이름, 매체 (언제)]', ['[그 말이 나온 사정 두 문장]', '[그래서 무엇을 했는지 두 문장]']),
    // 본인의 말과 달력
    card('q3', '그의 말', NIGHT, [text('“[실제로 한 말]\n[둘째 줄]”', 96, 100, 92, { serif: true, lead: 1.4, color: WHITE }), text('[이름, 매체 (언제)]', 96, 420, 32, { color: '#c3c9d3' }), scene('calendar', '달력', '2025-08-29', 96, 790, 480, 400, { color: WHITE, still: false }), text('[그날 있었던 일]\n[둘째 줄]', 636, 834, 36, { lead: 1.6, color: '#dfe5ee', w: 370 }), logo(WHITE)]),
    // 정리
    card('q4', '정리 · 3가지', PAPER, [title('[묻는 말로 시작하는\n정리 제목]', 96, 150, 70),
      ...['[방법 하나]', '[방법 둘]', '[방법 셋]'].flatMap((s, i) => [title(String(i + 1), 96, 420 + i * 190, 84, { color: RED, lead: 1.2 }), text(s, 196, 428 + i * 190, 46, { weight: 600, lead: 1.4 })]), logo(INK)]),
    // 모든 글의 끝
    ending('q5'),
  ] },
};
})();
