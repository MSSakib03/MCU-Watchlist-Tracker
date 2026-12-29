/* Offline copy of the site (registered by assets/site.js, only over http/https).
 *  - The site's own files, pages and scripts alike: network first, checked with the server each
 *    time (a file that hasn't changed isn't sent again), and the saved copy when offline or when
 *    the server doesn't answer within a few seconds. So a new version shows as soon as it's
 *    online, and a new page doesn't run with old scripts.
 *  - Google Fonts: the saved copy at once, refreshed in the background, in a cache of their own.
 *    Nothing else from other sites is kept.
 * Bump VERSION when files are added, renamed or removed; old caches are cleared on activate.
 * Your marks are in localStorage, never in these caches. */
var VERSION = 'mcu-v3';
var FONTS = 'mcu-fonts-v1';
var CORE = [
    './', 'index.html', 'chronological.html', 'x-men.html', 'spider-man.html', 'classic-marvel.html', 'marvel-tv.html',
    'connections.html', 'multiverse.html', 'multiverse-timeline.html', 'mcu-timeline.html', 'flowchart.html',
    'x-men-timeline.html', 'spider-man-flowchart.html', 'marvel-tv-timeline.html', 'classic-marvel-timeline.html',
    'profile.html', 'my-orders.html', 'watch-order.html', 'completionist.html', 'movies-only.html', '404.html', 'manifest.webmanifest',
    'assets/base.css', 'assets/tracker.css', 'assets/extras.css', 'assets/lines.css', 'assets/me.css', 'assets/guide.css',
    'assets/nav.js', 'assets/site.js', 'assets/app.js', 'assets/extras.js', 'assets/lines.js', 'assets/export.js',
    'assets/orders.js', 'assets/profile.js', 'assets/badges.js',
    'assets/data.js', 'assets/data-extended.js', 'assets/data-runtime.js', 'assets/data-characters.js', 'assets/data-episodes.js',
    'assets/data-paths.js', 'assets/data-charts.js', 'assets/data-lines.js',
    'assets/logo.svg', 'assets/logo-light.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-180.png'
];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(VERSION).then(function (c) {
        // One file that fails to load doesn't stop the rest from being kept; the copy saved
        // before it, if there is one, stays in its place.
        return Promise.all(CORE.map(function (u) {
            return c.add(new Request(u, { cache: 'reload' })).catch(function () {
                return caches.match(u).then(function (old) { return old && c.put(u, old); });
            }).catch(function () { /* skip */ });
        }));
    }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== FONTS; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});

// A connection that is there but answers nothing would leave a page blank for minutes. So after
// WAIT ms the saved copy is used, and for the next half minute straight away, so a page and its
// scripts come from the same place. The download goes on in the background for next time.
// The other way round: once a page came fresh, its scripts and styles get longer (LONG ms) before an
// older saved copy stands in, so a big script on a slow line doesn't run under a newer page.
var WAIT = 4000, LONG = 20000, slowUntil = 0, freshUntil = 0;

// Saves a copy without holding the answer up.
function keep(cacheName, key, res, e) {
    if (res && (res.status === 200 || res.type === 'opaque')) {
        var copy = res.clone();
        e.waitUntil(caches.open(cacheName).then(function (c) { return c.put(key, copy); }).catch(function () { /* no room */ }));
    }
    return res;
}
// The whole file, not only its first bytes: a download can stop halfway too.
// GitHub Pages lets a browser reuse a file for ten minutes without asking, and a tab then runs
// an old script it still holds in memory with a new page. "no-cache" has it ask here each time.
function whole(res) {
    if (res.status !== 200) return res;
    return res.arrayBuffer().then(function (body) {
        var h = new Headers(res.headers);
        h.set('Cache-Control', 'no-cache');
        return new Response(body, { status: 200, statusText: res.statusText, headers: h });
    });
}
// Passes p on, or fails after ms.
function within(p, ms) {
    return new Promise(function (resolve, reject) {
        setTimeout(function () { reject(new Error('slow')); }, ms);
        p.then(resolve, reject);
    });
}
// The saved copy now, a fresh one for next time.
function savedThenFresh(cacheName, req, e) {
    return caches.open(cacheName).then(function (c) {
        return c.match(req).then(function (hit) {
            var fresh = fetch(req).then(function (res) { return keep(cacheName, req, res, e); });
            e.waitUntil(fresh.catch(function () { /* offline */ }));
            // The site reads fine in the system's fonts, so a page doesn't wait long for these.
            return hit || within(fresh, WAIT);
        });
    });
}
// Fresh from the server, or the saved copy when offline, when the server is failing or slow.
function freshOrSaved(req, key, e) {
    // "no-cache" asks the server whether the browser's own copy is still current.
    var fresh = fetch(req, { cache: 'no-cache' }).then(whole).then(function (res) { return keep(VERSION, key, res, e); });
    e.waitUntil(fresh.catch(function () { /* offline */ }));
    function saved() { return caches.match(key); }
    var nav = req.mode === 'navigate', now = Date.now();
    var quick = now < slowUntil ? Promise.reject(new Error('slow')) : within(fresh, !nav && now < freshUntil ? LONG : WAIT);
    return quick.then(function (res) {
        if (nav && res.status < 500) freshUntil = Date.now() + 30000;
        return res.status < 500 ? res : saved().then(function (hit) { return hit || res; });
    }, function (err) {
        var slow = err && err.message === 'slow';
        return saved().then(function (hit) {
            if (hit) { if (slow && Date.now() >= slowUntil) slowUntil = Date.now() + 30000; return hit; }
            // Nothing saved: wait for the server after all, and the "not found" page if that fails.
            // Its files load from any address; the start page's wouldn't from a folder that isn't there.
            return fresh.catch(function () {
                return (req.mode === 'navigate' ? caches.match('404.html').then(function (page) { return page || caches.match('index.html'); }) : Promise.resolve(null))
                    .then(function (page) { return page || Response.error(); });
            });
        });
    });
}

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var url = new URL(req.url);
    if (url.origin === self.location.origin) {
        // Kept under its address without ?show=… or #…, so any choice opens offline.
        e.respondWith(freshOrSaved(req, url.origin + url.pathname, e));
        return;
    }
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        e.respondWith(savedThenFresh(FONTS, req, e).catch(function () { return Response.error(); }));
    }
});
