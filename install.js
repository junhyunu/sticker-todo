// 웹 버전 전용: 홈 화면 추가 안내와 오프라인 실행 준비 (토스 빌드에는 들어가지 않는다)
(() => {
  const LS_HIDE = 'sticker-todo-install-hidden';
  const $ = (id) => document.getElementById(id);
  const web = location.protocol === 'https:' || location.hostname === 'localhost';

  if (web && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (installed) {
    // 저장 공간이 부족해도 브라우저가 기록을 함부로 지우지 않게 요청
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    return;
  }
  if (!web) return;

  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const inApp = /Barcelona|Instagram|FBAN|FBAV|KAKAOTALK|NAVER\(inapp|Line\/|; wv\)/i.test(ua);

  const card = $('installCard'), open = $('installOpen'), dialog = $('installModal');
  const go = $('installGo'), copy = $('installCopy');
  let promptEvent = null;

  function show() {
    open.hidden = false;
    let hidden = false;
    try { hidden = localStorage.getItem(LS_HIDE) === '1'; } catch (e) {}
    card.hidden = hidden;
  }
  function hideCard() {
    card.hidden = true;
    try { localStorage.setItem(LS_HIDE, '1'); } catch (e) {}
  }

  function guide() {
    if (inApp) {
      return {
        title: ios ? '사파리에서 열어 주세요' : '크롬에서 열어 주세요',
        steps: ios
          ? ['화면 위나 아래의 ··· 또는 나침반 버튼을 눌러요', '‘브라우저에서 열기’를 골라요', '열린 화면에서 다시 ‘추가하기’를 눌러요']
          : ['아래 ‘크롬으로 열기’를 눌러요', '열린 화면에서 다시 ‘추가하기’를 눌러요'],
        note: '지금 화면은 다른 앱 안에서 열린 거라 홈 화면에 추가할 수 없어요. 여기에 적은 할 일은 옮겨지지 않아요.',
        go: ios ? '' : '크롬으로 열기',
        copy: true,
      };
    }
    if (ios) {
      return {
        title: '홈 화면에 추가하기',
        steps: ['공유 버튼(네모에 위쪽 화살표)을 눌러요. 안 보이면 ··· 안에 있어요', '아래로 내려 ‘홈 화면에 추가’를 눌러요', '오른쪽 위 ‘추가’를 눌러요'],
        note: '홈 화면에서 열면 빈 목록으로 시작해요. 추가한 다음 거기서 적어 주세요.',
      };
    }
    return {
      title: '홈 화면에 추가하기',
      steps: ['브라우저의 ⋮ 또는 ≡ 메뉴를 눌러요', '‘홈 화면에 추가’나 ‘앱 설치’를 눌러요'],
      note: '여기에 적은 할 일은 홈 화면에서 열어도 그대로 있어요.',
    };
  }

  async function start() {
    if (promptEvent) {
      const ev = promptEvent;
      promptEvent = null; // 한 번만 쓸 수 있다
      ev.prompt();
      const { outcome } = await ev.userChoice;
      if (outcome === 'accepted') hideCard();
      return;
    }
    const g = guide();
    $('installTitle').textContent = g.title;
    $('installSteps').replaceChildren(...g.steps.map((s) => {
      const li = document.createElement('li');
      li.textContent = s;
      return li;
    }));
    $('installNote').textContent = g.note;
    go.hidden = !g.go;
    go.textContent = g.go || '';
    copy.hidden = !g.copy;
    copy.textContent = '주소 복사';
    dialog.showModal();
  }

  $('installStart').addEventListener('click', start);
  open.addEventListener('click', start);
  $('installHide').addEventListener('click', hideCard);
  $('installClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  // 안내를 보는 동안 당겨서 새로고침이 걸리지 않게
  dialog.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
  go.addEventListener('click', () => {
    location.href = 'intent://' + location.host + '/#Intent;scheme=https;package=com.android.chrome;end';
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.origin + '/');
      copy.textContent = '복사했어요';
    } catch (e) {
      copy.textContent = location.host;
    }
  });

  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e;
    show();
  });
  addEventListener('appinstalled', () => { hideCard(); open.hidden = true; });
  if (ios || android) show();
})();
