/* Offline copy of the site (registered by assets/site.js, only over http/https).
 *  - The site's own files, pages and scripts alike: network first, checked with the server each
 *    time (a file that hasn't changed isn't sent again), and the saved copy when offline. So a
 *    new version shows as soon as it's online, and a new page never runs with old scripts.
 *  - Google Fonts: the saved copy at once, refreshed in the background, in a cache of their own.
 *    Nothing else from other sites is kept.
 * Bump VERSION when files are added, renamed or removed; old caches are cleared on activate.
 * Your marks are in localStorage, never in these caches. */
var VERSION = 'mcu-v2';
var FONTS = 'mcu-fonts-v1';
var CORE = [
    './', 'index.html', 'chronological.html', 'x-men.html', 'spider-man.html', 'classic-marvel.html', 'marvel-tv.html',
    'connections.html', 'multiverse.html', 'multiverse-timeline.html', 'mcu-timeline.html', 'flowchart.html',
    'x-men-timeline.html', 'spider-man-flowchart.html', 'marvel-tv-timeline.html', 'classic-marvel-timeline.html',
    'profile.html', 'my-orders.html', 'watch-order.html', 'completionist.html', 'movies-only.html', 'manifest.webmanifest',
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

// Saves a copy without holding the answer up.
function keep(cacheName, key, res, e) {
    if (res && (res.status === 200 || res.type === 'opaque')) {
        var copy = res.clone();
        e.waitUntil(caches.open(cacheName).then(function (c) { return c.put(key, copy); }).catch(function () { /* no room */ }));
    }
    return res;
}
// GitHub Pages lets a browser reuse a file for ten minutes without asking, and a tab then runs
// an old script it still holds in memory with a new page. This has it ask here each time.
function alwaysAsk(res) {
    if (res.status !== 200) return res;
    var h = new Headers(res.headers);
    h.set('Cache-Control', 'no-cache');
    return new Response(res.body, { status: 200, statusText: res.statusText, headers: h });
}
// The saved copy now, a fresh one for next time.
function savedThenFresh(cacheName, req, e) {
    return caches.open(cacheName).then(function (c) {
        return c.match(req).then(function (hit) {
            var fresh = fetch(req).then(function (res) { return keep(cacheName, req, res, e); });
            if (hit) { e.waitUntil(fresh.catch(function () { /* offline */ })); return hit; }
            return fresh;
        });
    });
}

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var url = new URL(req.url);
    if (url.origin === self.location.origin) {
        // Kept under its address without ?show=… or #…, so any choice opens offline.
        var key = url.origin + url.pathname;
        // "no-cache" asks the server whether the browser's own copy is still current.
        e.respondWith(fetch(req, { cache: 'no-cache' }).then(function (res) { return alwaysAsk(keep(VERSION, key, res, e)); }).catch(function () {
            return caches.match(key).then(function (hit) {
                return hit || (req.mode === 'navigate' ? caches.match('index.html') : null);
            }).then(function (res) { return res ? alwaysAsk(res) : Response.error(); });
        }));
        return;
    }
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        e.respondWith(savedThenFresh(FONTS, req, e).catch(function () { return Response.error(); }));
    }
});
