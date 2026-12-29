// 말로 부탁하면 Claude가 카드(deck)를 고침. 고칠 수 있는 것은 아래 rule에 적힌 것뿐이고, 나머지는 버림.
(async () => {
const $ = id => document.getElementById(id), hex = /^#[0-9a-f]{6}$/i;
const num = (a, b) => v => Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, +v)) : undefined, color = v => hex.test(v) ? String(v) : undefined, words = v => typeof v === 'string' && v.trim() ? v.slice(0, 600) : undefined;
const place = { x: num(-1500, 1500), y: num(-1500, 1500) };
const yes = v => typeof v === 'boolean' ? v : undefined, way = v => v in Draw.MOVES ? v : undefined, data = v => typeof v === 'string' ? v.slice(0, 600) : undefined;
const rule = {
  text: { ...place, text: words, size: num(20, 160), weight: num(300, 900), lead: num(1, 2), w: num(200, 984), color, serif: yes, show: yes },
  photo: { z: num(1, 4), px: num(0, 1), py: num(0, 1), h: num(200, 1350), x: num(0, 880), y: num(0, 1150), w: num(200, 1080), move: way, shade: num(0, 1), dim: num(0, .9) },
  scene: { ...place, s: num(.2, 3), data, still: yes, color, accent: color }, pic: { ...place, s: num(.2, 3), r: num(-20, 20) }, stitch: { ...place, w: num(40, 888), color },
  card: { bg: color, speed: num(.5, 2), name: words },
};
const pickFields = (rules, from) => Object.fromEntries(Object.entries(rules).map(([k, ok]) => [k, from && k in from ? ok(from[k]) : undefined]).filter(([, v]) => v !== undefined));

