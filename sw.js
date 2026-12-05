// =====================================================
// 나의 플래너 - sw.js (서비스 워커)
//  인터넷이 없어도 앱이 열리도록, 앱 파일을 기기에 보관해 두는 "도우미"예요.
//  ⚠️ 이 파일은 내 기록(할 일, 일기 등)은 보관하지 않아요. 앱 파일만 보관해요.
// =====================================================

// 앱을 크게 바꿨는데 예전 화면이 계속 나오면, 아래 숫자를 v2, v3 ... 으로 올려 주세요.
const CACHE_NAME = "my-planner-v1";

// 보관할 앱 파일들
const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

// 인터넷에서 불러오는 도구들 (드래그, 로그인)
const LIBRARY_FILES = [
  "https://cdn.jsdelivr.net/npm/sortablejs@1.15/Sortable.min.js",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"
];

// 📥 처음 설치될 때: 파일들을 보관함에 넣어 두기
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async function (cache) {
      await cache.addAll(APP_FILES);
      // 도구 파일은 하나 실패해도 나머지는 계속
      for (const url of LIBRARY_FILES) {
        try {
          await cache.add(url);
        } catch (error) {
          // 무시하고 다음으로
        }
      }
    })
  );
  self.skipWaiting();   // 새 버전이면 바로 바꾸기
});

// 🧹 새 버전이 켜질 때: 예전 보관함 지우기
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names.filter(function (name) { return name !== CACHE_NAME; })
             .map(function (name) { return caches.delete(name); })
      );
    })
  );
  self.clients.claim();
});

// 🌐 파일을 요청할 때마다
self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Supabase(로그인, 기록 저장)는 절대 보관하지 않고 항상 인터넷으로
  if (url.hostname.endsWith("supabase.co")) return;

  // 내 앱 파일: 인터넷 먼저 (최신 버전), 안 되면 보관함에서
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          return response;
        })
        .catch(async function () {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          if (request.mode === "navigate") return caches.match("./index.html");
          return Response.error();
        })
    );
    return;
  }

  // 도구 파일(jsdelivr): 보관함 먼저 (빠르게), 없으면 인터넷에서 받아서 보관
  if (url.hostname === "cdn.jsdelivr.net") {
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          return response;
        });
      })
    );
  }
});
// =====================================================
// 나의 플래너 - sw.js (서비스 워커)
//  인터넷이 없어도 앱이 열리도록, 앱 파일을 기기에 보관해 두는 "도우미"예요.
//  ⚠️ 이 파일은 내 기록(할 일, 일기 등)은 보관하지 않아요. 앱 파일만 보관해요.
// =====================================================

// 앱을 크게 바꿨는데 예전 화면이 계속 나오면, 아래 숫자를 v2, v3 ... 으로 올려 주세요.
const CACHE_NAME = "my-planner-v2";

// 보관할 앱 파일들
const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

// 인터넷에서 불러오는 도구들 (드래그, 로그인)
const LIBRARY_FILES = [
  "https://cdn.jsdelivr.net/npm/sortablejs@1.15/Sortable.min.js",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"
];

// 📥 처음 설치될 때: 파일들을 보관함에 넣어 두기
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async function (cache) {
      await cache.addAll(APP_FILES.map(function (file) { return new Request(file, { cache: "no-cache" }); }));
      // 도구 파일은 하나 실패해도 나머지는 계속
      for (const url of LIBRARY_FILES) {
        try {
          await cache.add(url);
        } catch (error) {
          // 무시하고 다음으로
        }
      }
    })
  );
  self.skipWaiting();   // 새 버전이면 바로 바꾸기
});

// 🧹 새 버전이 켜질 때: 예전 보관함 지우기
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names.filter(function (name) { return name !== CACHE_NAME; })
             .map(function (name) { return caches.delete(name); })
      );
    })
  );
  self.clients.claim();
});

// 🌐 파일을 요청할 때마다
self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Supabase(로그인, 기록 저장)는 절대 보관하지 않고 항상 인터넷으로
  if (url.hostname.endsWith("supabase.co")) return;

  // 내 앱 파일: 인터넷 먼저 (최신 버전), 안 되면 보관함에서
  //  cache: "no-cache" = 브라우저가 보관해 둔 파일 대신, 서버에 "바뀐 거 있어요?" 꼭 물어보기
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then(function (response) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          return response;
        })
        .catch(async function () {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          if (request.mode === "navigate") return caches.match("./index.html");
          return Response.error();
        })
    );
    return;
  }

  // 도구 파일(jsdelivr): 보관함 먼저 (빠르게), 없으면 인터넷에서 받아서 보관
  if (url.hostname === "cdn.jsdelivr.net") {
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          return response;
        });
      })
    );
  }
});