/* Offline copy of the site (registered by assets/site.js, only over http/https).
 *  - Pages (HTML): network first, so a new version shows as soon as it's online; the saved
 *    copy when offline.
 *  - The site's other files (scripts, styles, icons): the saved copy at once, refreshed in the
 *    background for next time.
 *  - Google Fonts: the same, in a cache of their own. Nothing else from other sites is kept.
 * Bump VERSION when files are added, renamed or removed; old caches are cleared on activate.
 * Your marks are in localStorage, never in these caches. */
var VERSION = 'mcu-v1';
var FONTS = 'mcu-fonts-v1';
var CORE = [
    './', 'index.html', 'chronological.html', 'x-men.html', 'spider-man.html', 'classic-marvel.html', 'marvel-tv.html',
    'connections.html', 'multiverse.html', 'multiverse-timeline.html', 'mcu-timeline.html', 'flowchart.html',
    'x-men-timeline.html', 'spider-man-flowchart.html', 'marvel-tv-timeline.html', 'classic-marvel-timeline.html',
    'profile.html', 'my-orders.html', 'completionist.html', 'movies-only.html', 'manifest.webmanifest',
    'assets/base.css', 'assets/tracker.css', 'assets/extras.css', 'assets/lines.css', 'assets/me.css',
    'assets/nav.js', 'assets/site.js', 'assets/app.js', 'assets/extras.js', 'assets/lines.js', 'assets/export.js',
    'assets/orders.js', 'assets/profile.js', 'assets/badges.js',
    'assets/data.js', 'assets/data-extended.js', 'assets/data-runtime.js', 'assets/data-characters.js', 'assets/data-episodes.js',
    'assets/data-paths.js', 'assets/data-charts.js', 'assets/data-lines.js',
    'assets/logo.svg', 'assets/logo-light.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-180.png'
];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(VERSION).then(function (c) {
        // One file that fails to load doesn't stop the rest from being kept.
        return Promise.all(CORE.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* skip */ }); }));
    }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== FONTS; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});

function keep(cacheName, req, res) {
    if (res && (res.ok || res.type === 'opaque')) {
        var copy = res.clone();
        caches.open(cacheName).then(function (c) { c.put(req, copy); });
    }
    return res;
}
// The saved copy now, a fresh one for next time.
function savedThenFresh(cacheName, req, e) {
    return caches.open(cacheName).then(function (c) {
        return c.match(req, { ignoreSearch: cacheName === VERSION }).then(function (hit) {
            var fresh = fetch(req).then(function (res) { return keep(cacheName, req, res); });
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
        var page = req.mode === 'navigate' || /\.html$|\/$/.test(url.pathname);
        if (page) {
            e.respondWith(fetch(req).then(function (res) {
                // Keep the page under its address without ?show=… or #…, so any choice opens offline.
                if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(url.origin + url.pathname, copy); }); }
                return res;
            }).catch(function () {
                return caches.match(url.origin + url.pathname, { ignoreSearch: true }).then(function (hit) {
                    return hit || caches.match('index.html', { ignoreSearch: true });
                }).then(function (res) { return res || Response.error(); });
            }));
            return;
        }
        e.respondWith(savedThenFresh(VERSION, req, e));
        return;
    }
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        e.respondWith(savedThenFresh(FONTS, req, e).catch(function () { return Response.error(); }));
    }
});
