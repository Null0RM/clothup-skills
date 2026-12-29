// playwright와 크롬을 있는 곳에서 찾는다. 다른 곳에 있으면 PLAYWRIGHT=폴더, CHROME=실행 파일로 알려 준다.
const fs = require('fs');
let pw; for (const p of [process.env.PLAYWRIGHT, 'playwright', '/opt/node22/lib/node_modules/playwright'].filter(Boolean)) try { pw = require(p); break; } catch {}
if (!pw) { console.error('playwright가 없음. 그림 확인은 tools/render.py로 할 수 있음(크롬만 있으면 됨). 이 시험까지 하려면 npm i playwright 뒤에 다시.'); process.exit(1); }
const exe = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
exports.chromium = { launch: (o = {}) => pw.chromium.launch({ ...(exe ? { executablePath: exe } : {}), ...o }) };
