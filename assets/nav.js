/* Renders the shared site header into <div id="site-header" data-page="...">. Loaded synchronously. */
(function () {
    var mount = document.getElementById('site-header');
    if (!mount) return;
    var page = mount.getAttribute('data-page');

    var links = [
        { key: 'home', href: 'index.html', label: 'Movies + Series',
          icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>' },
        { key: 'movies', href: 'movies-only.html', label: 'Movies Only',
          icon: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5"/>' },
        { key: 'complete', href: 'completionist.html', label: 'Completionist',
          icon: '<path d="m9 11 3 3 9-9"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
        { key: 'chrono', href: 'chronological.html', label: 'Chronological',
          icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
        { key: 'flowchart', href: 'flowchart.html', label: 'Flowchart',
          icon: '<rect x="3" y="3" width="6" height="5" rx="1"/><rect x="15" y="3" width="6" height="5" rx="1"/><rect x="9" y="16" width="6" height="5" rx="1"/><path d="M6 8v3h12V8M12 11v5"/>' },
        { key: 'xmen', href: 'x-men.html', label: 'X-Men', extra: true,
          icon: '<path d="M5 4l14 16M19 4 5 20"/>' },
        { key: 'spider', href: 'spider-man.html', label: 'Spider-Man', extra: true,
          icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/><circle cx="12" cy="12" r="4.5"/>' },
        { key: 'tv', href: 'marvel-tv.html', label: 'Marvel TV', extra: true,
          icon: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="m8 2 4 4 4-4"/>' }
    ];

    var nav = links.map(function (l) {
        return (l.extra && l.key === 'xmen' ? '<span class="nav-sep" aria-hidden="true"></span>' : '') +
            '<a class="nav-link" href="' + l.href + '"' + (l.key === page ? ' aria-current="page"' : '') + '>' +
            '<svg viewBox="0 0 24 24" aria-hidden="true">' + l.icon + '</svg>' + l.label + '</a>';
    }).join('');

    mount.outerHTML =
        '<header class="site-header">' +
            '<div class="site-header-inner">' +
                '<a class="brand" href="index.html" aria-label="MCU Watchlist home"><span class="brand-mark">MCU</span><span class="brand-text">Watch<span>list</span></span></a>' +
                '<nav class="site-nav" aria-label="Tracker views"><div class="nav-inner">' + nav + '</div></nav>' +
            '</div>' +
        '</header>';

    // Keep the active tab visible when the nav scrolls horizontally on phones.
    function centerActive() {
        var active = document.querySelector('.nav-link[aria-current="page"]');
        if (!active) return;
        var inner = active.parentElement;
        if (inner.scrollWidth <= inner.clientWidth) return;
        var a = active.getBoundingClientRect(), b = inner.getBoundingClientRect();
        inner.scrollLeft += (a.left - b.left) - (b.width - a.width) / 2;
    }
    requestAnimationFrame(centerActive);
    window.addEventListener('load', centerActive);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(centerActive);
})();