/** Claude에게 보여 줄 지금 상태 */
function describe() {
  const { deck, cur, sel, name } = editor;
  return { 편: name, 보고_있는_카드: cur + 1, 고른_것: sel, cards: deck.cards.map((c, i) => ({ card: i + 1, name: c.name, bg: c.bg, speed: c.speed || 1, seconds: +(Draw.lengthOf(c) / (c.speed || 1)).toFixed(1),
    items: c.items.map(it => { const b = editor.box(it), o = { id: it.id, type: it.t, box: [b.x, b.y, b.w, b.h].map(Math.round), label: it.label }; for (const f of Object.keys(rule[it.t] || {})) if (it[f] !== undefined) o[f] = it[f]; if (it.t === 'text') o.align = it.align || 'left'; if (it.kind) o.kind = it.kind; return o; }) })) };
}
const GUIDE = `당신은 패션 매거진 clothup의 인스타그램 카드뉴스를 사용자와 같이 다듬는 편집자입니다. 아래 데이터는 브랜드 ${BRAND.name}(${BRAND.en}) 이야기 가운데 한 편의 카드이고, 카드 한 장은 가로 1080, 세로 1350입니다. 카드는 기본으로 멈춰 있고, 움직여야 뜻이 더 잘 전해지는 그림만 움직입니다. 글은 늘 가만히 있습니다. 사용자의 부탁대로 카드를 고치세요.

답은 JSON 하나만 씁니다.
{"say":"무엇을 했는지 한두 문장","edits":[...]}
edits는 앞에서부터 차례로 적용되고, card는 그때의 순서로 셉니다. 쓸 수 있는 것:
- {"card":1,"id":"t1","set":{...}}
  글(text): text x y size weight lead w(줄이 바뀌는 폭) color serif(명조면 true) show(true면 둘째 줄부터 한 줄씩 나타남)
  사진(photo): z(가까이, 1~4) px py(어느 쪽을 보일지, 0~1) x y w h(칸의 위치와 크기) move shade(아래 글 쪽 어둡게, 0~1) dim(전체 어둡게, 0~0.9). move는 still(가만히) in(다가가기) out(물러나기) right left down up 가운데 하나
  그림(scene): x y s data color accent still(true면 가만히, false면 움직임). data는 지금 적힌 꼴을 그대로 지켜 줄마다 씁니다
  박음질 줄(stitch): x y w color / 넣은 그림(pic): x y s r
- {"card":1,"add":{"text":"...","x":96,"y":640,"size":36,"weight":500,"lead":1.5,"color":"#22262c"}} 글 추가
- {"card":1,"remove":"t2"} 지우기
- {"card":1,"set":{"bg":"#f3eee3","speed":1,"name":"표지"}} 카드 배경, 빠르기(0.5~2), 이름
- {"card":1,"copy":true} 바로 뒤에 똑같은 카드를 하나 더 / {"card":1,"delete":true} 카드 지우기 / {"card":1,"moveTo":3} 순서 옮기기

지킬 것:
- 꾸미려고 움직임을 넣지 않습니다. 사용자가 움직임을 부탁했을 때만 move, still, show를 바꿉니다.
- 부탁한 것만 고칩니다. 카드를 말하지 않았으면 보고 있는 카드, 고른 것이 있으면 그것입니다.
- x, y는 왼쪽 위입니다(align이 right이면 x는 오른쪽 끝). box는 지금 차지하는 [x, y, 폭, 높이]입니다. 원하는 자리에서 줄을 바꾸려면 \\n을 씁니다. 글이 서로 겹치거나 카드 밖으로 나가지 않게, 오른쪽 아래 clothup 자리를 비워 두세요.
- 제목 글자는 60 이상, 본문은 34 이상으로 크게 둡니다.
- 제목은 '~다'로 맺지 않고 명사, 숫자, 질문, 본인이 실제로 한 말로 끊습니다. 본문은 해요체로 쓰고, 같은 어미를 세 번 이어 쓰지 않습니다.
- 가득 찬 사진에 큰 제목을 얹는 것은 표지에만 씁니다. 안쪽 카드는 글만, 사진만, 작은 사진과 설명, 숫자나 그림, 본인의 말, 정리를 섞고 같은 모양을 이어 놓지 않습니다.
- 글은 사람이 말하듯 자연스러운 한국어로, 짧고 쉽게 씁니다. 긴 줄표(—)와 번역한 듯한 말투, 과장된 광고 문구를 쓰지 않습니다.
- 실제 있는 사람과 회사 이야기입니다. 데이터에 없는 사실, 숫자, 말, 후기를 지어내지 않고, 사람을 평가하는 말을 넣지 않습니다. 새 사실이 필요하면 say에 확인이 필요하다고 씁니다. 큰따옴표와 명조는 본인이 실제로 한 말에만 씁니다.
- ${BRAND.mark} 표기와 사진 밑의 작은 설명, 찍은 사람 이름은 사진 출처입니다. 지우거나 내용을 바꾸지 말고, 사진 칸의 높이가 달라지면 사진 바로 밑 오른쪽으로 같이 옮기세요.
- 한 카드에서는 하나만 움직이게 둡니다.
- 새 사진을 찾거나 새로운 움직임을 만드는 일은 여기서 못 합니다. 사진은 사용자가 오른쪽의 '사진 바꾸기'로 넣을 수 있습니다. 못 하는 부탁이면 edits를 비우고 say에 까닭과 '스레드에 남기기'를 눌러 달라는 말을 씁니다.
- say는 해요체로, 쉬운 말로 씁니다. id나 x, y 같은 말은 쓰지 않습니다.`;

/** 답을 하나하나 확인해서 차례로 적용. 고친 개수를 돌려줌 */
function run(d, edits) {
  let n = 0; const key = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), list = d.cards;
  for (const e of Array.isArray(edits) ? edits.slice(0, 80) : []) {
    const i = e?.card - 1, c = list[i]; if (!c) continue;
    if (e.copy === true) { if (list.length < 20) { list.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(c)), key: key() }); n++; } }
    else if (e.delete === true) { if (list.length > 1) { list.splice(i, 1); n++; } }
    else if (e.moveTo) { const to = Math.round(num(1, list.length)(e.moveTo)) - 1; if (to >= 0) { list.splice(to, 0, list.splice(i, 1)[0]); n++; } }
    else if (e.add) { const f = pickFields(rule.text, e.add); if (f.text) { c.items.push({ id: key(), t: 'text', x: 96, y: 640, size: 36, weight: 500, lead: 1.5, color: parseInt(c.bg.slice(1, 3), 16) < 128 ? '#ffffff' : '#22262c', ...f }); n++; } }
    else if (e.remove) { const left = c.items.filter(it => it.id !== e.remove && it.credit !== e.remove); if (left.length < c.items.length) { c.items = left; n++; } }
    else if (e.id) { const it = c.items.find(it => it.id === e.id), f = it && rule[it.t] && pickFields(rule[it.t], e.set); if (f && Object.keys(f).length) { Object.assign(it, f); n++; } }
    else if (e.set) { const f = pickFields(rule.card, e.set); if (Object.keys(f).length) { Object.assign(c, f); n++; } }
  }
  return n;
}
function apply(edits) {
  const n = run(JSON.parse(JSON.stringify(editor.deck)), edits); if (n) editor.edit(d => run(d, edits)); return n;
}

