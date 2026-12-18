import '@fontsource/bowlby-one/latin-400.css';
// 필요한 글자 묶음만 그때그때 불러온다
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import { User, Storage } from '@apps-in-toss/web-framework';
import { store } from './store.js';

const USER_KEY = 'todaydo-user-key';

// 사용자 식별키를 확인해 저장한다. 실패해도 앱 사용은 막지 않는다.
async function saveUserKey() {
  try {
    const result = await User.getAnonymousKey();
    if (!result || result.type !== 'HASH') return;
    const saved = await Storage.getItem(USER_KEY);
    if (saved !== result.hash) await Storage.setItem(USER_KEY, result.hash);
  } catch (e) {}
}

await store.hydrate();
await import('./app.generated.js');
saveUserKey();
