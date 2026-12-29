// deck.js의 카드를 JSON으로 뽑는다. node dump.js 편집화면폴더/deck.js 나올파일.json [ep1]
const fs = require('fs'), vm = require('vm'), [, , src, out, ep = 'ep1'] = process.argv, w = {}; w.window = w;
vm.runInNewContext(fs.readFileSync(src, 'utf8').replace('window.BRAND =', 'var BRAND = window.BRAND ='), w);
fs.writeFileSync(out, JSON.stringify(w.START[ep], null, 1)); console.log(w.START[ep].cards.length, '장');
