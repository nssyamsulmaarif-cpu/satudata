(function () {
  'use strict';

  // Opsional: isi URL Web App Google Apps Script (/exec) Anda di sini agar seluruh perangkat PWA
  // langsung terhubung ke Google Sheets secara otomatis tanpa perlu mengetik manual di Pengaturan.
  var DEFAULT_HOSTED_GAS_API_URL = 'https://script.google.com/macros/s/AKfycby5E31BvnJO4HTVRgL9TPdHEk1S8EKkF5-LRoaT9dfwwbhhzi-EBVQ48el9JB3SO1ncXg/exec';
  var GAS_KEY = 'registerok_gas_api_url';
  var DISMISS_KEY = 'registerok_pwa_install_dismissed';

  try {
    var gasParam = new URLSearchParams(window.location.search || '').get('gas');
    if (gasParam && /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(gasParam.trim())) {
      localStorage.setItem(GAS_KEY, gasParam.trim());
    }
  } catch (eGas) {}

  if (DEFAULT_HOSTED_GAS_API_URL) {
    try {
      if (localStorage.getItem(GAS_KEY) !== DEFAULT_HOSTED_GAS_API_URL) {
        localStorage.setItem(GAS_KEY, DEFAULT_HOSTED_GAS_API_URL);
      }
    } catch (e) {}
  }

  // Jangan jalankan Service Worker jika dibuka langsung di dalam iframe Google Apps Script
  if (typeof google !== 'undefined' && google.script && google.script.run) return;
  if (
    window.location &&
    (window.location.hostname.indexOf('script.google.com') !== -1 ||
      window.location.hostname.indexOf('googleusercontent.com') !== -1)
  ) {
    return;
  }

  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
    });
  }

  var deferredPrompt = null;
  var bannerEl = null;

  function isStandaloneMode() {
    return !!(
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
  }

  function isSheetOnlyView() {
    try {
      if (document.body && document.body.classList.contains('lb-sheet-only')) return true;
      var sp = new URLSearchParams(window.location.search || '');
      var vp = String(sp.get('view') || '').toLowerCase();
      var sp2 = String(sp.get('sheet') || '').toLowerCase();
      return vp === 'sheet' || sp2 === '1' || sp2 === 'true';
    } catch (e) {
      return false;
    }
  }

  function isIosSafari() {
    var ua = String(navigator.userAgent || '');
    return /iPhone|iPad|iPod/i.test(ua) && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
  }

  function injectPwaStyles() {
    if (document.getElementById('pwaBannerStyles')) return;
    var st = document.createElement('style');
    st.id = 'pwaBannerStyles';
    st.textContent = [
      '.pwa-install-banner{position:fixed;left:12px;right:12px;bottom:14px;z-index:260;max-width:410px;margin:0 auto;',
      'background:#0F172A;color:#FFFFFF;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:10px;',
      'box-shadow:0 16px 38px rgba(15,23,42,0.28);border:1px solid rgba(255,255,255,0.12);font-family:inherit;}',
      '.pwa-install-icon{width:38px;height:38px;border-radius:10px;flex-shrink:0;background:#FFFFFF;border:1px solid rgba(255,255,255,0.22);display:inline-flex;align-items:center;justify-content:center;overflow:hidden;padding:2px;}',
      '.pwa-install-body{flex:1;min-width:0;}',
      '.pwa-install-title{font-size:12.5px;font-weight:700;line-height:1.25;color:#FFFFFF;}',
      '.pwa-install-sub{font-size:11px;line-height:1.35;color:#CBD5E1;margin-top:2px;}',
      '.pwa-install-btn{border:none;border-radius:999px;background:#14B8A6;color:#042F2E;font-size:11.5px;font-weight:800;padding:7px 12px;cursor:pointer;white-space:nowrap;font-family:inherit;}',
      '.pwa-install-close{border:none;background:transparent;color:#94A3B8;font-size:16px;line-height:1;padding:4px 6px;cursor:pointer;}',
      '.pwa-offline-pill{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:270;background:#B45309;color:#FFFFFF;',
      'font-size:11px;font-weight:700;padding:5px 12px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,0.2);display:none;}',
      '@media print{.pwa-install-banner,.pwa-offline-pill{display:none !important;}}',
      'body.lb-sheet-only .pwa-install-banner{display:none !important;}'
    ].join('');
    document.head.appendChild(st);
  }

  function showInstallBanner(iosMode) {
    if (isStandaloneMode() || isSheetOnlyView()) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
    } catch (e) {}
    if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
    injectPwaStyles();

    var wrap = document.createElement('div');
    wrap.id = 'pwaInstallBanner';
    wrap.className = 'pwa-install-banner';

    var iconWrap = document.createElement('div');
    iconWrap.className = 'pwa-install-icon';
    var img = document.createElement('img');
    img.src = 'icons/icon-192.png';
    img.alt = 'RegisterOK';
    img.style.width = '100%';
    img.style.height = '100%';
    iconWrap.appendChild(img);

    var body = document.createElement('div');
    body.className = 'pwa-install-body';
    var title = document.createElement('div');
    title.className = 'pwa-install-title';
    title.textContent = 'Pasang Aplikasi RegisterOK';
    var sub = document.createElement('div');
    sub.className = 'pwa-install-sub';
    sub.textContent = iosMode
      ? 'Di Safari iPhone: ketuk ikon Bagikan lalu pilih "Tambah ke Layar Utama".'
      : 'Buka cepat langsung dari Layar Utama HP seperti aplikasi native.';
    body.appendChild(title);
    body.appendChild(sub);

    wrap.appendChild(iconWrap);
    wrap.appendChild(body);

    if (!iosMode && deferredPrompt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pwa-install-btn';
      btn.textContent = 'Install';
      btn.addEventListener('click', function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () {
          deferredPrompt = null;
          if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        }).catch(function () {});
      });
      wrap.appendChild(btn);
    }

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'pwa-install-close';
    closeBtn.setAttribute('aria-label', 'Tutup');
    closeBtn.textContent = '\u00D7';
    closeBtn.addEventListener('click', function () {
      try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    });
    wrap.appendChild(closeBtn);

    bannerEl = wrap;
    document.body.appendChild(wrap);
  }

  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault();
    deferredPrompt = ev;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { showInstallBanner(false); });
    } else {
      showInstallBanner(false);
    }
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
  });

  document.addEventListener('DOMContentLoaded', function () {
    if (isIosSafari() && !isStandaloneMode() && !isSheetOnlyView()) {
      setTimeout(function () { showInstallBanner(true); }, 1800);
    }
    var offPill = document.createElement('div');
    offPill.className = 'pwa-offline-pill';
    offPill.id = 'pwaOfflinePill';
    offPill.textContent = 'Mode Offline — memakai data cache lokal';
    injectPwaStyles();
    document.body.appendChild(offPill);
    var syncOnlineUi = function () {
      offPill.style.display = navigator.onLine ? 'none' : 'block';
    };
    window.addEventListener('online', syncOnlineUi);
    window.addEventListener('offline', syncOnlineUi);
    syncOnlineUi();
  });
})();
