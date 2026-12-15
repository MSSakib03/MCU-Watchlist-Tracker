/*
 * MCU Watchlist Tracker — shared tracker logic.
 * A page declares its view with <main id="app" data-view="home|chrono">: the Watchlist (release
 * order) or the Timeline (story order). Both show the sources picked in the "Showing" menu
 * (saved once for both, under `mcu-sources`). data-view="universe" data-universe="xmen|..."
 * is a related universe's own page.
 * Progress is shared by every view through localStorage keys `mcu-global-<id>-<dl|wt|sk>` (downloaded, watched, skipped).
 * A link ending in #share=… shows someone else's watched marks instead, read-only (see "Share links").
 * A link ending in #t=<id> opens the list at that title (the site search uses it).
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
    // A "source" is one part of the MCU (films, Disney+ series, Defenders Saga, animation,
    // One-Shots & specials) or one section of another universe, e.g. "spider:raimi".
    var MCU_PARTS = [
        { key: 'film', label: 'Films', types: ['movie'] },
        { key: 'series', label: 'Disney+ series', types: ['series'], tip: 'Live-action series, including Daredevil: Born Again' },
        { key: 'defenders', label: 'Defenders Saga', types: ['defenders'], tip: 'The Netflix shows (2015 – 2019). Marvel counts them in the MCU, and Daredevil: Born Again continues them.' },
        { key: 'animation', label: 'Animation', types: ['animation'], tip: 'Animated series set in the main MCU timeline, like I Am Groot and Eyes of Wakanda' },
        { key: 'worlds', label: 'What If & other worlds', types: [], tip: 'What If...?, Marvel Zombies and Your Friendly Neighborhood Spider-Man: Marvel Studios animation set in other universes. Watch any time.' },
        { key: 'extras', label: 'One-Shots & specials', types: ['short', 'special'] }
    ];
    var PART_OF = {};
    MCU_PARTS.forEach(function (p) { p.types.forEach(function (ty) { PART_OF[ty] = p.key; }); });
    // MCU titles set in another universe (era "alt") have a part of their own.
    function srcOf(t) {
        if (!isMcu(t)) return t.universe + ':' + t.group;
        return t.era === 'alt' ? 'mcu:worlds' : 'mcu:' + (PART_OF[t.type] || 'film');
    }
    var MCU_ALL = MCU_PARTS.map(function (p) { return 'mcu:' + p.key; });
    var SOURCES = MCU_ALL.slice();
    UKEYS.forEach(function (u) {
        if (u === 'mcu') return;
        (UNIVERSES[u].groups || []).forEach(function (g) { SOURCES.push(u + ':' + g.key); });
    });
    function uniSources(u) { return u === 'mcu' ? MCU_ALL.slice() : (UNIVERSES[u].groups || []).map(function (g) { return u + ':' + g.key; }); }
    var PRESETS = [
        { key: 'movies', label: 'Movies only', src: ['mcu:film'], tip: 'Every MCU film, nothing else' },
        { key: 'main', label: 'Movies + Series', src: ['mcu:film', 'mcu:series'], tip: 'MCU films and live-action Disney+ series' },
        { key: 'complete', label: 'Complete MCU', src: MCU_ALL, tip: 'Everything Marvel counts in the MCU, with the Defenders Saga, animation and specials' },
        { key: 'doomsday', label: 'Doomsday prep', src: ['mcu:film', 'mcu:series', 'xmen:fox'], linked: true, tip: 'Films and series, plus the X-Men films that lead into Avengers: Doomsday' },
        { key: 'spider', label: 'Every Spider-Man', src: ['mcu:film'].concat(uniSources('spider')), tip: 'MCU films plus every other Spider-Man world' },
        { key: 'all', label: 'Everything', src: SOURCES, tip: 'The MCU and every other universe here' }
    ];
    var PRESET_BY = {};
    PRESETS.forEach(function (p) { PRESET_BY[p.key] = p; });
    function inMcuTimeline(t) { return isMcu(t) || !!(UNIVERSES[t.universe] || {}).sharedTimeline; }
    function linkLabel(t) { return t.link === 'needed' ? 'Needed for the MCU' : t.link === 'linked' ? 'MCU link' : ''; }
    var PHASES = window.MCU_PHASES || {};
    var ERAS = window.MCU_ERAS || {};
    var TYPES = window.MCU_TYPES || {};
    var app = document.getElementById('app');
    if (!app) return;

    /* ── Views ─────────────────────────────────────────────── */
    var VIEWS = {
        home: { name: 'Watchlist', filter: inSources, group: 'phase', order: 'release', picker: true },
        chrono: { name: 'Story Order', filter: inSources, group: 'era', order: 'chrono', picker: true }
    };
    // Pages from older versions of the site.
    VIEWS.movies = VIEWS.complete = VIEWS.home;
    var universeKey = app.dataset.view === 'universe' && UNIVERSES[app.dataset.universe] && app.dataset.universe !== 'mcu'
        ? app.dataset.universe : null;
    if (universeKey) {
        VIEWS['u-' + universeKey] = {
            name: UNIVERSES[universeKey].label,
            filter: function (t) { return t.universe === universeKey; },
            group: 'set', order: 'release'
        };
    }
    var viewKey = universeKey ? 'u-' + universeKey : app.dataset.view === 'chrono' ? 'chrono' : 'home';
    var view = VIEWS[viewKey];
    // Which sources the Watchlist and Timeline show (set below, once storage is ready), and
    // whether titles from other universes with no MCU link are left out.
    var selected = PRESET_BY.main.src.slice();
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
    function storeOn(id, type, on) {
        // Only "true" is meaningful; remove the key otherwise so storage stays small.
        if (on) store.set(key(id, type), 'true'); else store.remove(key(id, type));
    }
    function isOn(id, type) {
        if (shared) return type === 'wt' && !!shared[id];
        return store.get(key(id, type)) === 'true';
    }
    function setOn(id, type, on) {
        if (shared) { toast('These are someone else’s marks. Go back to yours to make changes.'); return; }
        storeOn(id, type, on);
    }

    /* ── Share links ───────────────────────────────────────── */
    // #share=1.<bits>[.<id~id>]: one bit per title in MCU_SHARE_ORDER (base64url), then any
    // watched id that isn't in that list yet. Only watched marks are shared.
    var SHARE_ORDER = window.MCU_SHARE_ORDER || [];
    function encodeShare(ids) {
        var pos = {}, bytes = [], extra = [];
        SHARE_ORDER.forEach(function (id, i) { pos[id] = i; });
        ids.forEach(function (id) {
            if (pos[id] == null) { extra.push(id); return; }
            var i = pos[id];
            while (bytes.length <= (i >> 3)) bytes.push(0);
            bytes[i >> 3] |= 1 << (i & 7);
        });
        var b64 = btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return '1.' + b64 + (extra.length ? '.' + extra.join('~') : '');
    }
    function decodeShare(str) {
        var m = /^1\.([A-Za-z0-9_-]*)(?:\.([a-z0-9_~]+))?$/.exec(str || '');
        if (!m) return null;
        var out = {}, bin;
        try { bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { return null; }
        for (var i = 0; i < bin.length * 8 && i < SHARE_ORDER.length; i++) {
            if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) out[SHARE_ORDER[i]] = true;
        }
        (m[2] || '').split('~').forEach(function (id) { if (id) out[id] = true; });
        return out;
    }
    var shared = null, shareBroken = false;
    (function () {
        var m = /^#share=([^&]*)/.exec(window.location.hash);
        if (!m) return;
        shared = decodeShare(decodeURIComponent(m[1]));
        if (!shared) shareBroken = true;
    })();
    // Opening a share link in a tab that already shows the Watchlist only changes the hash.
    window.addEventListener('hashchange', function () {
        if (/^#share=/.test(window.location.hash) || shared || shareBroken) window.location.reload();
    });
    function leaveShared() {
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* ignore */ }
        window.location.reload();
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
                        function (id, ty) { storeOn(id, ty, true); });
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
    /* ── Running times (data-runtime.js) ─────────────────────── */
    var RUNTIME = window.MCU_RUNTIME || {};
    function runtimeOf(t) {
        var v = RUNTIME[t.id];
        if (v == null) return null;
        return { min: Number(String(v).replace('~', '')) || 0, approx: String(v).charAt(0) === '~' };
    }
    // 126 → "2h 6m"; long totals drop the minutes: 6230 → "104h".
    function fmtMin(min) {
        min = Math.round(min);
        if (min < 60) return min + 'm';
        var h = Math.floor(min / 60), m = min % 60;
        if (h >= 20) return Math.round(min / 60) + 'h';
        return h + 'h' + (m ? ' ' + m + 'm' : '');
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

    /* ── Sources shown in the Watchlist and Timeline ───────── */
    // Saved once for both pages as { src: [...], linked: bool }.
    var SRC_KEY = 'mcu-sources';
    var firstRun = false;
    function cleanSources(list) { return SOURCES.filter(function (s) { return list.indexOf(s) !== -1; }); }
    function readJSON(k) { try { return JSON.parse(store.get(k)); } catch (e) { return null; } }
    function saveSources(src, linked) { store.set(SRC_KEY, JSON.stringify({ v: 2, src: src, linked: !!linked })); }
    if (view.picker) {
        var savedSrc = readJSON(SRC_KEY);
        if (!savedSrc || !Array.isArray(savedSrc.src)) {
            // Older versions saved a picker per page, where "mcu" meant the whole MCU, and before
            // that only whole universes. Carry the Completionist's (or Timeline's) choice over.
            savedSrc = null;
            ['complete', 'chrono'].some(function (v) {
                var list = readJSON('mcu-ui-' + v + '-sources'), uni = readJSON('mcu-ui-' + v + '-universes');
                if (!Array.isArray(list) && Array.isArray(uni)) list = SOURCES.filter(function (s) { return uni.indexOf(s.split(':')[0]) !== -1 || (s.indexOf('mcu:') === 0 && uni.indexOf('mcu') !== -1); });
                if (!Array.isArray(list)) return false;
                if (list.indexOf('mcu') !== -1) list = list.concat(MCU_ALL);
                if (list.indexOf('mcu:animation') !== -1) list = list.concat('mcu:worlds');
                savedSrc = { src: cleanSources(list), linked: !!readJSON('mcu-ui-' + v + '-linkedOnly') };
                return true;
            });
            if (savedSrc && savedSrc.src.length) saveSources(savedSrc.src, savedSrc.linked);
            else { savedSrc = null; firstRun = true; }
        }
        // Version 1 kept What If, Marvel Zombies and Your Friendly Neighborhood Spider-Man
        // under Animation. Whoever showed Animation keeps seeing them.
        if (savedSrc && !savedSrc.v && savedSrc.src.indexOf('mcu:animation') !== -1 && savedSrc.src.indexOf('mcu:worlds') === -1) {
            savedSrc.src = savedSrc.src.concat('mcu:worlds');
            saveSources(cleanSources(savedSrc.src), savedSrc.linked);
        }
        if (savedSrc) {
            var cleaned = cleanSources(savedSrc.src);
            if (cleaned.length) selected = cleaned;
            linkedOnly = !!savedSrc.linked;
        }
        // A link like index.html?show=movies opens a preset (the old Movies Only and
        // Completionist pages send people here this way).
        var m = /[?&]show=([a-z]+)/.exec(window.location.search);
        if (m && PRESET_BY[m[1]]) {
            selected = cleanSources(PRESET_BY[m[1]].src);
            linkedOnly = !!PRESET_BY[m[1]].linked;
            saveSources(selected, linkedOnly);
            firstRun = false;
            try { window.history.replaceState(null, '', window.location.pathname + window.location.hash); } catch (e) { /* ignore */ }
        }
    }
    function presetOf(src, linked) {
        for (var i = 0; i < PRESETS.length; i++) {
            var p = PRESETS[i];
            if (sameSet(cleanSources(p.src), src) && !!p.linked === !!linked) return p;
        }
        return null;
    }
    function sameSet(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) !== -1; }); }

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
    // Before Iron Man there is no MCU phase to sit next to, so each series of another
    // universe (Fox's X-Men, Raimi's Spider-Man, Blade...) gets a section of its own, all under
    // "Before the MCU". The key is 0:<universe>:<group>.
    function preKey(t) { return '0:' + t.universe + ':' + t.group; }
    function isPreKey(k) { return typeof k === 'string' && k.indexOf('0:') === 0; }
    function preMeta(k) {
        var p = k.split(':'), U = UNIVERSES[p[1]] || { label: p[1] };
        var g = (U.groups || []).filter(function (x) { return x.key === p[2]; })[0] || { label: p[2] };
        return { label: U.label, title: (g.title || g.label).replace(/ \(.*\)$/, ''), saga: BEFORE.saga, multi: g.multi };
    }
    var SETS = {};
    if (universeKey) (UNIVERSES[universeKey].groups || []).forEach(function (g, i) { SETS[g.key] = { label: g.label, title: g.title, order: i, multi: g.multi }; });
    // Chronological view: MCU eras first (Marvel TV slots into them), then each section of
    // another universe in its own story order, since those stories don't share a timeline.
    var ERA_KEYS = Object.keys(ERAS);
    var USECTIONS = {};
    UKEYS.forEach(function (u, ui) {
        (UNIVERSES[u].groups || []).forEach(function (g, gi) {
            USECTIONS['u-' + u + '-' + g.key] = { label: UNIVERSES[u].label, title: g.title.replace(/ \(.*\)$/, ''), order: 100 + ui * 10 + gi, multi: g.multi };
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
        var gk = view.group === 'era' ? chronoKey(t) : view.group === 'set' ? t.group : (t._phase === 0 && !isMcu(t) ? preKey(t) : t._phase);
        var g = groupByKey[gk];
        if (!g) {
            var meta = (view.group === 'era' ? (ERAS[gk] || USECTIONS[gk]) : view.group === 'set' ? SETS[gk] : isPreKey(gk) ? preMeta(gk) : (gk === 0 ? BEFORE : PHASES[gk])) ||
                { label: String(gk), title: '' };
            g = groupByKey[gk] = { key: gk, label: meta.label, title: meta.title, saga: meta.saga, order: meta.order, multi: meta.multi, pre: isPreKey(gk), items: [] };
            groups.push(g);
        }
        g.items.push(t);
    });
    // A Before-the-MCU section names the years of the titles in it.
    groups.forEach(function (g) {
        if (!g.pre) return;
        var ys = g.items.map(function (t) { return Number(t.date.slice(0, 4)); });
        var a = Math.min.apply(null, ys), b = Math.max.apply(null, ys);
        // A section with one title is named after it, and isn't called a group of worlds.
        if (g.items.length === 1) { g.title = g.items[0].title.replace(/ \(.*\)$/, ''); g.multi = null; }
        g.title += ' (' + (a === b ? a : a + ' – ' + b) + ')';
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
        up: '<path d="m18 15-6-6-6 6"/>',
        layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        sk: '<path d="M5 5l10 7-10 7z"/><path d="M19 5v14"/>',
        note: '<path d="M4 6h16M4 12h16M4 18h10"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'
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
    // One compact panel: two progress bars, then Up next. Upcoming titles carry their own
    // countdown badge in the list, so the panel has no separate "next release" cell.
    // A universe page where the MCU needs nothing (Marvel TV) counts its MCU links instead,
    // so the first bar never reads 0 / 0.
    var linksOnly = !!universeKey && items.length > 0 && !items.some(function (t) { return t.main; });
    if (linksOnly) items.forEach(function (t) { t.main = !!t.link; });
    var mainLabel = linksOnly ? 'Linked to the MCU' : universeKey ? 'Needed for the MCU' : mixed ? 'Essential & needed' : 'Essential';
    // Phones get a shorter label, so it is not cut off.
    var mainShort = linksOnly ? 'MCU links' : universeKey ? 'For the MCU' : mixed ? 'Essential' : 'Essential';
    var dash = el('section', 'dash');
    dash.setAttribute('aria-label', 'Progress');
    dash.innerHTML =
        '<div class="dash-cell prog"><div class="dash-head"><span class="dash-k gold"><span class="k-long">' + mainLabel + '</span><span class="k-short">' + mainShort + '</span></span><span class="dash-v" id="pv-main"></span></div>' +
            '<div class="bar" role="progressbar" aria-label="' + mainLabel + ' progress" aria-valuemin="0" aria-valuemax="100" id="pb-main"><div class="bar-fill gold"></div></div><div class="dash-s" id="ps-main"></div><div class="dash-t" id="pt-main"></div></div>' +
        '<div class="dash-cell prog"><div class="dash-head"><span class="dash-k a2">Everything here</span><span class="dash-v" id="pv-all"></span></div>' +
            '<div class="bar" role="progressbar" aria-label="Overall progress" aria-valuemin="0" aria-valuemax="100" id="pb-all"><div class="bar-fill a2"></div></div><div class="dash-s" id="ps-all"></div><div class="dash-t" id="pt-all"></div></div>' +
        // The head line matches the two progress cells, so all three labels sit on one line.
        '<div class="dash-cell next"><div class="dash-head"><span class="dash-k">Up next</span><span class="dash-v" aria-hidden="true"><strong>&#8203;</strong></span></div>' +
            '<div class="next-row"><div class="ic">' + svg('play') + '</div><div class="txt"><button class="v" type="button" id="next-title" title="Jump to this title"></button><div class="dash-s" id="next-sub"></div></div>' +
            '<div class="next-acts"><button class="mini-btn ghost" id="skip-btn" type="button" title="Skip: I won’t watch this one" aria-label="Skip this title">' + svg('sk') + '<span>Skip</span></button>' +
            '<button class="mini-btn primary" id="next-btn" type="button" title="Mark as watched">' + svg('check') + '<span>Watched</span></button></div></div></div>';

    var toolbar = el('div', 'toolbar');
    toolbar.setAttribute('role', 'search');
    toolbar.innerHTML =
        (view.picker ? '<div class="show-wrap"><button class="chip show-btn" type="button" id="show-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="show-panel">' +
            svg('layers') + '<span class="show-lbl"><small>Showing</small><b id="show-name"></b></span>' + svg('chev') + '</button></div>' : '') +
        '<label class="search">' + svg('search') + '<span class="sr-only">Search titles</span>' +
        '<input id="q" type="search" placeholder="Search…  ( / )" autocomplete="off"></label>' +
        '<button class="chip" type="button" id="f-main" aria-pressed="false" title="' + (universeKey ? 'Only titles linked to the MCU' : 'Only essential titles') + '">' + svg('star') + '<span class="lbl">' + (universeKey ? 'MCU links' : 'Essential') + '</span></button>' +
        '<button class="chip" type="button" id="f-hide" aria-pressed="false" title="Hide watched and skipped titles">' + svg('eyeoff') + '<span class="lbl">Hide watched</span></button>' +
        '<button class="chip" type="button" id="f-notes" aria-pressed="false" title="Show the notes under the titles">' + svg('note') + '<span class="lbl">Notes</span></button>' +
        '<div class="menu"><button class="chip" type="button" id="menu-btn" aria-haspopup="true" aria-expanded="false" aria-controls="menu-panel">' + svg('more') + '<span class="sr-only">More actions</span></button>' +
        '<div class="menu-panel" id="menu-panel" role="menu" hidden>' +
            '<button type="button" role="menuitem" data-act="export">' + svg('download') + 'Back up to a file</button>' +
            '<button type="button" role="menuitem" data-act="import">' + svg('upload') + 'Restore from a file</button>' +
            '<button type="button" role="menuitem" data-act="link">' + svg('link') + 'Copy share link</button>' +
            '<button type="button" role="menuitem" data-act="share">' + svg('share') + 'Copy progress summary</button>' +
            '<hr>' +
            '<button type="button" role="menuitem" class="danger" data-act="reset-wt">' + svg('trash') + 'Clear watched</button>' +
            '<button type="button" role="menuitem" class="danger" data-act="reset-sk">' + svg('trash') + 'Clear skipped</button>' +
            '<button type="button" role="menuitem" class="danger" data-act="reset-all">' + svg('trash') + 'Reset everything</button>' +
        '</div></div>' +
        '';

    /* ── "Showing" menu: what the Watchlist and Timeline list ── */
    var COUNT = {};
    TITLES.forEach(function (t) { var k = srcOf(t); COUNT[k] = (COUNT[k] || 0) + 1; });
    function countFor(src, linked) {
        return TITLES.filter(function (t) { return src.indexOf(srcOf(t)) !== -1 && !(linked && !isMcu(t) && !t.link); }).length;
    }
    function showName(src, linked) {
        var p = presetOf(src, linked);
        if (p) return p.label;
        var mcu = src.filter(function (s) { return s.indexOf('mcu:') === 0; });
        var mcuName = sameSet(mcu, MCU_ALL) ? 'Complete MCU' : sameSet(mcu, ['mcu:film', 'mcu:series']) ? 'Movies + Series'
            : sameSet(mcu, ['mcu:film']) ? 'MCU films' : mcu.length ? 'MCU (' + mcu.length + ' parts)' : '';
        var others = UKEYS.filter(function (u) { return u !== 'mcu' && uniSources(u).some(function (s) { return src.indexOf(s) !== -1; }); })
            .map(function (u) { return UNIVERSES[u].label; });
        var name = [mcuName].concat(others).filter(Boolean).join(' + ');
        return name.length > 44 ? (mcuName || 'Custom') + ' + ' + others.length + ' more' : name;
    }
    function applySources(next, linked) {
        next = cleanSources(next);
        if (!next.length) { toast('Pick at least one thing to show.'); return; }
        if (sameSet(next, selected) && !!linked === linkedOnly && !firstRun) { closeShow(); return; }
        saveSources(next, linked);
        try { window.sessionStorage.setItem('mcu-scroll', String(Math.min(window.scrollY, listTop()))); } catch (e) { /* ignore */ }
        window.location.reload();
    }
    function listTop() { var r = list.getBoundingClientRect(); return Math.max(0, r.top + window.scrollY - 140); }

    var showPanel = null, draft = null, draftLinked = false;
    function buildShowPanel() {
        var box = el('div', 'show-panel');
        box.id = 'show-panel';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-label', 'What to show');
        box.hidden = true;
        box.innerHTML =
            '<div class="sp-top"><b>What to show</b><button class="sp-x" type="button" aria-label="Close">' + svg('x') + '</button></div>' +
            '<div class="sp-scroll">' +
                '<div class="sp-k">Quick picks</div><div class="sp-presets"></div>' +
                '<div class="sp-k">MCU</div><div class="sp-urow sp-mcu-row"><label class="sp-check sp-master"><input type="checkbox" data-uni="mcu"><span class="sp-name">Whole MCU</span><span class="sp-n">' + countFor(MCU_ALL, false) + '</span></label><div class="sp-mcu"></div></div>' +
                '<div class="sp-k">Multiverse <a href="connections.html">What does the MCU need? →</a></div><div class="sp-uni"></div>' +
                '<label class="sp-switch"><input type="checkbox" id="sp-linked"><span class="sw" aria-hidden="true"></span><span>Only titles from other universes that link to the MCU</span></label>' +
            '</div>' +
            '<div class="sp-foot"><button class="mini-btn" type="button" data-sp="cancel">Cancel</button><button class="mini-btn primary" type="button" data-sp="apply"></button></div>';

        var pre = box.querySelector('.sp-presets');
        PRESETS.forEach(function (p) {
            var b = text('button', 'chip', p.label);
            b.type = 'button';
            b.title = p.tip;
            b.dataset.preset = p.key;
            b.addEventListener('click', function () { applySources(p.src, p.linked); });
            pre.appendChild(b);
        });

        function check(src, label, sub, tip) {
            var lab = el('label', 'sp-check');
            if (tip) lab.title = tip;
            var inp = el('input');
            inp.type = 'checkbox';
            inp.dataset.src = src;
            lab.appendChild(inp);
            lab.appendChild(text('span', 'sp-name', label));
            if (sub != null) lab.appendChild(text('span', 'sp-n', sub));
            return lab;
        }
        var mcuBox = box.querySelector('.sp-mcu');
        MCU_PARTS.forEach(function (p) { mcuBox.appendChild(check('mcu:' + p.key, p.label, COUNT['mcu:' + p.key] || 0, p.tip)); });

        var uniBox = box.querySelector('.sp-uni');
        UKEYS.forEach(function (u) {
            if (u === 'mcu') return;
            var U = UNIVERSES[u];
            var row = el('div', 'sp-urow');
            row.style.setProperty('--u', U.color || 'var(--gold)');
            var master = el('label', 'sp-check sp-master');
            var mi = el('input');
            mi.type = 'checkbox';
            mi.dataset.uni = u;
            master.appendChild(mi);
            master.appendChild(text('span', 'sp-name', U.label));
            row.appendChild(master);
            var secs = el('div', 'sp-secs');
            (U.groups || []).forEach(function (g) {
                var c = check(u + ':' + g.key, g.label, COUNT[u + ':' + g.key] || 0, g.title + (g.multi ? '. Several worlds: ' + g.multi : ''));
                if (g.multi) { c.classList.add('multi'); c.querySelector('.sp-name').insertAdjacentHTML('afterend', '<i class="sp-multi" aria-label="several worlds"></i>'); }
                secs.appendChild(c);
            });
            row.appendChild(secs);
            uniBox.appendChild(row);
        });

        box.addEventListener('change', function (e) {
            var t = e.target;
            if (t.id === 'sp-linked') draftLinked = t.checked;
            else if (t.dataset.uni) {
                var keys = uniSources(t.dataset.uni);
                draft = draft.filter(function (k) { return keys.indexOf(k) === -1; });
                if (t.checked) draft = draft.concat(keys);
            } else if (t.dataset.src) {
                var i = draft.indexOf(t.dataset.src);
                if (t.checked && i === -1) draft.push(t.dataset.src);
                if (!t.checked && i !== -1) draft.splice(i, 1);
            }
            paintShow();
        });
        box.querySelector('.sp-x').addEventListener('click', closeShow);
        box.querySelector('[data-sp="cancel"]').addEventListener('click', closeShow);
        box.querySelector('[data-sp="apply"]').addEventListener('click', function () { applySources(draft, draftLinked); });
        return box;
    }
    function paintShow() {
        var src = cleanSources(draft);
        showPanel.querySelectorAll('input[data-src]').forEach(function (i) { i.checked = src.indexOf(i.dataset.src) !== -1; });
        showPanel.querySelectorAll('input[data-uni]').forEach(function (i) {
            var keys = uniSources(i.dataset.uni), on = keys.filter(function (k) { return src.indexOf(k) !== -1; }).length;
            i.checked = on === keys.length;
            i.indeterminate = on > 0 && on < keys.length;
        });
        showPanel.querySelector('#sp-linked').checked = draftLinked;
        var p = presetOf(src, draftLinked);
        showPanel.querySelectorAll('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!p && p.key === b.dataset.preset)); });
        var n = countFor(src, draftLinked), apply = showPanel.querySelector('[data-sp="apply"]');
        apply.textContent = src.length ? 'Show ' + n + ' titles' : 'Pick something to show';
        apply.disabled = !src.length;
    }
    var showBtn = null;
    function openShow() {
        draft = selected.slice();
        draftLinked = linkedOnly;
        paintShow();
        showPanel.hidden = false;
        showBtn.setAttribute('aria-expanded', 'true');
        document.body.classList.add('show-open');
    }
    function closeShow() {
        if (!showPanel || showPanel.hidden) return;
        showPanel.hidden = true;
        showBtn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('show-open');
    }

    // First visit to the Watchlist or Timeline: offer the quick picks once, in one line.
    var setup = null;
    if (view.picker && firstRun && !shared) {
        setup = el('section', 'setup');
        setup.appendChild(text('span', 'setup-q', 'What do you want to track?'));
        var sb = el('div', 'setup-opts');
        ['movies', 'main', 'complete', 'doomsday', 'all'].forEach(function (k) {
            var p = PRESET_BY[k];
            var b = text('button', 'chip' + (k === 'main' ? ' is-default' : ''), p.label);
            b.type = 'button';
            b.title = p.tip;
            b.addEventListener('click', function () { applySources(p.src, p.linked); });
            sb.appendChild(b);
        });
        setup.appendChild(sb);
        setup.appendChild(text('span', 'setup-hint', 'Change it any time under “Showing”.'));
        var sx = el('button', 'sp-x', svg('x'));
        sx.type = 'button';
        sx.setAttribute('aria-label', 'Keep Movies + Series');
        sx.title = 'Keep Movies + Series';
        sx.addEventListener('click', function () { saveSources(selected, linkedOnly); setup.remove(); });
        setup.appendChild(sx);
    }

    var list = el('div', 'list');
    var empty = text('p', 'empty', 'No titles match your filters.');
    empty.hidden = true;

    var heroEnd = app.querySelector('.hero');
    // A share link: show whose marks these are, and the way back to your own.
    var shareBar = null;
    if (shared || shareBroken) {
        shareBar = el('section', 'share-bar');
        shareBar.setAttribute('aria-label', 'Shared progress');
        if (shareBroken) {
            shareBar.innerHTML = '<div class="sb-txt"><b>This share link is broken</b><span>It may have been cut off when it was copied. Your own marks are shown below.</span></div>';
        } else {
            document.body.classList.add('viewing-shared');
            var sIds = TITLES.filter(function (t) { return shared[t.id] && isReleased(t); });
            var sMain = TITLES.filter(function (t) { return isMcu(t) && t.main && isReleased(t); });
            var sMins = sIds.reduce(function (n, t) { var r = runtimeOf(t); return n + (r ? r.min : 0); }, 0);
            shareBar.innerHTML = '<div class="sb-ic">' + svg('link') + '</div>' +
                '<div class="sb-txt"><b>You’re looking at shared progress</b><span>' + sIds.length + ' title' + (sIds.length === 1 ? '' : 's') + ' watched, ' +
                sMain.filter(function (t) { return shared[t.id]; }).length + ' of ' + sMain.length + ' essential' + (sMins ? ', about ' + fmtMin(sMins) + ' of watching' : '') +
                '. Your own marks are safe and hidden while you look.</span></div>' +
                '<div class="sb-acts"><button class="mini-btn" type="button" data-sb="add">Add to mine</button>' +
                '<button class="mini-btn primary" type="button" data-sb="back">Back to mine</button></div>';
            shareBar.addEventListener('click', function (e) {
                var b = e.target.closest('[data-sb]');
                if (!b) return;
                if (b.dataset.sb === 'add') {
                    var n = 0;
                    sIds.forEach(function (t) { if (store.get(key(t.id, 'wt')) !== 'true') { storeOn(t.id, 'wt', true); n++; } });
                    try { window.sessionStorage.setItem('mcu-toast', n ? 'Added ' + n + ' watched mark' + (n === 1 ? '' : 's') + ' to yours' : 'You had already watched all of these.'); } catch (err) { /* ignore */ }
                }
                leaveShared();
            });
        }
    }

    var frag = document.createDocumentFragment();
    [shareBar, setup, dash, toolbar, list, empty].forEach(function (n) { if (n) frag.appendChild(n); });
    if (heroEnd && heroEnd.nextSibling) app.insertBefore(frag, heroEnd.nextSibling); else app.appendChild(frag);
    if (view.picker) {
        showBtn = document.getElementById('show-btn');
        showPanel = buildShowPanel();
        showBtn.parentNode.appendChild(showPanel);
        document.getElementById('show-name').textContent = showName(selected, linkedOnly);
        showBtn.title = items.length + ' titles · click to change what is shown';
        showBtn.addEventListener('click', function (e) { e.stopPropagation(); if (showPanel.hidden) openShow(); else closeShow(); });
        document.addEventListener('click', function (e) { if (!showPanel.hidden && !showPanel.contains(e.target) && !showBtn.contains(e.target)) closeShow(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !showPanel.hidden) { closeShow(); showBtn.focus(); } });
    }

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
        sec.style.setProperty('--pc', groupColor(g.key));
        if (collapsed[g.key]) sec.classList.add('collapsed');
        var head = el('div', 'section-head');
        var tog = el('button', 'section-toggle');
        tog.type = 'button';
        tog.setAttribute('aria-expanded', String(!collapsed[g.key]));
        tog.innerHTML = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true">' + ICON.chev + '</svg>';
        tog.appendChild(text('span', 'section-label', g.label));
        tog.appendChild(text('span', 'section-title', g.title));
        // A section that collects several worlds says so, and its rule is dashed.
        if (g.multi) {
            sec.classList.add('multi');
            var mp = text('span', 'multi-pill', 'Several worlds');
            mp.title = g.multi;
            tog.appendChild(mp);
        }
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

    // Each phase and era has its own colour (see base.css); sections of another universe
    // take that universe's colour.
    function groupColor(k) {
        if (isPreKey(k)) return (UNIVERSES[k.split(':')[1]] || {}).color || 'var(--ph-0)';
        if (view.group === 'phase') return 'var(--ph-' + (PHASES[k] || k === 0 ? k : 0) + ')';
        if (view.group === 'era') return ERAS[k] ? 'var(--era-' + k + ')' : UNIVERSES[String(k).split('-')[1]].color;
        return UNIVERSES[universeKey].color || 'var(--gold)';
    }

    function spoilIds(t) { return t.to && t.to.length ? t.to : [t.id]; }
    function spoilHidden(t) {
        if (!window.MCU_SITE) return false;
        return !!((t.note && MCU_SITE.hidden([t.id])) || (t.why && MCU_SITE.hidden(spoilIds(t))));
    }

    function buildRow(t, num) {
        var row = el('article', 'movie-row' + (t.main ? '' : ' is-optional'));
        row.dataset.id = t.id;
        row.dataset.type = t.type;
        row.appendChild(text('span', 'row-num', String(num).padStart(2, '0')));

        var body = el('div', 'row-body');
        var title = text('h3', 'row-title', t.title);
        body.appendChild(title);

        var meta = el('div', 'row-meta');
        meta.appendChild(text('span', 'tp', (TYPES[t.type] || {}).label || t.type));
        // In a Before-the-MCU section the section already names the universe.
        if (!isMcu(t) && !universeKey && !(view.group === 'phase' && t._phase === 0)) {
            var ub = text('span', 'badge universe', UNIVERSES[t.universe].label);
            ub.style.setProperty('--u', UNIVERSES[t.universe].color || 'var(--text-2)');
            meta.appendChild(ub);
        }
        if (isMcu(t)) meta.appendChild(t.main ? text('span', 'badge key', 'Essential') : text('span', 'opt', 'Optional'));
        else if (t.link) meta.appendChild(text('span', 'badge ' + (t.link === 'needed' ? 'key' : 'link'), linkLabel(t)));
        var skb = text('span', 'badge skip', 'Skipped');
        skb.hidden = true;
        meta.appendChild(skb);
        if (!t._released) meta.appendChild(text('span', 'badge soon', countdownText(t)));
        else if (parseDate(t.date).d && -daysUntil(t) <= 45) meta.appendChild(text('span', 'badge new', 'New'));
        // Date and running time stay together, so a narrow screen never leaves a dot at a line end.
        var when = el('span', 'when-group');
        when.appendChild(text('span', 'when', fmtDate(t)));
        var rt = runtimeOf(t);
        if (rt) {
            when.appendChild(el('span', 'sep'));
            var len = text('span', 'len', (rt.approx ? '~' : '') + fmtMin(rt.min));
            len.title = rt.approx ? 'About ' + fmtMin(rt.min) + ' in all (episode lengths vary)' : 'Running time';
            when.appendChild(len);
        }
        meta.appendChild(when);
        if (viewKey === 'chrono') {
            if (t.setIn) { meta.appendChild(el('span', 'sep')); meta.appendChild(text('span', 'set', 'Set: ' + t.setIn)); }
            if (isMcu(t)) {
                meta.appendChild(el('span', 'sep'));
                var ph = text('span', 'phase', PHASES[t.phase] && t.phase > 6 ? 'After Secret Wars' : 'Phase ' + t.phase);
                ph.style.color = 'var(--ph-' + t.phase + ')';
                meta.appendChild(ph);
            }
        }
        body.appendChild(meta);
        // In spoiler-free mode (site.js) a note stays blurred until its titles are watched: a
        // title's own note waits for that title, a "why" for the MCU titles it points to.
        if (t.note) { var np = text('p', 'row-note', t.note); np.dataset.spoil = t.id; body.appendChild(np); }
        if (t.why) { var wp = text('p', 'row-note why' + (t.link ? ' linked' : ''), t.why); wp.dataset.spoil = spoilIds(t).join(' '); body.appendChild(wp); }
        // With the notes hidden, they still show on hover over the title.
        title.dataset.note = [t.note, t.why].filter(Boolean).join('\n');
        row.appendChild(body);

        var actions = el('div', 'row-actions');
        [['sk', 'Skip'], ['dl', 'Downloaded'], ['wt', 'Watched']].forEach(function (a) {
            var b = el('button', 'action-btn', svg(a[0]));
            b.type = 'button';
            b.dataset.type = a[0];
            if (a[0] === 'sk') {
                // Skip works before release too: an announced title can be skipped ahead.
                b.dataset.tip = 'Skip';
                b.setAttribute('aria-label', 'Skip: ' + t.title);
            } else if (!t._released) {
                b.disabled = true;
                b.dataset.tip = 'Not released yet';
                b.setAttribute('aria-label', a[1] + ': ' + t.title + ' (not released yet)');
            } else {
                b.dataset.tip = a[1];
                b.setAttribute('aria-label', a[1] + ': ' + t.title);
            }
            b.addEventListener('click', function () {
                var on = b.getAttribute('aria-pressed') !== 'true';
                if (a[0] === 'sk') { skip(t, on); return; }
                setOn(t.id, a[0], on);
                // Watching a skipped title takes it off the skipped list.
                if (a[0] === 'wt' && on && isOn(t.id, 'sk')) setOn(t.id, 'sk', false);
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
        hide: !!uiGet('hide', false)
    };

    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
    items.forEach(function (t) { t._q = norm(t.title + ' ' + (TYPES[t.type] || {}).label + ' ' + t.date.slice(0, 4)); });

    // A title opened from the site search stays in sight until the filters change.
    var forceId = null;
    function visible(t) {
        if (t.id === forceId) return true;
        if (filters.main && !(universeKey ? t.link : t.main)) return false;
        if (filters.hide && (isOn(t.id, 'wt') || isSkipped(t))) return false;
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

    var CLOCK = svg('clock');
    function paintTime(tm) {
        var a = tm.approx ? '~' : '';
        var note = 'Running time of the released titles here' + (tm.approx ? '. Series are added up from their episodes, so they are approximate' : '') +
            (tm.unknown ? '. ' + tm.unknown + ' title' + (tm.unknown === 1 ? ' has' : 's have') + ' no running time yet and ' + (tm.unknown === 1 ? 'is' : 'are') + ' not counted' : '') + '.';
        var pm = document.getElementById('pt-main'), pa = document.getElementById('pt-all');
        pm.innerHTML = CLOCK + '<span>' + (tm.mainL ? a + fmtMin(tm.mainL) + ' left' : tm.mainW ? 'All ' + a + fmtMin(tm.mainW) + ' watched' : '—') +
            (tm.mainL && tm.mainW ? ' <i>of ' + a + fmtMin(tm.mainW + tm.mainL) + '</i>' : '') + '</span>';
        pa.innerHTML = CLOCK + '<span>' + a + fmtMin(tm.allW) + '<em> watched</em> · <b>' + a + fmtMin(tm.allL) + ' left</b></span>';
        pm.title = note; pa.title = note;
    }

    var nextItem = null;

    // A skipped title stays in the list, dimmed, but never comes up next and is left out of
    // the counts and the time left. A watched mark always wins over a skip.
    function isSkipped(t) { return isOn(t.id, 'sk') && !isOn(t.id, 'wt'); }
    function skip(t, on) {
        if (shared) { setOn(t.id, 'sk', on); return; }
        setOn(t.id, 'sk', on);
        refresh();
        if (on) toast('Skipped “' + t.title + '”. It won’t come up next.', 'Undo', function () { setOn(t.id, 'sk', false); refresh(); toast('Undone'); });
        else toast('“' + t.title + '” is back in the list');
    }

    function refresh() {
        var mainTotal = 0, mainDone = 0, allTotal = 0, allDone = 0, upcoming = 0, downloaded = 0, mainUpcoming = 0, unwatched = 0, skipped = 0;
        // Minutes: watched and left, for everything here and for the essential titles.
        var tm = { allW: 0, allL: 0, mainW: 0, mainL: 0, approx: false, unknown: 0 };
        nextItem = null;

        items.forEach(function (t) {
            var wt = isOn(t.id, 'wt'), dl = isOn(t.id, 'dl'), sk = !(wt && t._released) && isOn(t.id, 'sk');
            var row = rowsById[t.id];
            row.classList.toggle('is-watched', wt && t._released);
            row.classList.toggle('is-skipped', sk);
            row.querySelector('[data-type="wt"]').setAttribute('aria-pressed', String(wt && t._released));
            row.querySelector('[data-type="dl"]').setAttribute('aria-pressed', String(dl && t._released));
            var skBtn = row.querySelector('[data-type="sk"]');
            skBtn.setAttribute('aria-pressed', String(sk));
            skBtn.disabled = wt && t._released;
            skBtn.dataset.tip = skBtn.disabled ? 'Already watched' : sk ? 'Skipped: click to undo' : 'Skip';
            row.querySelector('.badge.skip').hidden = !sk;
            row.classList.remove('is-next');
            if (sk) { skipped++; return; }
            if (!t._released) { upcoming++; if (t.main) mainUpcoming++; return; }
            allTotal++; if (wt) allDone++; if (dl) downloaded++;
            if (t.main) { mainTotal++; if (wt) mainDone++; }
            var rt = runtimeOf(t);
            if (!rt) tm.unknown++;
            else {
                if (rt.approx) tm.approx = true;
                if (wt) tm.allW += rt.min; else tm.allL += rt.min;
                if (t.main) { if (wt) tm.mainW += rt.min; else tm.mainL += rt.min; }
            }
            if (!wt) { unwatched++; if (!nextItem && visible(t)) nextItem = t; }
        });

        document.getElementById('pv-main').innerHTML = '<strong>' + mainDone + '</strong> / ' + mainTotal;
        document.getElementById('pv-all').innerHTML = '<strong>' + allDone + '</strong> / ' + allTotal;
        setBar('pb-main', pct(mainDone, mainTotal));
        setBar('pb-all', pct(allDone, allTotal));
        document.getElementById('ps-main').textContent = Math.round(pct(mainDone, mainTotal)) + '% done' +
            (mainUpcoming ? ' · ' + mainUpcoming + ' more coming' : '');
        document.getElementById('ps-all').textContent = Math.round(pct(allDone, allTotal)) + '% done' + (downloaded ? ' · ' + downloaded + ' downloaded' : '') +
            (upcoming ? ' · ' + upcoming + ' coming' : '') + (skipped ? ' · ' + skipped + ' skipped' : '');

        paintTime(tm);

        // Up next
        var nt = document.getElementById('next-title'), ns = document.getElementById('next-sub'), nb = document.getElementById('next-btn'), sb = document.getElementById('skip-btn');
        if (nextItem) {
            nt.textContent = nextItem.title;
            ns.textContent = (TYPES[nextItem.type] || {}).label + ' · ' + fmtDate(nextItem) + (isMcu(nextItem) ? (nextItem.main ? ' · Essential' : ' · Optional') : (universeKey ? '' : ' · ' + UNIVERSES[nextItem.universe].label) + (nextItem.link ? ' · ' + linkLabel(nextItem) : ''));
            nb.hidden = false; sb.hidden = false;
            sb.setAttribute('aria-label', 'Skip ' + nextItem.title);
            rowsById[nextItem.id].classList.add('is-next');
        } else if (unwatched) {
            nt.textContent = 'Nothing here matches your filters';
            ns.textContent = unwatched + ' unwatched title' + (unwatched === 1 ? '' : 's') + ' hidden by search or filters.';
            nb.hidden = true; sb.hidden = true;
        } else {
            nt.textContent = allTotal || skipped ? 'All caught up!' : '—';
            ns.textContent = allTotal || skipped ? 'You have watched ' + (skipped ? 'or skipped ' : '') + 'everything released in this list.' : '';
            nb.hidden = true; sb.hidden = true;
        }

        // Sections
        sections.forEach(function (g) {
            var total = 0, done = 0, shown = 0;
            g.items.forEach(function (t) {
                var show = visible(t);
                rowsById[t.id].hidden = !show;
                if (show) shown++;
                if (t._released && !isSkipped(t)) { total++; if (isOn(t.id, 'wt')) done++; }
            });
            g.el.hidden = shown === 0;
            g.countEl.textContent = total ? done + ' / ' + total : g.items.some(function (t) { return t._released; }) ? 'Skipped' : 'Upcoming';
            var complete = total > 0 && done === total;
            g.el.classList.toggle('done', complete);
            g.allBtn.disabled = total === 0;
            var shownRel = g.items.filter(function (t) { return t._released && !isSkipped(t) && visible(t); });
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
        if (window.MCU_SITE) { MCU_SITE.paint(); if (fNotes) paintNotes(); }
    }

    // Marks (or unmarks) only the released titles currently shown in the section, so the
    // search and filters are respected. The toast offers an Undo.
    function toggleGroup(g) {
        var rel = g.items.filter(function (t) { return t._released && !isSkipped(t); });
        if (!rel.length) return;
        var shown = rel.filter(visible);
        var filtered = shown.length < rel.length;
        var target = shown.length ? shown : rel;
        var allDone = target.every(function (t) { return isOn(t.id, 'wt'); });
        var gName = view.group === 'set' || g.pre ? g.title.replace(/ \(.*\)$/, '') : USECTIONS[g.key] ? g.title.replace(/ · story order$/, '') : g.key === 0 ? 'Before the MCU' : g.label;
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
    var fNotes = document.getElementById('f-notes');
    // The notes under the titles: off unless turned on, one setting for every list page.
    var notesOn = store.get('mcu-ui-notes') === 'true';
    function paintNotes() {
        app.classList.toggle('show-notes', notesOn);
        fNotes.setAttribute('aria-pressed', String(notesOn));
        fNotes.title = notesOn ? 'Hide the notes under the titles' : 'Show the notes under the titles';
        items.forEach(function (t) {
            var h = rowsById[t.id].querySelector('.row-title');
            if (h.dataset.note && !notesOn && !spoilHidden(t)) h.title = h.dataset.note; else h.removeAttribute('title');
        });
    }
    document.addEventListener('mcu-spoilers', paintNotes);
    paintNotes();
    fNotes.addEventListener('click', function () {
        notesOn = !notesOn;
        if (notesOn) store.set('mcu-ui-notes', 'true'); else store.remove('mcu-ui-notes');
        paintNotes();
    });
    fMain.setAttribute('aria-pressed', String(filters.main));
    fHide.setAttribute('aria-pressed', String(filters.hide));

    var qTimer;
    q.addEventListener('input', function () {
        clearTimeout(qTimer);
        qTimer = setTimeout(function () { filters.q = q.value.trim(); forceId = null; refresh(); }, 80);
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { q.value = ''; filters.q = ''; refresh(); q.blur(); } });
    document.addEventListener('keydown', function (e) {
        if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    });
    fMain.addEventListener('click', function () {
        filters.main = !filters.main; forceId = null; fMain.setAttribute('aria-pressed', String(filters.main)); uiSet('main', filters.main); refresh();
    });
    fHide.addEventListener('click', function () {
        filters.hide = !filters.hide; forceId = null; fHide.setAttribute('aria-pressed', String(filters.hide)); uiSet('hide', filters.hide); refresh();
    });
    document.getElementById('next-btn').addEventListener('click', function () {
        if (!nextItem) return;
        var t = nextItem;
        setOn(t.id, 'wt', true);
        refresh();
        toast('Marked “' + t.title + '” as watched');
    });
    document.getElementById('skip-btn').addEventListener('click', function () { if (nextItem) skip(nextItem, true); });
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
        // Backups live in site.js, so the Settings button in the header does the same on every page.
        export: function () { if (window.MCU_SITE) MCU_SITE.backup(); },
        import: function () { if (window.MCU_SITE) MCU_SITE.restore(menuBtn); },
        link: function () {
            var ids = TITLES.filter(function (t) { return isOn(t.id, 'wt'); }).map(function (t) { return t.id; });
            if (!ids.length) { toast('Mark a title as watched first, then share your progress.'); return; }
            var url = new URL('index.html', window.location.href);
            url.search = ''; url.hash = 'share=' + encodeShare(ids);
            var s = url.toString();
            copy(s).then(function () { toast('Share link copied (' + ids.length + ' watched title' + (ids.length === 1 ? '' : 's') + ')'); },
                function () { window.prompt('Copy your share link:', s); });
        },
        share: function () {
            var all = items.filter(function (t) { return t._released && !isSkipped(t); }), wl = all.filter(function (t) { return isOn(t.id, 'wt'); }), w = wl.length;
            var main = all.filter(function (t) { return t.main; }), mw = main.filter(function (t) { return isOn(t.id, 'wt'); }).length;
            var mins = wl.reduce(function (n, t) { var r = runtimeOf(t); return n + (r ? r.min : 0); }, 0);
            var msg = 'MCU Watchlist (' + view.name + '): ' + w + '/' + all.length + ' titles watched (' + Math.round(pct(w, all.length)) + '%), essential ' +
                mw + '/' + main.length + (mins ? ', about ' + fmtMin(mins) + ' of watching' : '') + '.';
            copy(msg).then(function () { toast('Copied: ' + msg); }, function () { window.prompt('Copy your summary:', msg); });
        },
        'reset-wt': function () {
            if (!window.confirm('Clear every “watched” mark? Downloads are kept. This affects all views.')) return;
            progressKeys().forEach(function (k) { if (/-wt$/.test(k)) store.remove(k); });
            refresh(); toast('Watched marks cleared');
        },
        'reset-sk': function () {
            var n = progressKeys().filter(function (k) { return /-sk$/.test(k); });
            if (!n.length) { toast('Nothing is skipped.'); return; }
            if (!window.confirm('Bring back all ' + n.length + ' skipped title' + (n.length === 1 ? '' : 's') + '? This affects all views.')) return;
            n.forEach(function (k) { store.remove(k); });
            refresh(); toast('Skipped titles are back');
        },
        'reset-all': function () {
            if (!window.confirm('Reset ALL progress (watched, downloaded and skipped) in every view? Consider exporting a backup first.')) return;
            progressKeys().forEach(function (k) { store.remove(k); });
            refresh(); toast('All progress reset');
        }
    };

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
    // A mark made in the site search (site.js).
    window.addEventListener('mcu-watched', function (e) { if (!e.detail || e.detail.from !== 'app') refresh(); });

    /* ── #t=<id>: open the list at one title (from the site search) ── */
    var BY_ID = {};
    TITLES.forEach(function (t) { BY_ID[t.id] = t; });
    function jumpTo(id) {
        var t = BY_ID[id], row = rowsById[id];
        if (!t) return;
        if (!row) {
            // The title isn't in what this list shows: offer to add its part and come back to it.
            if (!view.picker) return;
            var s = srcOf(t);
            toast('“' + t.title + '” isn’t in the list you’re showing.', 'Add it', function () {
                selected = cleanSources(selected.concat(s));
                if (linkedOnly && !isMcu(t) && !t.link) linkedOnly = false;
                saveSources(selected, linkedOnly);
                try { window.sessionStorage.setItem('mcu-scroll', String(window.scrollY)); } catch (e) { /* ignore */ }
                window.location.reload();
            });
            return;
        }
        forceId = id;
        refresh();
        var sec = row.closest('.section');
        if (sec && sec.classList.contains('collapsed')) sec.querySelector('.section-toggle').click();
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash', 'found');
        setTimeout(function () { row.classList.remove('found'); }, 2600);
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* ignore */ }
    }
    function hashJump() {
        var m = /^#t=([a-z0-9_]+)$/i.exec(window.location.hash);
        if (m) jumpTo(m[1]);
    }
    window.addEventListener('hashchange', hashJump);

    refresh();
    try {
        var later = window.sessionStorage.getItem('mcu-toast');
        if (later) { window.sessionStorage.removeItem('mcu-toast'); toast(later); }
    } catch (e) { /* ignore */ }

    // After a picker change reloads the page, come back to the same spot.
    try {
        var y = window.sessionStorage.getItem('mcu-scroll');
        if (y != null) {
            window.sessionStorage.removeItem('mcu-scroll');
            window.scrollTo({ top: Number(y) || 0, behavior: 'instant' });
        }
    } catch (e) { /* ignore */ }
    // Wait a frame so the header offset and fonts are in place before scrolling to a title.
    if (/^#t=/.test(window.location.hash)) setTimeout(hashJump, 60);
})();
