'use strict';

var CACHE_NAME = 'registerok-pwa-v2-10';
var CORE_ASSETS = [
  './',
  './index.html',
  './logbook.html',
  './jadwal.html',
  './pengaturan.html',
  './laporan.html',
  './manifest.webmanifest',
  './pwa.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        CORE_ASSETS.map(function (url) {
          return cache.add(url).catch(function () { return null; });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key.indexOf('registerok-pwa-') === 0 && key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;

  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Cache bobot AI model & script CDN (@vladmandic/face-api & SheetJS xlsx) agar cepat & siap offline setelah pemuatan pertama
  if ((url.hostname === 'cdn.jsdelivr.net' && url.pathname.indexOf('face-api') !== -1) ||
      (url.hostname === 'cdn.sheetjs.com' && url.pathname.indexOf('xlsx') !== -1)) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy).catch(function () {});
            });
          }
          return res;
        });
      })
    );
    return;
  }

  // Jangan pernah intercept panggilan live ke Google Apps Script / Google API
  if (
    url.hostname.indexOf('script.google.com') !== -1 ||
    url.hostname.indexOf('googleusercontent.com') !== -1 ||
    url.hostname.indexOf('googleapis.com') !== -1 ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  var isHtmlNav = (req.mode === 'navigate') || /\.html?$/i.test(url.pathname) || url.pathname.slice(-1) === '/' || /\/(pwa\.js|manifest\.webmanifest)$/i.test(url.pathname);

  if (isHtmlNav) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy).catch(function () {});
          });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      var fetchPromise = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy).catch(function () {});
          });
        }
        return res;
      }).catch(function () {
        return cached;
      });
      return cached || fetchPromise;
    })
  );
});
