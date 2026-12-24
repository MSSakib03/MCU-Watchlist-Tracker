/* Renders the shared site header into <div id="site-header" data-page="...">, and applies the
 * saved theme (light, dark, or the device's) before the page paints. Loaded synchronously at the
 * top of <body> so the header is there from the first frame. Exposes window.MCU_THEME. */
(function () {
    var root = document.documentElement;
    var THEME_KEY = 'mcu-theme';
    // The theme is "light", "dark", or (nothing saved) whatever the device is set to.
    var THEME_COLOR = { light: '#f3f2ef', dark: '#0a0b10' };
    var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
    var unsaved = null;   // the choice made here when the browser won't save it
    function savedMode() {
        if (unsaved) return unsaved;
        var t = null;
        try { t = window.localStorage.getItem(THEME_KEY); } catch (e) { /* storage blocked */ }
        return t === 'light' || t === 'dark' ? t : 'system';
    }
    function deviceTheme() { return mq && mq.matches ? 'light' : 'dark'; }
    function savedTheme() { var m = savedMode(); return m === 'system' ? deviceTheme() : m; }
    function applyTheme(t) {
        root.setAttribute('data-theme', t);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', THEME_COLOR[t] || THEME_COLOR.dark);
        // The tab icon follows the site's theme, not the system's: Onyx + Red in dark, Ruby Core in light.
        // A fresh <link> makes browsers that cache the first icon pick up the change.
        var icon = document.querySelector('link[rel="icon"]');
        var href = t === 'light' ? 'assets/logo-light.svg' : 'assets/logo.svg';
        if (icon && icon.getAttribute('href') !== href) {
            var next = icon.cloneNode();
            next.setAttribute('href', href);
            icon.parentNode.replaceChild(next, icon);
        }
    }
    applyTheme(savedTheme());
    // Switch to a theme (with a cross-fade where the browser can) and tell the page.
    function showTheme(next, fade) {
        if (root.getAttribute('data-theme') === next) { document.dispatchEvent(new CustomEvent('mcu-theme', { detail: next })); return; }
        function swap() {
            applyTheme(next);
            if (window.MCU_THEME && window.MCU_THEME.paint) window.MCU_THEME.paint();
            document.dispatchEvent(new CustomEvent('mcu-theme', { detail: next }));
        }
        var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (fade && document.startViewTransition && !still && document.visibilityState === 'visible') document.startViewTransition(swap);
        else swap();
    }
    // Device mode follows the device as it changes; another tab's choice shows up here too.
    if (mq) {
        var follow = function () { if (savedMode() === 'system') showTheme(deviceTheme(), true); };
        if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
    }
    window.addEventListener('storage', function (e) { if (e.key === THEME_KEY || e.key === null) showTheme(savedTheme(), false); });
    window.MCU_THEME = {
        mode: savedMode,
        set: function (mode) {
            try {
                if (mode === 'light' || mode === 'dark') window.localStorage.setItem(THEME_KEY, mode);
                else window.localStorage.removeItem(THEME_KEY);
                unsaved = null;
            } catch (e) { unsaved = mode; /* storage blocked: still switch for this page */ }
            showTheme(mode === 'light' || mode === 'dark' ? mode : deviceTheme(), true);
            return !unsaved;
        }
    };
    // <head> adds .preload to hold back transitions until the page has painted in its theme.
    function ready() { root.classList.remove('preload'); }
    if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(ready); });
    else setTimeout(ready, 50);
    // Fetch the next page while the pointer rests on its link, so moving between pages is quick.
    try {
        if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
            var sr = document.createElement('script');
            sr.type = 'speculationrules';
            sr.textContent = JSON.stringify({ prefetch: [{ where: { selector_matches: 'a[href$=".html"], a[href*=".html?"]' }, eagerness: 'moderate' }] });
            document.head.appendChild(sr);
        }
    } catch (e) { /* no speculation rules */ }

    var mount = document.getElementById('site-header');
    if (!mount) return;
    var page = mount.getAttribute('data-page');

    var ICONS = {
        list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(60 12 12)"/>',
        chart: '<path d="M6 3v6M6 15v6M18 3v6M18 15v6"/><rect x="3" y="9" width="6" height="6" rx="1.5"/><rect x="15" y="9" width="6" height="6" rx="1.5"/><path d="M9 12h6"/>',
        chev: '<path d="m6 9 6 6 6-6"/>',
        person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
        menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
        close: '<path d="M6 6l12 12M18 6 6 18"/>'
    };
    function ic(name, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; }
    var main = [
        { key: 'home', href: 'index.html', label: 'Watchlist', sub: 'Release order, with your progress', icon: 'list', also: ['movies', 'complete'] },
        { key: 'chrono', href: 'chronological.html', label: 'Story Order', sub: 'The order things happen in the story', icon: 'clock' }
    ];
    // Lists to watch from sit under Universes; every picture of the timelines sits under Maps.
    var groups = [
        { key: 'universes', label: 'Universes', icon: 'orbit', items: [
            { sec: 'New to the MCU' },
            { key: 'guide', href: 'watch-order.html', label: 'Watch Order Guide', sub: 'Where to start and what to watch next', color: 'var(--gold)' },
            { sec: 'Other universes' },
            { key: 'xmen', href: 'x-men.html', label: 'X-Men', sub: 'Fox films, animation, Legion & The Gifted', color: 'var(--u-xmen)' },
            { key: 'spider', href: 'spider-man.html', label: 'Spider-Man', sub: 'Tobey, Andrew, Tom, Miles, Venom & cartoons', color: 'var(--u-spider)' },
            { key: 'legacy', href: 'classic-marvel.html', label: 'Classic Marvel', sub: 'Fantastic Four, Blade, Daredevil & more', color: 'var(--u-legacy)', multi: true },
            { key: 'tv', href: 'marvel-tv.html', label: 'Marvel TV', sub: 'Agents of S.H.I.E.L.D., Agent Carter & more', color: 'var(--u-tv)', multi: true },
            { sec: 'How they meet' },
            { key: 'links', href: 'connections.html', label: 'MCU Connections', sub: 'What the MCU needs from other universes', color: 'var(--u-mcu)' }
        ] },
        { key: 'maps', label: 'Maps', icon: 'chart', wide: true, items: [
            { sec: 'The whole multiverse' },
            { key: 'mvmap', href: 'multiverse.html', label: 'Multiverse Map', sub: 'Every world circling the MCU', color: 'var(--hue-pink)' },
            { key: 'tree', href: 'multiverse-timeline.html', label: 'Multiverse Timeline', sub: 'Every universe as one map of lines', color: 'var(--hue-magenta)' },
            { sec: 'The MCU' },
            { key: 'mtimeline', href: 'mcu-timeline.html', label: 'MCU Timeline', sub: 'Story order as one line, with its branches', color: 'var(--u-mcu)' },
            { key: 'flowchart', href: 'flowchart.html', label: 'MCU Flowchart', sub: 'Release order: one route, the essentials, or all', color: 'var(--hue-amber)' },
            { sec: 'Other worlds' },
            { key: 'xtimeline', href: 'x-men-timeline.html', label: 'X-Men Timeline', sub: 'Two timelines by story year', color: 'var(--u-xmen)' },
            { key: 'sflow', href: 'spider-man-flowchart.html', label: 'Spider-Man Flowchart', sub: 'Five Spider-Man worlds and their crossovers', color: 'var(--u-spider)' },
            { key: 'tvtimeline', href: 'marvel-tv-timeline.html', label: 'Marvel TV Timeline', sub: 'The Defenders, ABC, Hulu and Freeform shows', color: 'var(--u-tv)' },
            { key: 'ctimeline', href: 'classic-marvel-timeline.html', label: 'Classic Marvel Timeline', sub: 'The films before the MCU and their comebacks', color: 'var(--u-legacy)' }
        ] },
        { key: 'me', label: 'Mine', icon: 'person', items: [
            { key: 'profile', href: 'profile.html', label: 'My Profile', sub: 'Your top 10, badges and watch history', color: 'var(--gold)' },
            { key: 'orders', href: 'my-orders.html', label: 'My Orders', sub: 'Watch orders you make and share', color: 'var(--hue-amber)' }
        ] }
    ];
    // site.js lists these pages in its search.
    window.MCU_NAV = { main: main, groups: groups };
    function isCur(l) { return !!l.key && l.key === page || (l.also || []).indexOf(page) !== -1; }
    function cur(l) { return isCur(l) ? ' aria-current="page"' : ''; }
    var nav = main.map(function (l) {
        return '<a class="nav-link" href="' + l.href + '"' + cur(l) + '>' + ic(l.icon) + l.label + '</a>';
    }).join('') + groups.map(function (g) {
        var active = g.items.some(isCur);
        return '<div class="nav-drop">' +
            '<button class="nav-link nav-drop-btn' + (active ? ' has-current' : '') + '" type="button" aria-expanded="false" aria-controls="drop-' + g.key + '">' +
                ic(g.icon) + g.label + ic('chev', 'chev') + '</button>' +
            '<div class="drop-panel' + (g.wide ? ' wide' : '') + '" id="drop-' + g.key + '">' +
                g.items.map(function (l) {
                    if (l.sec) return '<span class="drop-sec">' + l.sec + '</span>';
                    return '<a class="drop-link' + (l.multi ? ' multi' : '') + '" href="' + l.href + '"' + cur(l) + ' style="--u:' + l.color + '"><i aria-hidden="true"></i>' +
                        '<span><b>' + l.label + '</b><small>' + l.sub + '</small></span></a>';
                }).join('') +
            '</div></div>';
    }).join('');
    var SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
    var MOON = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
    // Two marks: Onyx + Red shows in the dark theme, Ruby Core in the light one (CSS picks by data-theme).
    var LOGO = '<svg class="brand-mark brand-mark-dark" viewBox="0 0 64 64" aria-hidden="true"><defs>' +
        '<linearGradient id="lgd-rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a8f"/><stop offset="1" stop-color="#e11d48"/></linearGradient></defs><g>' +
        '<path d="M32 4l24.2 14L32 32Z" fill="#4b4c58"/><path d="M56.2 18v28L32 32Z" fill="#2a2b35"/><path d="M56.2 46L32 60V32Z" fill="#1a1b22"/>' +
        '<path d="M32 60L7.8 46 32 32Z" fill="#121318"/><path d="M7.8 46V18L32 32Z" fill="#23242d"/><path d="M7.8 18L32 4v28Z" fill="#5d5e6b"/></g>' +
        '<path d="M32 4l24.2 14v28L32 60 7.8 46V18Z" fill="none" stroke="#f5525e" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M20 42V23l12 12 12-12v19" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M20 42V23l12 12 12-12v19" fill="none" stroke="url(#lgd-rg)" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<svg class="brand-mark brand-mark-light" viewBox="0 0 64 64" aria-hidden="true"><g><path d="M32 4l24.2 14L32 32Z" fill="#4b4c58"/><path d="M56.2 18v28L32 32Z" fill="#2a2b35"/>' +
        '<path d="M56.2 46L32 60V32Z" fill="#1a1b22"/><path d="M32 60L7.8 46 32 32Z" fill="#121318"/><path d="M7.8 46V18L32 32Z" fill="#23242d"/><path d="M7.8 18L32 4v28Z" fill="#5d5e6b"/>' +
        '</g><path d="M32 4l24.2 14v28L32 60 7.8 46V18Z" transform="translate(32 32) scale(.74) translate(-32 -32)" fill="none" stroke="#f5525e" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<g transform="translate(32 32) scale(.74) translate(-32 -32)"><path d="M32 4l24.2 14L32 32Z" fill="#fb7185"/><path d="M56.2 18v28L32 32Z" fill="#e11d48"/>' +
        '<path d="M56.2 46L32 60V32Z" fill="#9f1239"/><path d="M32 60L7.8 46 32 32Z" fill="#881337"/><path d="M7.8 46V18L32 32Z" fill="#be123c"/><path d="M7.8 18L32 4v28Z" fill="#fda4af"/>' +
        '</g><path d="M20 42V23l12 12 12-12v19" fill="none" stroke="#1a0006" stroke-opacity=".35" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M20 42V23l12 12 12-12v19" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    mount.outerHTML =
        '<header class="site-header">' +
            '<div class="site-header-inner">' +
                '<a class="brand" href="index.html" aria-label="MCU Watchlist home">' + LOGO +
                    '<span class="brand-text"><b>MCU <span>Watchlist</span></b></span></a>' +
                '<nav class="site-nav" id="site-nav" aria-label="Site">' + nav + '</nav>' +
                '<div class="head-tools">' +
                    '<button class="theme-btn" type="button" id="theme-btn"></button>' +
                    '<button class="theme-btn menu-toggle" type="button" id="menu-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">' + ic('menu') + '</button>' +
                '</div>' +
            '</div>' +
        '</header>';

    var header = document.querySelector('.site-header');
    var drops = Array.prototype.slice.call(document.querySelectorAll('.nav-drop'));
    function linksOf(d) { return Array.prototype.slice.call(d.querySelectorAll('.drop-link')); }
    function setDrop(d, open) {
        d.classList.toggle('open', open);
        // In the phone menu every list is open and its button is only a heading, out of the Tab order.
        var b = d.querySelector('.nav-drop-btn'), heading = !!small && small.matches;
        b.setAttribute('aria-expanded', String(open || heading));
        if (heading) b.setAttribute('tabindex', '-1'); else b.removeAttribute('tabindex');
    }
    function closeDrops(except) {
        drops.forEach(function (d) { if (d !== except) setDrop(d, false); });
    }
    /* A menu of links: the button opens it (↓ or ↑ also go to its first or last link); inside,
       ↑ ↓ Home End move between links, Escape closes it and goes back to the button, and moving
       focus anywhere else closes it. */
    drops.forEach(function (d) {
        var b = d.querySelector('.nav-drop-btn');
        b.addEventListener('click', function (e) {
            e.stopPropagation();
            var open = !d.classList.contains('open');
            closeDrops(d);
            setDrop(d, open);
        });
        b.addEventListener('keydown', function (e) {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            e.preventDefault();
            closeDrops(d);
            setDrop(d, true);
            var ls = linksOf(d);
            if (ls.length) ls[e.key === 'ArrowDown' ? 0 : ls.length - 1].focus();
        });
        d.addEventListener('keydown', function (e) {
            if (!d.classList.contains('open')) return;
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setDrop(d, false); b.focus(); return; }
            var ls = linksOf(d), i = ls.indexOf(document.activeElement);
            if (i === -1 && e.target !== b) return;
            var to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ls.length - 1 : null;
            if (to == null || e.target === b) return;
            e.preventDefault();
            ls[(to + ls.length) % ls.length].focus();
        });
        d.addEventListener('focusout', function (e) {
            if (e.relatedTarget && !d.contains(e.relatedTarget)) setDrop(d, false);
        });
    });
    var toggle = document.getElementById('menu-toggle');
    var navEl = document.getElementById('site-nav');
    var small = window.matchMedia ? window.matchMedia('(max-width: 900px)') : null;
    closeDrops(null);
    // Larger text (a browser setting) can make the links run into the name and the buttons. They get
    // a row of their own then. The widths compared don't depend on which way it is shown.
    function fitNav() {
        var inner = header.querySelector('.site-header-inner'), cs = window.getComputedStyle(inner);
        var room = inner.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        var need = header.querySelector('.brand').offsetWidth + header.querySelector('.head-tools').offsetWidth + 4 * (navEl.children.length - 1);
        Array.prototype.forEach.call(navEl.children, function (n) { need += n.offsetWidth; });
        var phone = !!(small && small.matches), two = !phone && need > room;
        // On a phone, a name too wide for its place (the web font hasn't loaded, and the one used
        // instead is wider) is set a little tighter, not cut.
        var name = header.querySelector('.brand-text');
        header.classList.remove('snug');
        if (phone && name.scrollWidth > name.clientWidth) header.classList.add('snug');
        if (two === header.classList.contains('two-rows')) return;
        header.classList.toggle('two-rows', two);
        // The lists' own bar sticks right under the header (app.js sets this too).
        root.style.setProperty('--header-h', (header.offsetHeight + 8) + 'px');
    }
    if (window.ResizeObserver) {
        // In the next frame: changing the header's size right here makes some browsers report an error.
        var queued = 0;
        var fit = new ResizeObserver(function () { if (!queued) queued = requestAnimationFrame(function () { queued = 0; fitNav(); }); });
        [header, header.querySelector('.brand'), header.querySelector('.head-tools')].concat(Array.prototype.slice.call(navEl.children)).forEach(function (n) { fit.observe(n); });
    }
    fitNav();
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitNav);
    function menuOpen() { return header.classList.contains('nav-open'); }
    // On a phone the menu covers the page: focus moves into it, Tab stays in it (with the close
    // button), Escape closes it, and focus goes back to the menu button.
    function setMenu(open, refocus) {
        var was = menuOpen();
        header.classList.toggle('nav-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        toggle.innerHTML = ic(open ? 'close' : 'menu');
        if (open && !was) {
            var first = navEl.querySelector('a, button');
            // Always from its top, where the focus goes. preventScroll: the page behind stays where it was.
            navEl.scrollTop = 0;
            if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 0);
        } else if (!open && was) {
            closeDrops(null);
            if (refocus) toggle.focus();
        }
    }
    toggle.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!menuOpen(), true); });
    header.addEventListener('keydown', function (e) {
        if (!menuOpen()) return;
        if (e.key === 'Escape') { e.preventDefault(); setMenu(false, true); return; }
        if (e.key !== 'Tab') return;
        var f = Array.prototype.filter.call(header.querySelectorAll('a[href], button'), function (n) { return n.offsetParent !== null && !n.disabled; });
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    // Leaving phone size closes the phone menu.
    if (small) {
        var wide = function () { closeDrops(null); if (!small.matches && menuOpen()) setMenu(false, false); };
        if (small.addEventListener) small.addEventListener('change', wide); else if (small.addListener) small.addListener(wide);
    }
    // Back to a page the browser kept as it was: the menu a link was picked from is closed, and
    // the theme may have changed since.
    window.addEventListener('pageshow', function (e) {
        if (!e.persisted) return;
        closeDrops(null); setMenu(false, false);
        if (root.getAttribute('data-theme') !== savedTheme()) showTheme(savedTheme(), false);
    });
    document.addEventListener('click', function (e) {
        if (!header.contains(e.target)) { closeDrops(null); setMenu(false, false); }
    });
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var openDrop = drops.filter(function (d) { return d.classList.contains('open'); })[0];
        if (openDrop && !openDrop.contains(document.activeElement)) closeDrops(null);
        if (menuOpen() && !header.contains(document.activeElement)) setMenu(false, false);
    });

    var btn = document.getElementById('theme-btn');
    function paintBtn() {
        var light = root.getAttribute('data-theme') === 'light';
        btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (light ? MOON : SUN) + '</svg>';
        btn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
        btn.title = btn.getAttribute('aria-label');
    }
    paintBtn();
    window.MCU_THEME.paint = paintBtn;
    // The button flips between light and dark; Settings can go back to following the device.
    btn.addEventListener('click', function () {
        var kept = window.MCU_THEME.set(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
        if (!kept && window.MCU_SITE) window.MCU_SITE.themeUnsaved();
    });

    // The few lines under each page title open from a small ⓘ button beside it.
    function infoButton() {
    var hero = document.querySelector('.hero');
    var heroP = hero && hero.querySelector('p');
    var heroH = hero && hero.querySelector('h1');
    if (heroP && heroH) {
        var tipId = 'page-about';
        heroP.id = tipId;
        heroP.classList.add('hero-tip');
        heroP.hidden = true;
        var ib = document.createElement('button');
        ib.type = 'button';
        ib.className = 'info-btn';
        ib.setAttribute('aria-label', 'About this page');
        ib.setAttribute('aria-expanded', 'false');
        ib.setAttribute('aria-controls', tipId);
        ib.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/></svg>';
        heroH.appendChild(ib);
        // A link in the page's note (to its own map) stays in sight as a small button.
        var links = heroP.querySelectorAll('a');
        if (links.length) {
            var lk = document.createElement('div');
            lk.className = 'hero-links';
            links.forEach(function (a) {
                a.classList.add('hero-link');
                a.textContent = a.textContent.replace(/\s*→\s*$/, '');
                lk.appendChild(a);
            });
            hero.appendChild(lk);
        }
        var close = function () { heroP.hidden = true; ib.setAttribute('aria-expanded', 'false'); };
        ib.addEventListener('click', function (e) {
            e.stopPropagation();
            var open = heroP.hidden;
            heroP.hidden = !open;
            ib.setAttribute('aria-expanded', String(open));
        });
        document.addEventListener('click', function (e) { if (!heroP.hidden && !heroP.contains(e.target)) close(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !heroP.hidden) { close(); ib.focus(); } });
    }
    }
    // nav.js runs at the top of <body>, before the page's own title exists.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', infoButton);
    else infoButton();

})();
