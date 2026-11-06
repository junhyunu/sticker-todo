// 앱 코드는 동기 방식(getItem/setItem)으로 저장소를 쓴다.
// 시작할 때 토스 네이티브 Storage를 메모리로 읽어 오고, 쓰기는 모아서 네이티브에 반영한다.
import { Storage } from '@apps-in-toss/web-framework';

const KEYS = ['sticker-todo-v1', 'sticker-todo-freq-v1'];
const READ_ATTEMPTS = 3;
const RETRY_MS = 300;
const READ_TIMEOUT_MS = 3000;
const WRITE_DELAY_MS = 300;
const MAX_WRITE_RETRIES = 3;

const cache = new Map();
const dirty = new Set();
let native = false; // 네이티브 읽기에 성공했을 때만 네이티브에 쓴다
let timer = null;
let flushing = false;
let retries = 0;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const withTimeout = (promise) =>
  Promise.race([
    promise,
    wait(READ_TIMEOUT_MS).then(() => {
      throw new Error('Storage 응답 시간 초과');
    }),
  ]);

function readBrowserStorage() {
  for (const key of KEYS) {
    try {
      const value = localStorage.getItem(key);
      if (value !== null) cache.set(key, value);
    } catch (e) {}
  }
}

function schedule(delay) {
  clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

async function flush() {
  clearTimeout(timer);
  if (flushing || dirty.size === 0) return;
  flushing = true;
  const keys = [...dirty];
  dirty.clear();
  try {
    await Promise.all(keys.map((key) => Storage.setItem(key, cache.get(key))));
    retries = 0;
  } catch (e) {
    keys.forEach((key) => dirty.add(key));
    // 재시도 횟수를 넘기면 멈추고, 다음 변경이나 화면 전환 때 다시 시도한다
    if (retries < MAX_WRITE_RETRIES) {
      retries += 1;
      schedule(RETRY_MS * 2 ** retries);
    }
  } finally {
    flushing = false;
    if (dirty.size > 0 && retries === 0) schedule(WRITE_DELAY_MS);
  }
}

export const store = {
  async hydrate() {
    for (let attempt = 1; attempt <= READ_ATTEMPTS; attempt += 1) {
      try {
        const values = await withTimeout(Promise.all(KEYS.map((key) => Storage.getItem(key))));
        KEYS.forEach((key, i) => {
          if (values[i] !== null && values[i] !== undefined) cache.set(key, values[i]);
        });
        native = true;
        return;
      } catch (e) {
        if (attempt < READ_ATTEMPTS) await wait(RETRY_MS);
      }
    }
    // 읽기에 실패한 채 네이티브에 쓰면 기존 데이터를 덮어쓸 수 있어, 이번 실행은 브라우저 저장소만 쓴다
    readBrowserStorage();
  },
  getItem(key) {
    return cache.has(key) ? cache.get(key) : null;
  },
  setItem(key, value) {
    cache.set(key, value);
    if (native) {
      dirty.add(key);
      retries = 0;
      schedule(WRITE_DELAY_MS);
    } else {
      try {
        localStorage.setItem(key, value);
      } catch (e) {}
    }
  },
  flush,
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
});
window.addEventListener('pagehide', flush);
