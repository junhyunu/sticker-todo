// ../todo.html(웹 버전 원본)을 읽어 토스 미니앱용 index.html과 앱 코드를 만든다.
// 원본이 바뀌어 변환 대상을 못 찾으면 조용히 넘어가지 않고 빌드를 멈춘다.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
let html = readFileSync(path('../../todo.html'), 'utf8').replace(/\r\n/g, '\n');

function swap(pattern, replacement, label) {
  const next = html.replace(pattern, replacement);
  if (next === html) throw new Error(`todo.html에서 찾지 못했습니다: ${label}`);
  html = next;
}

// 홈 화면 추가 안내 등 웹 버전에만 쓰는 부분 제거
swap(/[ \t]*<!-- web-only:start -->[\s\S]*?<!-- web-only:end -->\n/g, '', '웹 전용 블록');

// 라이트 모드 고정 (비게임 체크리스트 필수 항목)
swap('<html lang="ko">', '<html lang="ko" data-theme="light">', 'html 태그');
swap(/<script>\s*\/\/ 저장된 테마를[\s\S]*?<\/script>\n/, '', '테마 선적용 스크립트');
swap('id="themeBtn"', 'id="themeBtn" hidden', '테마 버튼');

// 핀치 줌 비활성화
swap(
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">',
  'viewport',
);

// 외부 글꼴(구글 폰트, Pretendard CDN) 대신 번들에 포함한 글꼴 사용 (src/main.js)
swap(/<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\n/g, '', '구글 폰트 링크');
swap(/<link[^>]*cdn\.jsdelivr\.net\/gh\/orioncactus\/pretendard[^>]*>\n/, '', 'Pretendard 링크');

// 앱 코드를 분리해 저장소를 불러온 뒤에 실행
const match = html.match(/<script>\n(\(\(\) => \{[\s\S]*\}\)\(\);)\n<\/script>/);
if (!match) throw new Error('todo.html에서 찾지 못했습니다: 앱 스크립트');
html = html.replace(match[0], '<script type="module" src="/src/main.js"></script>');

let app = match[1];
if (!app.includes('localStorage.')) throw new Error('todo.html에서 찾지 못했습니다: localStorage 사용부');
app = app.replaceAll('localStorage.', 'store.');

// claude.ai 계정 연동은 토스에서 쓰지 않으므로 제거
const syncBlock = /\n\s*\/\/ claude\.ai에서 열면[\s\S]*?\n  \}\)\(\);\n(?=\}\)\(\);$)/;
if (!syncBlock.test(app)) throw new Error('todo.html에서 찾지 못했습니다: claude.ai 연동 블록');
app = app.replace(syncBlock, '\n');

writeFileSync(path('../index.html'), html);
writeFileSync(path('../src/app.generated.js'), `import { store } from './store.js';\n\n${app}\n`);
console.log('prepare: index.html, src/app.generated.js 생성');