const WHY = { rate_limited: '지금은 부탁이 많아 잠깐 쉬어야 해요. 조금 뒤에 다시 눌러 주세요.', session_expired: '로그인이 풀렸어요. 새로고침한 뒤 다시 해 주세요.', refused: '이 부탁은 들어드리지 못했어요. 다르게 말해 주세요.', invalid_json: '답을 제대로 받지 못했어요. 한 번 더 눌러 주세요.' };
const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
const answer = t => { $('answer').hidden = !t; $('answer').textContent = t; };
let ctl = null; const past = [];
const [sample, comments] = await Promise.all([window.claude?.use?.('sample') ?? null, window.claude?.use?.('comments') ?? null]);
if (sample) $('ask').hidden = false;
if (comments) { $('thread').hidden = false; $('thread').onclick = async () => { try { await comments.openComposer({ element: $('stage') }); } catch (e) { console.error(e); answer('화면 위쪽의 댓글 단추를 눌러 남겨 주세요.'); } }; if (!sample) { $('ask').hidden = false; for (const id of ['wish', 'send']) $(id).hidden = true; } }
$('wish').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('ask').requestSubmit(); } };
$('stop').onclick = () => ctl?.abort();
$('ask').onsubmit = async e => {
  e.preventDefault(); const wish = $('wish').value.trim(); if (!wish || ctl || !sample) return;
  const from = editor.ep; ctl = new AbortController(); $('send').disabled = true; $('stop').hidden = false; answer('고치는 중이에요. 10초에서 1분쯤 걸려요.');
  try {
    const caps = await sample.limits().catch(() => null), opts = { cache: false, signal: ctl.signal };
    if (caps?.images) opts.images = [await editor.photo()];
    const before = past.slice(-4).map(p => `- 부탁: ${p.wish} / 한 일: ${p.say}`).join('\n');
    const r = await sample.json(`${GUIDE}\n\n지금 카드:\n${JSON.stringify(describe())}\n${opts.images ? '\n붙인 그림은 보고 있는 카드의 지금 모습입니다.\n' : ''}${before ? `\n앞서 한 일:\n${before}\n` : ''}\n사용자의 부탁:\n${wish}`, opts);
    if (editor.ep !== from) editor.go(from); // 기다리는 동안 다른 편을 보고 있었으면 부탁한 편으로 돌아가서 고침
    const n = apply(r?.edits), say = typeof r?.say === 'string' && r.say.trim() ? r.say.trim() : n ? '고쳤어요.' : '고칠 곳을 찾지 못했어요. 조금 더 자세히 말해 주세요.';
    past.push({ wish, say }); if (n) $('wish').value = ''; answer(n ? say + '\n마음에 안 들면 위쪽의 되돌리기를 눌러 주세요.' : say);
  } catch (err) {
    if (err?.code !== 'cancelled') console.error(err);
    if (GONE.includes(err?.code)) { for (const id of ['wish', 'send']) $(id).hidden = true; answer('이 화면에서 Claude를 쓰는 것이 허용되지 않았어요. 새로고침하면 다시 물어봐요.'); }
    else answer(err?.code === 'cancelled' ? '' : WHY[err?.code] || '연결이 끊겼어요. 다시 눌러 주세요.');
  }
  ctl = null; $('send').disabled = false; $('stop').hidden = true;
};
})();
