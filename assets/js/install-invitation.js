/* Mobile install invitation. Does not change routing, authentication, or service workers. */
(function () {
  'use strict';
  const packageId = 'kr.or.gimhaetennis';
  const dismissKey = 'gimhaetennis_install_dismissed_v1';
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  if (!ios && !android) return;
  const inApp = /KAKAOTALK|NAVER\(inapp|\bBAND[ /]|FBAN|FBAV|Instagram|; wv[);]/i.test(ua);
  const samsung = /SamsungBrowser/i.test(ua);
  const display = matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen)');
  let pendingPrompt = null, installed = false, dismissed = false, dialog, prompting = false;
  const asApp = () => installed || display.matches || navigator.standalone === true ||
    document.referrer === 'android-app://' + packageId || document.referrer.startsWith('android-app://' + packageId + '/');
  function recentlyDismissed() {
    if (dismissed) return true;
    try {
      const age = Date.now() - Number(localStorage.getItem(dismissKey));
      return age >= 0 && age < 7 * 86400000;
    } catch (_) { return false; }
  }
  function close(remember = false) {
    if (remember) {
      dismissed = true;
      try { localStorage.setItem(dismissKey, String(Date.now())); } catch (_) {}
    }
    if (dialog?.open) dialog.close();
  }
  function update() {
    if (!dialog) return;
    const native = !!pendingPrompt && !ios && !inApp;
    const description = dialog.querySelector('[data-install-description]');
    description.textContent = native
      ? '홈 화면에 추가하면 다음부터 아이콘으로 바로 열 수 있어요.'
      : inApp ? '카톡·밴드 등의 메뉴에서 다른 브라우저로 열어 주세요. 안드로이드는 Chrome, 아이폰은 Safari에서 열면 됩니다.'
      : ios ? 'Safari의 공유 버튼을 누르고 ‘홈 화면에 추가’를 선택하세요.'
      : samsung ? '삼성 인터넷 메뉴에서 ‘현재 페이지 추가 → 홈 화면’을 선택하세요.'
      : '브라우저 메뉴(⋮)에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택하세요.';
    dialog.querySelector('[data-install-native]').hidden = !native;
    dialog.querySelector('[data-install-store]').hidden = !android;
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    if (asApp() || inApp || ios || recentlyDismissed()) return;
    pendingPrompt = event;
    update();
  });
  window.addEventListener('appinstalled', () => { installed = true; pendingPrompt = null; close(); });
  display.addEventListener?.('change', () => { if (asApp()) close(); });

  async function start() {
    dialog = document.getElementById('gimhaeInstallDialog');
    if (!dialog || typeof dialog.showModal !== 'function' || asApp() || recentlyDismissed()) return;
    dialog.querySelectorAll('[data-install-dismiss]').forEach(button => button.addEventListener('click', () => close(true)));
    dialog.querySelector('[data-install-store]').addEventListener('click', () => { dismissed = true; close(); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(true); });
    dialog.querySelector('[data-install-native]').addEventListener('click', async () => {
      if (prompting || !pendingPrompt || asApp()) return;
      const event = pendingPrompt; pendingPrompt = null; prompting = true;
      try {
        // Keep prompt() inside the explicit click; browsers reject automatic launches.
        const response = await event.prompt();
        const choice = response?.outcome ? response : await event.userChoice;
        if (choice?.outcome === 'accepted') { installed = true; close(); }
        else if (choice?.outcome === 'dismissed') close(true);
      } catch (_) { /* Keep the browser instructions as a fallback. */ }
      finally { prompting = false; update(); }
    });
    // Browser support is optional. A late positive result also closes the invitation.
    if (typeof navigator.getInstalledRelatedApps === 'function') {
      Promise.resolve().then(() => navigator.getInstalledRelatedApps()).then(apps => {
        if (apps.some(app => (app.platform === 'play' && app.id === packageId) ||
          (app.platform === 'webapp' && app.url === new URL('/manifest.json', location.origin).href))) {
          installed = true; pendingPrompt = null; close();
        }
      }).catch(() => {});
    }
    function maybeShow(tries = 0) {
      if (asApp() || recentlyDismissed() || dialog.open) return;
      if (document.hidden || [...document.querySelectorAll('.modal-overlay')].some(node => node.getClientRects().length)) {
        if (tries < 8) setTimeout(() => maybeShow(tries + 1), 900);
        return;
      }
      update();
      dialog.showModal();
    }
    setTimeout(maybeShow, 950);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
