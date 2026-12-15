/* Renders the shared site header into <div id="site-header" data-page="...">, and applies the
 * saved light/dark theme before the page paints. Loaded synchronously at the top of <body>. */
(function () {
    var root = document.documentElement;
    var THEME_KEY = 'mcu-theme';
    function savedTheme() {
        var t = null;
        try { t = window.localStorage.getItem(THEME_KEY); } catch (e) { /* storage blocked */ }
        if (t === 'light' || t === 'dark') return t;
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    function applyTheme(t) {
        root.setAttribute('data-theme', t);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', t === 'light' ? '#f5f3ee' : '#07070c');
    }
    applyTheme(savedTheme());

    var mount = document.getElementById('site-header');
    if (!mount) return;
    var page = mount.getAttribute('data-page');

    var main = [
        { key: 'home', href: 'index.html', label: 'Movies + Series',
          icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>' },
        { key: 'movies', href: 'movies-only.html', label: 'Movies Only',
          icon: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5"/>' },
        { key: 'complete', href: 'completionist.html', label: 'Completionist',
          icon: '<path d="m9 11 3 3 9-9"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
        { key: 'chrono', href: 'chronological.html', label: 'Chronological',
          icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' }
    ];
    var universes = [
        { key: 'xmen', href: 'x-men.html', label: 'X-Men', color: '#f2c94c' },
        { key: 'spider', href: 'spider-man.html', label: 'Spider-Man', color: '#ef5350' },
        { key: 'tv', href: 'marvel-tv.html', label: 'Marvel TV', color: '#5fd4c4' },
        { key: 'links', href: 'connections.html', label: 'MCU Connections', color: '#d4b05a' }
    ];
    var charts = [
        { key: 'flowchart', href: 'flowchart.html', label: 'MCU Flowchart', color: '#d4b05a' },
        { key: 'xtimeline', href: 'x-men-timeline.html', label: 'X-Men Timeline', color: '#f2c94c' },
        { key: 'sflow', href: 'spider-man-flowchart.html', label: 'Spider-Man Flowchart', color: '#ef5350' }
    ];
    function cur(l) { return l.key === page ? ' aria-current="page"' : ''; }
    var nav = main.map(function (l) {
        return '<a class="nav-link" href="' + l.href + '"' + cur(l) + '>' +
            '<svg viewBox="0 0 24 24" aria-hidden="true">' + l.icon + '</svg>' + l.label + '</a>';
    }).join('');
    function sub(list) {
        return list.map(function (l) {
            return '<a class="sub-link" href="' + l.href + '"' + cur(l) + ' style="--u:' + l.color + '"><i aria-hidden="true"></i>' + l.label + '</a>';
        }).join('');
    }
    var SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
    var MOON = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
    var LOGO = '<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><defs>' +
        '<linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0544f"/><stop offset="1" stop-color="#8a1820"/></linearGradient>' +
        '<linearGradient id="lg-au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe3a0"/><stop offset="1" stop-color="#c99a3e"/></linearGradient></defs>' +
        '<rect x="2" y="2" width="60" height="60" rx="16" fill="url(#lg-bg)"/>' +
        '<rect x="3.5" y="3.5" width="57" height="57" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".2"/>' +
        '<path d="M18 46V19M46 19v27" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M18 19l14 18 14-18" fill="none" stroke="url(#lg-au)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    mount.outerHTML =
        '<header class="site-header">' +
            '<div class="site-header-inner">' +
                '<a class="brand" href="index.html" aria-label="MCU Watchlist home">' + LOGO +
                    '<span class="brand-text"><b>MCU <span>Watchlist</span></b><small>Track every Marvel story</small></span></a>' +
                '<nav class="site-nav" aria-label="Tracker views"><div class="nav-inner">' + nav + '</div></nav>' +
                '<button class="theme-btn" type="button" id="theme-btn"></button>' +
                '<nav class="sub-nav" aria-label="Other universes and charts">' +
                    '<span class="sub-label">Universes</span>' + sub(universes) +
                    '<span class="sub-sep" aria-hidden="true"></span>' +
                    '<span class="sub-label">Charts</span>' + sub(charts) +
                '</nav>' +
            '</div>' +
        '</header>';

    var btn = document.getElementById('theme-btn');
    function paintBtn() {
        var light = root.getAttribute('data-theme') === 'light';
        btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (light ? MOON : SUN) + '</svg>';
        btn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
        btn.title = btn.getAttribute('aria-label');
    }
    paintBtn();
    btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyTheme(next);
        try { window.localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage blocked */ }
        paintBtn();
        document.dispatchEvent(new CustomEvent('mcu-theme', { detail: next }));
    });

    // Keep the active tab visible when a nav row scrolls sideways on phones.
    function centerActive() {
        document.querySelectorAll('.nav-link[aria-current="page"], .sub-link[aria-current="page"]').forEach(function (active) {
            var inner = active.parentElement;
            if (inner.scrollWidth <= inner.clientWidth) return;
            var a = active.getBoundingClientRect(), b = inner.getBoundingClientRect();
            inner.scrollLeft += (a.left - b.left) - (b.width - a.width) / 2;
        });
    }
    requestAnimationFrame(centerActive);
    window.addEventListener('load', centerActive);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(centerActive);
})();
