/*
 * MCU Watchlist Tracker — shared tracker logic.
 * A page declares its view with <main id="app" data-view="home|movies|complete|chrono">,
 * or data-view="universe" data-universe="xmen|spider|tv" for a related universe's own page.
 * Progress is shared by every view through localStorage keys `mcu-global-<id>-<dl|wt>`.
 */
(function () {
    'use strict';

    var TITLES = (window.MCU_TITLES || []).concat(window.MCU_EXTENDED || []);
    var UNIVERSES = window.MCU_UNIVERSES || { mcu: { label: 'MCU' } };
    TITLES.forEach(function (t) {
        if (!t.universe) t.universe = 'mcu';
        if (t.chrono == null) t.chrono = 0;
        // Other universes: "essential" means an MCU title needs it (see data-extended.js).
        if (t.universe !== 'mcu') t.main = t.link === 'needed';
    });
    function isMcu(t) { return t.universe === 'mcu'; }
    var UKEYS = Object.keys(UNIVERSES);
    // A "source" is the MCU itself or one section of another universe, e.g. "spider:raimi".
    function srcOf(t) { return isMcu(t) ? 'mcu' : t.universe + ':' + t.group; }
    var SOURCES = [];
    UKEYS.forEach(function (u) {
        if (u === 'mcu') { SOURCES.push('mcu'); return; }
        (UNIVERSES[u].groups || []).forEach(function (g) { SOURCES.push(u + ':' + g.key); });
    });
    function inMcuTimeline(t) { return isMcu(t) || !!(UNIVERSES[t.universe] || {}).sharedTimeline; }
    function linkLabel(t) { return t.link === 'needed' ? 'Needed for the MCU' : t.link === 'linked' ? 'MCU link' : ''; }
    var PHASES = window.MCU_PHASES || {};
    var ERAS = window.MCU_ERAS || {};
    var TYPES = window.MCU_TYPES || {};
    var app = document.getElementById('app');
    if (!app) return;

    /* ── Views ─────────────────────────────────────────────── */
    var VIEWS = {
        home: {
            name: 'Movies + Series',
            filter: function (t) { return isMcu(t) && (t.type === 'movie' || t.type === 'series'); },
            group: 'phase', order: 'release', typeFilters: false
        },
        movies: {
            name: 'Movies Only',
            filter: function (t) { return isMcu(t) && t.type === 'movie'; },
            group: 'phase', order: 'release', typeFilters: false
        },
        complete: {
            name: 'Completionist',
            filter: inSources,
            group: 'phase', order: 'release', typeFilters: true, picker: true
        },
        chrono: {
            name: 'Chronological',
            filter: inSources,
            group: 'era', order: 'chrono', typeFilters: true, picker: true
        }
    };
    var universeKey = app.dataset.view === 'universe' && UNIVERSES[app.dataset.universe] && app.dataset.universe !== 'mcu'
        ? app.dataset.universe : null;
    if (universeKey) {
        VIEWS['u-' + universeKey] = {
            name: UNIVERSES[universeKey].label,
            filter: function (t) { return t.universe === universeKey; },
            group: 'set', order: 'release', typeFilters: true
        };
    }
    var viewKey = universeKey ? 'u-' + universeKey : (VIEWS[app.dataset.view] ? app.dataset.view : 'home');
    var view = VIEWS[viewKey];
    // Which sources the Completionist and Chronological views show (set below, once storage
    // is ready), and whether titles from other universes with no MCU link are left out.
    var selected = ['mcu'];
    var linkedOnly = false;
    function inSources(t) {
        if (selected.indexOf(srcOf(t)) === -1) return false;
        return !(linkedOnly && !isMcu(t) && !t.link);
    }

    /* ── Storage (falls back to memory when localStorage is blocked) ── */
    // Once a write fails (storage blocked or full), everything switches to memory so that
    // reads and writes stay consistent, and the user is told once that marks won't be kept.
    var memory = null;
    var storageWarned = false;
    function useMemory() {
        if (memory) return;
        memory = {};
        try {
            for (var i = 0; i < window.localStorage.length; i++) {
                var k = window.localStorage.key(i);
                memory[k] = window.localStorage.getItem(k);
            }
        } catch (e) { /* storage unreadable: start empty */ }
        if (!storageWarned) {
            storageWarned = true;
            setTimeout(function () { toast('This browser is not saving your marks. They will be lost when you close the page.'); }, 0);
        }
    }
    var store = {
        get: function (k) {
            if (!memory) { try { return window.localStorage.getItem(k); } catch (e) { useMemory(); } }
            return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null;
        },
        set: function (k, v) {
            if (!memory) { try { window.localStorage.setItem(k, v); return; } catch (e) { useMemory(); } }
            memory[k] = String(v);
        },
        remove: function (k) {
            if (!memory) { try { window.localStorage.removeItem(k); return; } catch (e) { useMemory(); } }
            delete memory[k];
        },
        keys: function () {
            if (!memory) {
                try {
                    var out = [];
                    for (var i = 0; i < window.localStorage.length; i++) out.push(window.localStorage.key(i));
                    return out;
                } catch (e) { useMemory(); }
            }
            return Object.keys(memory);
        }
    };
    var PREFIX = 'mcu-global-';
    function key(id, type) { return PREFIX + id + '-' + type; }
    function isOn(id, type) { return store.get(key(id, type)) === 'true'; }
    function setOn(id, type, on) {
        // Only "true" is meaningful; remove the key otherwise so storage stays small.
        if (on) store.set(key(id, type), 'true'); else store.remove(key(id, type));
    }
    function uiGet(name, fallback) {
        try { var v = JSON.parse(store.get('mcu-ui-' + viewKey + '-' + name)); return v == null ? fallback : v; } catch (e) { return fallback; }
    }
    function uiSet(name, value) { store.set('mcu-ui-' + viewKey + '-' + name, JSON.stringify(value)); }

    var KNOWN = {};
    TITLES.forEach(function (t) { KNOWN[t.id] = true; });
    var LEGACY = window.MCU_LEGACY_IDS || {};

    // Copies a mark saved on an old combined id onto every title it stood for, without
    // touching a title that already has a value of its own (true or an old "false").
    function spreadLegacy(old, type, has, set) {
        (LEGACY[old] || []).forEach(function (id) { if (id !== old && !has(id, type)) set(id, type); });
    }

    // One-time migration (per browser) of ids that older page versions used for combined rows.
    (function migrate() {
        var FLAG = 'mcu-migrated-v2';
        if (store.get(FLAG)) return;
        Object.keys(LEGACY).forEach(function (old) {
            ['dl', 'wt'].forEach(function (type) {
                if (store.get(key(old, type)) === 'true') {
                    spreadLegacy(old, type,
                        function (id, ty) { return store.get(key(id, ty)) !== null; },
                        function (id, ty) { setOn(id, ty, true); });
                }
                if (!KNOWN[old]) store.remove(key(old, type));
            });
        });
        // Old versions saved unticked titles as "false"; the current version simply has no key.
        store.keys().forEach(function (k) { if (k && k.indexOf(PREFIX) === 0 && store.get(k) === 'false') store.remove(k); });
        store.set(FLAG, '1');
    })();

    /* ── Dates ─────────────────────────────────────────────── */
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var DAY = 86400000;
    function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function parseDate(s) {
        var p = String(s).split('-').map(Number);
        return { y: p[0], m: p[1] || null, d: p[2] || null, date: new Date(p[0], (p[1] || 1) - 1, p[2] || 1) };
    }
    // A partial date (YYYY-MM or YYYY) sorts at the end of its month or year.
    function sortTime(t) {
        var p = parseDate(t.date);
        if (p.d) return p.date.getTime();
        return (p.m ? new Date(p.y, p.m, 0) : new Date(p.y, 11, 31)).getTime();
    }
    function isReleased(t) {
        if (t.released === true) return true;
        var p = parseDate(t.date), now = today();
        if (p.d) return p.date <= now;
        // Partial date: only count it once the whole period is over.
        var end = p.m ? new Date(p.y, p.m, 0) : new Date(p.y, 11, 31);
        return end < now;
    }
    function daysUntil(t) { return Math.round((parseDate(t.date).date - today()) / DAY); }
    function fmtDate(t) {
        var p = parseDate(t.date);
        if (p.d) return MONTHS[p.m - 1] + ' ' + p.d + ', ' + p.y;
        if (p.m) return MONTHS[p.m - 1] + ' ' + p.y;
        return String(p.y);
    }
    function countdownText(t) {
        var p = parseDate(t.date);
        if (!p.d) return 'Coming ' + fmtDate(t);
        var n = daysUntil(t);
        if (n <= 0) return 'Out today';
        if (n === 1) return 'Tomorrow';
        if (n < 60) return 'In ' + n + ' days';
        return fmtDate(t);
    }

    /* ── Sources shown in the Completionist / Chronological ── */
    if (view.picker) {
        var saved = uiGet('sources', null);
        if (!Array.isArray(saved)) {
            // Older version saved whole universes ("xmen"): expand them to every section.
            var oldU = uiGet('universes', null);
            if (Array.isArray(oldU)) saved = SOURCES.filter(function (s) { return oldU.indexOf(s.split(':')[0]) !== -1; });
        }
        if (Array.isArray(saved)) {
            saved = SOURCES.filter(function (s) { return saved.indexOf(s) !== -1; });
            if (saved.length) selected = saved;
        }
        linkedOnly = !!uiGet('linkedOnly', false);
    }

    // Titles from other universes have no Marvel Studios phase. In the Completionist they sit
    // next to the MCU phase that was running when they came out ("Before the MCU" if earlier).
    var phaseStarts = [];
    TITLES.forEach(function (t) {
        if (!isMcu(t)) return;
        var st = sortTime(t);
        if (phaseStarts[t.phase] == null || st < phaseStarts[t.phase]) phaseStarts[t.phase] = st;
    });
    function phaseOf(t) {
        if (isMcu(t)) return t.phase;
        var st = sortTime(t), p = 0;
        phaseStarts.forEach(function (start, ph) { if (start != null && start <= st && ph > p) p = ph; });
        return p;
    }
    var BEFORE = { label: 'Pre-MCU', title: 'Before Iron Man (1992 – 2008)', saga: 'Before the MCU' };
    var SETS = {};
    if (universeKey) (UNIVERSES[universeKey].groups || []).forEach(function (g, i) { SETS[g.key] = { label: g.label, title: g.title, order: i }; });
    // Chronological view: MCU eras first (Marvel TV slots into them), then each section of
    // another universe in its own story order, since those stories don't share a timeline.
    var ERA_KEYS = Object.keys(ERAS);
    var USECTIONS = {};
    UKEYS.forEach(function (u, ui) {
        (UNIVERSES[u].groups || []).forEach(function (g, gi) {
            USECTIONS['u-' + u + '-' + g.key] = { label: UNIVERSES[u].label, title: g.title.replace(/ \(.*\)$/, '') + ' · story order', order: 100 + ui * 10 + gi };
        });
    });
    function chronoKey(t) { return inMcuTimeline(t) ? t.era : 'u-' + t.universe + '-' + t.group; }
    function chronoRank(t) { var k = chronoKey(t); return USECTIONS[k] ? USECTIONS[k].order : ERA_KEYS.indexOf(k); }

    /* ── Build list for this view ─────────────────────────── */
    var items = TITLES.filter(view.filter).slice();
    items.forEach(function (t) { t._phase = phaseOf(t); });
    function setOrder(t) { var st = SETS[t.group]; return st ? st.order : 99; }
    items.sort(view.order === 'chrono'
        ? function (a, b) { return (chronoRank(a) - chronoRank(b)) || (a.chrono - b.chrono) || (sortTime(a) - sortTime(b)); }
        : view.group === 'set'
            ? function (a, b) { return (setOrder(a) - setOrder(b)) || (sortTime(a) - sortTime(b)); }
            : function (a, b) { return (a._phase - b._phase) || (sortTime(a) - sortTime(b)) || (a.chrono - b.chrono); });
    items.forEach(function (t) { t._released = isReleased(t); });

    // One group per phase, era or set, in order of first appearance, even if the sort order
    // ever puts a title of an earlier group after a later one.
    var groups = [], groupByKey = {};
    items.forEach(function (t) {
        var gk = view.group === 'era' ? chronoKey(t) : view.group === 'set' ? t.group : t._phase;
        var g = groupByKey[gk];
        if (!g) {
            var meta = (view.group === 'era' ? (ERAS[gk] || USECTIONS[gk]) : view.group === 'set' ? SETS[gk] : (gk === 0 ? BEFORE : PHASES[gk])) ||
                { label: String(gk), title: '' };
            g = groupByKey[gk] = { key: gk, label: meta.label, title: meta.title, saga: meta.saga, order: meta.order, items: [] };
            groups.push(g);
        }
        g.items.push(t);
    });
    // A universe page lists its sections in the order data-extended.js gives them.
    if (view.group === 'set') groups.sort(function (a, b) { return (a.order == null ? 99 : a.order) - (b.order == null ? 99 : b.order); });
    var mixed = items.some(function (t) { return !isMcu(t); });

    /* ── Icons ─────────────────────────────────────────────── */
    var ICON = {
        dl: '<path d="M12 3v13M7 11l5 5 5-5"/><path d="M5 21h14"/>',
        wt: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
        chev: '<path d="m6 9 6 6 6-6"/>',
        play: '<polygon points="6 4 20 12 6 20 6 4"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
        download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
        upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
        share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
        trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
        star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
        eyeoff: '<path d="M17.9 17.9A10.4 10.4 0 0 1 12 20C5 20 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.6 18.6 0 0 1-2.2 3.2M1 1l22 22"/>',
        up: '<path d="m18 15-6-6-6 6"/>'
    };
    function svg(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[name] + '</svg>'; }
    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }
    function text(tag, cls, str) { var e = el(tag, cls); e.textContent = str; return e; }

    /* ── Render shell ─────────────────────────────────────── */
    var stats = el('section', 'stats');
    stats.setAttribute('aria-label', 'Progress');
    stats.innerHTML =
        '<div class="stat"><div class="stat-head"><span class="stat-label gold">' + (universeKey ? 'Needed for the MCU' : viewKey === 'movies' ? 'Essential movies' : mixed ? 'Essential & needed tie-ins' : 'Essential storyline') + '</span><span class="stat-value" id="pv-main"></span></div>' +
        '<div class="bar" role="progressbar" aria-label="Essential storyline progress" aria-valuemin="0" aria-valuemax="100" id="pb-main"><div class="bar-fill gold"></div></div><div class="stat-sub" id="ps-main"></div></div>' +
        '<div class="stat"><div class="stat-head"><span class="stat-label red">' + (viewKey === 'home' ? 'Everything in this list' : view.name + ' · Everything') + '</span><span class="stat-value" id="pv-all"></span></div>' +
        '<div class="bar" role="progressbar" aria-label="Overall progress" aria-valuemin="0" aria-valuemax="100" id="pb-all"><div class="bar-fill red"></div></div><div class="stat-sub" id="ps-all"></div></div>';

    var cards = el('section', 'cards');
    cards.innerHTML =
        '<div class="info-card next"><div class="ic">' + svg('play') + '</div><div class="txt"><div class="k">Up next</div><div class="v" id="next-title"></div><div class="s" id="next-sub"></div></div>' +
        '<button class="mini-btn primary" id="next-btn" type="button">' + svg('check') + 'Watched</button></div>' +
        '<div class="info-card countdown"><div class="ic">' + svg('clock') + '</div><div class="txt"><div class="k">Next release</div><div class="v" id="soon-title"></div><div class="s" id="soon-sub"></div></div></div>';

    var toolbar = el('div', 'toolbar');
    toolbar.setAttribute('role', 'search');
    toolbar.innerHTML =
        '<label class="search">' + svg('search') + '<span class="sr-only">Search titles</span>' +
        '<input id="q" type="search" placeholder="Search titles…  ( / )" autocomplete="off"></label>' +
        '<button class="chip" type="button" id="f-main" aria-pressed="false">' + svg('star') + (universeKey ? 'MCU links only' : 'Essential only') + '</button>' +
        '<button class="chip" type="button" id="f-hide" aria-pressed="false">' + svg('eyeoff') + 'Hide watched</button>' +
        '<div class="menu"><button class="chip" type="button" id="menu-btn" aria-haspopup="true" aria-expanded="false" aria-controls="menu-panel">' + svg('more') + '<span class="sr-only">More actions</span></button>' +
        '<div class="menu-panel" id="menu-panel" role="menu" hidden>' +
            '<button type="button" role="menuitem" data-act="export">' + svg('download') + 'Export backup</button>' +
            '<button type="button" role="menuitem" data-act="import">' + svg('upload') + 'Import backup (adds to current)</button>' +
            '<button type="button" role="menuitem" data-act="share">' + svg('share') + 'Copy progress summary</button>' +
            '<hr>' +
            '<button type="button" role="menuitem" class="danger" data-act="reset-wt">' + svg('trash') + 'Clear watched</button>' +
            '<button type="button" role="menuitem" class="danger" data-act="reset-all">' + svg('trash') + 'Reset everything</button>' +
        '</div></div>' +
        '<input type="file" id="import-file" accept="application/json,.json" hidden>';

    var typeBar = null;
    if (view.typeFilters) {
        typeBar = el('div', 'type-filters');
        typeBar.setAttribute('aria-label', 'Filter by format');
        var present = {};
        items.forEach(function (t) { present[t.type] = true; });
        Object.keys(TYPES).forEach(function (tk) {
            if (!present[tk]) return;
            var b = el('button', 'chip', '<span class="dot"></span>');
            b.type = 'button';
            b.dataset.ftype = tk;
            b.setAttribute('aria-pressed', 'false');
            b.style.color = 'var(--c-' + tk + ')';
            b.appendChild(document.createTextNode(TYPES[tk].label));
            typeBar.appendChild(b);
        });
        toolbar.appendChild(typeBar);
    }

    // Completionist / Chronological: pick the universes and sections to list with the MCU.
    var picker = null;
    if (view.picker && window.MCU_EXTENDED) picker = buildPicker();
    function sameSet(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) !== -1; }); }
    function applySources(next, linked) {
        next = SOURCES.filter(function (s) { return next.indexOf(s) !== -1; });
        if (!next.length) { toast('Keep at least one universe or section selected.'); return; }
        if (sameSet(next, selected) && linked === linkedOnly) return;
        uiSet('sources', next);
        uiSet('linkedOnly', linked);
        try { window.sessionStorage.setItem('mcu-scroll', String(window.scrollY)); } catch (e) { /* ignore */ }
        window.location.reload();
    }
    function buildPicker() {
        var box = el('section', 'source-picker');
        box.setAttribute('aria-label', 'Universes and sections to include');
        var PRESETS = [
            { label: 'MCU only', src: ['mcu'], linked: false },
            { label: 'Doomsday prep', src: ['mcu', 'xmen:fox'], linked: true, tip: 'MCU plus the X-Men films that lead into Avengers: Doomsday' },
            { label: 'Every Spider-Man', src: ['mcu', 'spider:raimi', 'spider:webb', 'spider:sony', 'spider:verse'], linked: false },
            { label: 'Everything', src: SOURCES.slice(), linked: false }
        ];
        var head = el('div', 'sp-head');
        head.appendChild(text('span', 'universe-label', 'Universes'));
        var presets = el('div', 'sp-presets');
        PRESETS.forEach(function (p) {
            var b = text('button', 'chip preset', p.label);
            b.type = 'button';
            if (p.tip) b.title = p.tip;
            b.setAttribute('aria-pressed', String(sameSet(p.src, selected) && p.linked === linkedOnly));
            b.addEventListener('click', function () { applySources(p.src, p.linked); });
            presets.appendChild(b);
        });
        head.appendChild(presets);
        box.appendChild(head);

        var grid = el('div', 'sp-grid');
        UKEYS.forEach(function (u) {
            var U = UNIVERSES[u];
            var keys = u === 'mcu' ? ['mcu'] : (U.groups || []).map(function (g) { return u + ':' + g.key; });
            var on = keys.filter(function (k) { return selected.indexOf(k) !== -1; });
            var row = el('div', 'sp-row');
            row.style.setProperty('--u', U.color || 'var(--gold)');
            var master = el('button', 'chip sp-uni', svg('check'));
            master.type = 'button';
            master.setAttribute('aria-pressed', on.length === keys.length ? 'true' : on.length ? 'mixed' : 'false');
            master.appendChild(document.createTextNode(U.label));
            master.title = on.length === keys.length ? 'Remove ' + U.label : 'Add all of ' + U.label;
            master.addEventListener('click', function () {
                var all = on.length === keys.length;
                var next = selected.filter(function (k) { return keys.indexOf(k) === -1; });
                if (!all) next = next.concat(keys);
                applySources(next, linkedOnly);
            });
            row.appendChild(master);
            if (u !== 'mcu') {
                (U.groups || []).forEach(function (g) {
                    var k = u + ':' + g.key;
                    var b = el('button', 'chip sp-sec', svg('check'));
                    b.type = 'button';
                    b.setAttribute('aria-pressed', String(selected.indexOf(k) !== -1));
                    b.appendChild(document.createTextNode(g.label));
                    b.title = g.title;
                    b.addEventListener('click', function () {
                        var i = selected.indexOf(k), next = selected.slice();
                        if (i === -1) next.push(k); else next.splice(i, 1);
                        applySources(next, linkedOnly);
                    });
                    row.appendChild(b);
                });
            }
            grid.appendChild(row);
        });
        box.appendChild(grid);

        var foot = el('div', 'sp-foot');
        var lk = el('button', 'chip sp-linked', svg('check'));
        lk.type = 'button';
        lk.setAttribute('aria-pressed', String(linkedOnly));
        lk.appendChild(document.createTextNode('Skip titles with no MCU link'));
        lk.title = 'Leaves out titles from other universes that nothing in the MCU depends on or refers to, like The New Mutants';
        lk.addEventListener('click', function () { applySources(selected, !linkedOnly); });
        foot.appendChild(lk);
        var more = el('a', 'sp-more', 'Which titles connect to the MCU? →');
        more.href = 'connections.html';
        foot.appendChild(more);
        box.appendChild(foot);
        return box;
    }

    var list = el('div', 'list');
    var empty = text('p', 'empty', 'No titles match your filters.');
    empty.hidden = true;

    var heroEnd = app.querySelector('.hero');
    var frag = document.createDocumentFragment();
    [stats, cards, picker, toolbar, list, empty].forEach(function (n) { if (n) frag.appendChild(n); });
    if (heroEnd && heroEnd.nextSibling) app.insertBefore(frag, heroEnd.nextSibling); else app.appendChild(frag);

    /* ── Render rows ─────────────────────────────────────── */
    var rowsById = {};
    var sections = [];
    var collapsed = uiGet('collapsed', {});
    var lastSaga = null;
    var n = 0;

    groups.forEach(function (g) {
        var saga = view.group === 'phase' ? g.saga : view.group === 'era' && USECTIONS[g.key] ? 'Other universes · their own story order' : null;
        if (saga && saga !== lastSaga) {
            var sg = el('div', 'section-saga');
            sg.appendChild(text('span', '', saga));
            list.appendChild(sg);
            lastSaga = saga;
            g.sagaEl = sg;
        }
        var sec = el('section', 'section');
        sec.dataset.group = g.key;
        if (collapsed[g.key]) sec.classList.add('collapsed');
        var head = el('div', 'section-head');
        var tog = el('button', 'section-toggle');
        tog.type = 'button';
        tog.setAttribute('aria-expanded', String(!collapsed[g.key]));
        tog.innerHTML = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true">' + ICON.chev + '</svg>';
        tog.appendChild(text('span', 'section-label', g.label));
        tog.appendChild(text('span', 'section-title', g.title));
        tog.appendChild(el('span', 'section-line'));
        var count = text('span', 'section-count', '');
        tog.appendChild(count);
        var all = el('button', 'mini-btn section-all', svg('check') + '<span class="lbl">Mark all</span>');
        all.type = 'button';
        head.appendChild(tog);
        head.appendChild(all);
        sec.appendChild(head);
        var rows = el('div', 'rows');
        sec.appendChild(rows);
        list.appendChild(sec);

        tog.addEventListener('click', function () {
            var isCollapsed = sec.classList.toggle('collapsed');
            tog.setAttribute('aria-expanded', String(!isCollapsed));
            if (isCollapsed) collapsed[g.key] = true; else delete collapsed[g.key];
            uiSet('collapsed', collapsed);
        });
        all.addEventListener('click', function () { toggleGroup(g); });

        g.items.forEach(function (t) {
            n += 1;
            var row = buildRow(t, n);
            rows.appendChild(row);
            rowsById[t.id] = row;
        });
        g.el = sec; g.countEl = count; g.allBtn = all;
        sections.push(g);
    });

    function buildRow(t, num) {
        var row = el('article', 'movie-row' + (t.main ? '' : ' is-optional'));
        row.dataset.id = t.id;
        row.dataset.type = t.type;
        row.appendChild(text('span', 'row-num', String(num).padStart(2, '0')));

        var body = el('div', 'row-body');
        var title = text('h3', 'row-title', t.title);
        body.appendChild(title);

        var meta = el('div', 'row-meta');
        meta.appendChild(text('span', 'badge type', (TYPES[t.type] || {}).label || t.type));
        if (!isMcu(t) && !universeKey) {
            var ub = text('span', 'badge universe', UNIVERSES[t.universe].label);
            ub.style.setProperty('--u', UNIVERSES[t.universe].color || 'var(--text-2)');
            meta.appendChild(ub);
        }
        if (isMcu(t)) meta.appendChild(t.main ? text('span', 'badge key', 'Essential') : text('span', 'badge opt', 'Optional'));
        else if (t.link) meta.appendChild(text('span', 'badge ' + (t.link === 'needed' ? 'key' : 'link'), linkLabel(t)));
        if (!t._released) meta.appendChild(text('span', 'badge soon', countdownText(t)));
        else if (parseDate(t.date).d && -daysUntil(t) <= 45) meta.appendChild(text('span', 'badge new', 'New'));
        meta.appendChild(text('span', 'when', fmtDate(t)));
        if (viewKey === 'chrono') {
            if (t.setIn) { meta.appendChild(el('span', 'sep')); meta.appendChild(text('span', 'set', 'Set: ' + t.setIn)); }
            if (isMcu(t)) { meta.appendChild(el('span', 'sep')); meta.appendChild(text('span', 'phase', 'Phase ' + t.phase)); }
        }
        body.appendChild(meta);
        if (t.note) body.appendChild(text('p', 'row-note', t.note));
        if (t.why) body.appendChild(text('p', 'row-note why' + (t.link ? ' linked' : ''), t.why));
        row.appendChild(body);

        var actions = el('div', 'row-actions');
        [['dl', 'Downloaded'], ['wt', 'Watched']].forEach(function (a) {
            var b = el('button', 'action-btn', svg(a[0]));
            b.type = 'button';
            b.dataset.type = a[0];
            if (!t._released) {
                b.disabled = true;
                b.dataset.tip = 'Not released yet';
                b.setAttribute('aria-label', a[1] + ': ' + t.title + ' (not released yet)');
            } else {
                b.dataset.tip = a[1];
                b.setAttribute('aria-label', a[1] + ': ' + t.title);
            }
            b.addEventListener('click', function () {
                var on = b.getAttribute('aria-pressed') !== 'true';
                setOn(t.id, a[0], on);
                refresh();
            });
            actions.appendChild(b);
        });
        row.appendChild(actions);
        return row;
    }

    /* ── State → DOM ──────────────────────────────────────── */
    var filters = {
        q: '',
        main: !!uiGet('main', false),
        hide: !!uiGet('hide', false),
        types: uiGet('types', [])
    };
    if (!Array.isArray(filters.types)) filters.types = [];

    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
    items.forEach(function (t) { t._q = norm(t.title + ' ' + (TYPES[t.type] || {}).label + ' ' + t.date.slice(0, 4)); });

    function visible(t) {
        if (filters.main && !(universeKey ? t.link : t.main)) return false;
        if (filters.hide && isOn(t.id, 'wt')) return false;
        if (filters.types.length && filters.types.indexOf(t.type) === -1) return false;
        if (filters.q) {
            var words = norm(filters.q).split(' ');
            for (var i = 0; i < words.length; i++) if (t._q.indexOf(words[i]) === -1) return false;
        }
        return true;
    }

    function setBar(id, pct) {
        var bar = document.getElementById(id);
        bar.firstChild.style.width = pct + '%';
        bar.setAttribute('aria-valuenow', String(Math.round(pct)));
    }
    function pct(a, b) { return b ? (a / b) * 100 : 0; }

    var nextItem = null;

    function refresh() {
        var mainTotal = 0, mainDone = 0, allTotal = 0, allDone = 0, upcoming = 0, downloaded = 0, mainUpcoming = 0, unwatched = 0;
        nextItem = null;

        items.forEach(function (t) {
            var wt = isOn(t.id, 'wt'), dl = isOn(t.id, 'dl');
            var row = rowsById[t.id];
            row.classList.toggle('is-watched', wt && t._released);
            row.querySelector('[data-type="wt"]').setAttribute('aria-pressed', String(wt && t._released));
            row.querySelector('[data-type="dl"]').setAttribute('aria-pressed', String(dl && t._released));
            row.classList.remove('is-next');
            if (!t._released) { upcoming++; if (t.main) mainUpcoming++; return; }
            allTotal++; if (wt) allDone++; if (dl) downloaded++;
            if (t.main) { mainTotal++; if (wt) mainDone++; }
            if (!wt) { unwatched++; if (!nextItem && visible(t)) nextItem = t; }
        });

        document.getElementById('pv-main').innerHTML = '<strong>' + mainDone + '</strong> / ' + mainTotal;
        document.getElementById('pv-all').innerHTML = '<strong>' + allDone + '</strong> / ' + allTotal;
        setBar('pb-main', pct(mainDone, mainTotal));
        setBar('pb-all', pct(allDone, allTotal));
        document.getElementById('ps-main').textContent = Math.round(pct(mainDone, mainTotal)) + '% complete' +
            (mainUpcoming ? ' · ' + mainUpcoming + ' essential still to be released' : '');
        document.getElementById('ps-all').textContent = Math.round(pct(allDone, allTotal)) + '% complete · ' + downloaded + ' downloaded' +
            (upcoming ? ' · ' + upcoming + ' upcoming not counted' : '');

        // Up next
        var nt = document.getElementById('next-title'), ns = document.getElementById('next-sub'), nb = document.getElementById('next-btn');
        if (nextItem) {
            nt.textContent = nextItem.title;
            ns.textContent = (TYPES[nextItem.type] || {}).label + ' · ' + fmtDate(nextItem) + (isMcu(nextItem) ? (nextItem.main ? ' · Essential' : ' · Optional') : (universeKey ? '' : ' · ' + UNIVERSES[nextItem.universe].label) + (nextItem.link ? ' · ' + linkLabel(nextItem) : ''));
            nb.hidden = false;
            rowsById[nextItem.id].classList.add('is-next');
        } else if (unwatched) {
            nt.textContent = 'Nothing here matches your filters';
            ns.textContent = unwatched + ' unwatched title' + (unwatched === 1 ? '' : 's') + ' hidden by search or filters.';
            nb.hidden = true;
        } else {
            nt.textContent = allTotal ? 'All caught up!' : '—';
            ns.textContent = allTotal ? 'You have watched everything released in this list.' : '';
            nb.hidden = true;
        }

        // Sections
        sections.forEach(function (g) {
            var total = 0, done = 0, shown = 0;
            g.items.forEach(function (t) {
                var show = visible(t);
                rowsById[t.id].hidden = !show;
                if (show) shown++;
                if (t._released) { total++; if (isOn(t.id, 'wt')) done++; }
            });
            g.el.hidden = shown === 0;
            g.countEl.textContent = total ? done + ' / ' + total : 'Upcoming';
            var complete = total > 0 && done === total;
            g.el.classList.toggle('done', complete);
            g.allBtn.disabled = total === 0;
            var shownRel = g.items.filter(function (t) { return t._released && visible(t); });
            var shownDone = shownRel.length > 0 && shownRel.every(function (t) { return isOn(t.id, 'wt'); });
            if (!shownRel.length) shownDone = complete;
            complete = shownDone;
            g.allBtn.querySelector('.lbl').textContent = complete ? 'Unmark all' : 'Mark all';
            g.allBtn.setAttribute('aria-label', (complete ? 'Unmark all in ' : 'Mark all watched in ') + g.label + ' ' + g.title);
        });
        // Saga dividers follow their first section's visibility.
        sections.forEach(function (g, i) {
            if (!g.sagaEl) return;
            var any = false;
            for (var j = i; j < sections.length && (j === i || !sections[j].sagaEl); j++) if (!sections[j].el.hidden) any = true;
            g.sagaEl.hidden = !any;
        });
        empty.hidden = sections.some(function (g) { return !g.el.hidden; });

        var foot = document.getElementById('total-count');
        if (foot) foot.textContent = String(items.length);
        countdown();
    }

    // Marks (or unmarks) only the released titles currently shown in the section, so the
    // search and filters are respected. The toast offers an Undo.
    function toggleGroup(g) {
        var rel = g.items.filter(function (t) { return t._released; });
        var shown = rel.filter(visible);
        var filtered = shown.length < rel.length;
        var target = shown.length ? shown : rel;
        var allDone = target.every(function (t) { return isOn(t.id, 'wt'); });
        var gName = view.group === 'set' ? g.title.replace(/ \(.*\)$/, '') : USECTIONS[g.key] ? g.title.replace(/ · story order$/, '') : g.key === 0 ? 'Before the MCU' : g.label;
        if (allDone && !window.confirm('Unmark ' + target.length + ' title' + (target.length === 1 ? '' : 's') + ' in ' + gName + ' as unwatched?')) return;
        var before = target.map(function (t) { return [t.id, isOn(t.id, 'wt')]; });
        target.forEach(function (t) { setOn(t.id, 'wt', !allDone); });
        refresh();
        var what = target.length + ' title' + (target.length === 1 ? '' : 's') + (filtered ? ' shown' : '') + ' in ' + gName;
        toast((allDone ? 'Unmarked ' : 'Marked ') + what, 'Undo', function () {
            before.forEach(function (b) { setOn(b[0], 'wt', b[1]); });
            refresh();
            toast('Undone');
        });
    }

    /* ── Next release countdown (titles in this view) ─────── */
    function countdown() {
        var future = items.filter(function (t) { return !t._released; })
            .sort(function (a, b) { return sortTime(a) - sortTime(b); });
        var st = document.getElementById('soon-title'), ss = document.getElementById('soon-sub');
        if (!future.length) { st.textContent = 'Nothing announced'; ss.textContent = 'Every listed title is out.'; return; }
        var f = future[0];
        st.textContent = f.title;
        var d = parseDate(f.date).d ? daysUntil(f) : null;
        ss.textContent = fmtDate(f) + (d != null ? (d <= 0 ? ' · Out today!' : d === 1 ? ' · Tomorrow!' : ' · in ' + d + ' days') : '');
    }

    // Release state and countdowns are worked out for the day the page was opened. If the
    // page stays open past midnight, reload it so new releases unlock and countdowns move.
    var loadedDay = today().getTime();
    function checkDay() { if (today().getTime() !== loadedDay) window.location.reload(); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) checkDay(); });
    setInterval(checkDay, 60000);

    /* ── Controls ─────────────────────────────────────────── */
    var q = document.getElementById('q');
    var fMain = document.getElementById('f-main');
    var fHide = document.getElementById('f-hide');
    fMain.setAttribute('aria-pressed', String(filters.main));
    fHide.setAttribute('aria-pressed', String(filters.hide));

    var qTimer;
    q.addEventListener('input', function () {
        clearTimeout(qTimer);
        qTimer = setTimeout(function () { filters.q = q.value.trim(); refresh(); }, 80);
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { q.value = ''; filters.q = ''; refresh(); q.blur(); } });
    document.addEventListener('keydown', function (e) {
        if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    });
    fMain.addEventListener('click', function () {
        filters.main = !filters.main; fMain.setAttribute('aria-pressed', String(filters.main)); uiSet('main', filters.main); refresh();
    });
    fHide.addEventListener('click', function () {
        filters.hide = !filters.hide; fHide.setAttribute('aria-pressed', String(filters.hide)); uiSet('hide', filters.hide); refresh();
    });
    if (typeBar) {
        typeBar.querySelectorAll('[data-ftype]').forEach(function (b) {
            b.setAttribute('aria-pressed', String(filters.types.indexOf(b.dataset.ftype) !== -1));
            b.addEventListener('click', function () {
                var tk = b.dataset.ftype, i = filters.types.indexOf(tk);
                if (i === -1) filters.types.push(tk); else filters.types.splice(i, 1);
                b.setAttribute('aria-pressed', String(i === -1));
                uiSet('types', filters.types);
                refresh();
            });
        });
    }

    document.getElementById('next-btn').addEventListener('click', function () {
        if (!nextItem) return;
        var t = nextItem;
        setOn(t.id, 'wt', true);
        refresh();
        toast('Marked “' + t.title + '” as watched');
    });
    document.getElementById('next-title').addEventListener('click', function () {
        if (!nextItem) return;
        var row = rowsById[nextItem.id], sec = row.closest('.section');
        if (sec.classList.contains('collapsed')) sec.querySelector('.section-toggle').click();
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash');
    });
    document.getElementById('next-title').style.cursor = 'pointer';
    document.getElementById('next-title').title = 'Jump to this title';

    // Menu
    var menuBtn = document.getElementById('menu-btn'), panel = document.getElementById('menu-panel');
    function closeMenu() { panel.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
    menuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = panel.hidden;
        panel.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        if (open) panel.querySelector('button').focus();
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { closeMenu(); menuBtn.focus(); } });
    panel.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-act]');
        if (!b) return;
        closeMenu();
        ACTIONS[b.dataset.act]();
    });

    function progressKeys() { return store.keys().filter(function (k) { return k && k.indexOf(PREFIX) === 0; }); }

    var ACTIONS = {
        export: function () {
            var data = {};
            progressKeys().forEach(function (k) { if (store.get(k) === 'true') data[k.slice(PREFIX.length)] = true; });
            var payload = { app: 'mcu-watchlist-tracker', version: 2, exported: new Date().toISOString(), progress: data };
            var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'mcu-watchlist-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
            toast('Backup downloaded (' + Object.keys(data).length + ' marks)');
        },
        import: function () { document.getElementById('import-file').click(); },
        share: function () {
            var all = items.filter(function (t) { return t._released; }), w = all.filter(function (t) { return isOn(t.id, 'wt'); }).length;
            var main = all.filter(function (t) { return t.main; }), mw = main.filter(function (t) { return isOn(t.id, 'wt'); }).length;
            var msg = 'MCU Watchlist (' + view.name + '): ' + w + '/' + all.length + ' titles watched (' + Math.round(pct(w, all.length)) + '%), essential ' +
                mw + '/' + main.length + '.';
            copy(msg).then(function () { toast('Copied: ' + msg); }, function () { window.prompt('Copy your summary:', msg); });
        },
        'reset-wt': function () {
            if (!window.confirm('Clear every “watched” mark? Downloads are kept. This affects all views.')) return;
            progressKeys().forEach(function (k) { if (/-wt$/.test(k)) store.remove(k); });
            refresh(); toast('Watched marks cleared');
        },
        'reset-all': function () {
            if (!window.confirm('Reset ALL progress (watched and downloaded) in every view? Consider exporting a backup first.')) return;
            progressKeys().forEach(function (k) { store.remove(k); });
            refresh(); toast('All progress reset');
        }
    };

    document.getElementById('import-file').addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
            try {
                var json = JSON.parse(reader.result);
                var prog = json && typeof json === 'object' ? (json.progress || json) : null;
                if (!prog || typeof prog !== 'object' || Array.isArray(prog)) throw new Error('bad');
                // Backups from before version 2 use the old combined ids.
                var old = !(json && json.app === 'mcu-watchlist-tracker' && json.version >= 2);
                var marks = {}, entries = 0;
                Object.keys(prog).forEach(function (k) {
                    var m = /^(?:mcu-global-)?(.+)-(dl|wt)$/.exec(k);
                    if (!m) return;
                    entries++;
                    if (prog[k] === true || prog[k] === 'true') marks[m[1] + '|' + m[2]] = [m[1], m[2]];
                });
                if (!entries) throw new Error('bad');
                var count = 0;
                function add(id, type) { if (KNOWN[id] && !isOn(id, type)) { setOn(id, type, true); count++; } }
                Object.keys(marks).forEach(function (mk) {
                    var id = marks[mk][0], type = marks[mk][1];
                    add(id, type);
                    if (old) spreadLegacy(id, type, function (i, ty) { return !!marks[i + '|' + ty]; }, add);
                });
                refresh();
                toast(count ? 'Added ' + count + ' mark' + (count === 1 ? '' : 's') + ' from the backup' : 'Nothing new in that backup: every mark is already here.');
            } catch (err) {
                toast('That file is not a valid MCU Watchlist backup.');
            }
        };
        reader.onerror = function () { toast('Could not read that file.'); };
        reader.readAsText(file);
    });

    function copy(str) {
        if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(str);
        return new Promise(function (resolve, reject) {
            var ta = document.createElement('textarea');
            ta.value = str; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            var ok = false;
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            ta.remove();
            if (ok) resolve(); else reject();
        });
    }

    /* ── Toast, back-to-top, header offset ────────────────── */
    var toastEl = el('div', 'toast');
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
    var toastTimer;
    function toast(msg, actionLabel, onAction) {
        toastEl.textContent = msg;
        if (actionLabel) {
            var b = el('button', 'toast-action');
            b.type = 'button';
            b.textContent = actionLabel;
            b.addEventListener('click', function () {
                toastEl.classList.remove('show');
                onAction();
            });
            toastEl.appendChild(b);
        }
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, actionLabel ? 6000 : 2600);
    }

    var topBtn = el('button', 'to-top', svg('up'));
    topBtn.type = 'button';
    topBtn.setAttribute('aria-label', 'Back to top');
    topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(topBtn);
    window.addEventListener('scroll', function () { topBtn.classList.toggle('show', window.scrollY > 700); }, { passive: true });

    function headerOffset() {
        var h = document.querySelector('.site-header');
        if (h) document.documentElement.style.setProperty('--header-h', (h.offsetHeight + 8) + 'px');
    }
    headerOffset();
    window.addEventListener('resize', headerOffset);

    // Keep several open tabs/pages in sync.
    window.addEventListener('storage', function (e) {
        if (!e.key || e.key.indexOf(PREFIX) === 0) refresh();
    });

    refresh();

    // After a picker change reloads the page, come back to the same spot.
    try {
        var y = window.sessionStorage.getItem('mcu-scroll');
        if (y != null) {
            window.sessionStorage.removeItem('mcu-scroll');
            window.scrollTo({ top: Number(y) || 0, behavior: 'instant' });
        }
    } catch (e) { /* ignore */ }
})();
