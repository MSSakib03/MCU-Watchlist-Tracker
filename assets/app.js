/*
 * MCU Watchlist Tracker — shared tracker logic.
 * A page declares its view with <main id="app" data-view="home|chrono">: the Watchlist (release
 * order) or the Timeline (story order). Both show the sources picked in the "Showing" menu
 * (saved once for both, under `mcu-sources`). data-view="universe" data-universe="xmen|..."
 * is a related universe's own page.
 * Progress is shared by every view through localStorage keys `mcu-global-<id>-<dl|wt|sk>` (downloaded, watched, skipped).
 * A series with an entry in data-episodes.js can also be ticked episode by episode (`mcu-global-<id>-ep`).
 * A link ending in #share=… shows someone else's watched marks instead, read-only (see "Share links").
 * A link ending in #t=<id> opens the list at that title (the site search uses it).
 */
(function () {
    'use strict';

    // Measured first, while the page is still small: reading the header's height after the whole list
    // is built would make the browser lay the long page out an extra time before it first shows.
    headerOffset();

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
    // A "deep" section holds older, rarer or tiny titles that nothing else needs (see
    // data-extended.js). It is only shown when picked on its own, and starts folded.
    var DEEP = {};
    UKEYS.forEach(function (u) { (UNIVERSES[u].groups || []).forEach(function (g) { if (g.deep) DEEP[u + ':' + g.key] = true; }); });
    TITLES.forEach(function (t) { t.deep = !!DEEP[t.universe + ':' + t.group]; });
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
    // A whole universe means its usual sections; a deep one is only ever ticked on its own.
    function uniSources(u) { return u === 'mcu' ? MCU_ALL.slice() : (UNIVERSES[u].groups || []).filter(function (g) { return !g.deep; }).map(function (g) { return u + ':' + g.key; }); }
    var MAIN_SOURCES = SOURCES.filter(function (s) { return !DEEP[s]; });
    var PRESETS = [
        { key: 'movies', label: 'Movies only', src: ['mcu:film'], tip: 'Every MCU film, nothing else' },
        { key: 'main', label: 'Movies + Series', src: ['mcu:film', 'mcu:series'], tip: 'MCU films and live-action Disney+ series' },
        { key: 'complete', label: 'Complete MCU', src: MCU_ALL, tip: 'Everything Marvel counts in the MCU, with the Defenders Saga, animation and specials' },
        { key: 'doomsday', label: 'Doomsday & Secret Wars prep', src: ['mcu:film', 'mcu:series', 'xmen:fox'], linked: true, tip: 'Films and series, plus the Fox X-Men films whose cast returns in Avengers: Doomsday, ahead of Secret Wars' },
        { key: 'spider', label: 'Every Spider-Man', src: ['mcu:film'].concat(uniSources('spider')), tip: 'MCU films plus every other Spider-Man world' },
        { key: 'all', label: 'Everything', src: MAIN_SOURCES, tip: 'The MCU and every other universe here (the rarer titles, like old TV films and web shorts, have their own ticks below)' }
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

    /* ── Episodes (data-episodes.js) ───────────────────────── */
    // A series can be ticked episode by episode. The ticks are saved as one string of 0s and 1s
    // under `<id>-ep`; ticking the last one marks the title watched and drops the string, and a
    // watched title counts every episode as seen. Share links stay title by title.
    var EPISODES = window.MCU_EPISODES || {};
    function seasonsOf(t) {
        var v = EPISODES[t.id];
        if (v == null) return null;
        return Array.isArray(v) ? v : [v];
    }
    function epTotal(t) { var s = seasonsOf(t); return s ? s.reduce(function (a, b) { return a + b; }, 0) : 0; }
    function epBits(t) {
        var n = epTotal(t), out = [], i;
        if (!n) return out;
        var all = isOn(t.id, 'wt'), str = all || shared ? '' : store.get(key(t.id, 'ep')) || '';
        for (i = 0; i < n; i++) out.push(all || str.charAt(i) === '1');
        return out;
    }
    function epCount(bits) { return bits.filter(Boolean).length; }
    // The journal (site.js) dates a title when it is ticked, and clears the date when it isn't.
    // It keeps what was cleared (the date and times watched, jrKept) for as long as the page is
    // open, so ticking it again, or an Undo, brings them back instead of stamping today.
    var JR = window.MCU_SITE && MCU_SITE.journal;
    var jrKept = JR ? JR.kept : {};
    // Not while marks are only in memory: the journal writes to the browser's storage, so unticking
    // would clear the saved date of a title whose saved mark stays.
    function logWatch(id, on) { if (!shared && JR && !memory) JR.onWatch(id, on); }
    // Undo puts a title's marks back exactly as they were, a missing date included.
    var MARKS = ['wt', 'ep', 'sk', 'dt', 'n'];
    function snapshot(id) { return { id: id, kept: jrKept[id], v: MARKS.map(function (ty) { return store.get(key(id, ty)); }) }; }
    function putBack(s) {
        MARKS.forEach(function (ty, i) { if (s.v[i] == null) store.remove(key(s.id, ty)); else store.set(key(s.id, ty), s.v[i]); });
        if (s.kept) jrKept[s.id] = s.kept; else delete jrKept[s.id];
    }
    // Called right after the change. A title changed again since (a new date, a mark on another page
    // or in another tab) is left as it is now, so an Undo clicked late never loses the newer change.
    function undoTo(snaps) {
        function now(s) { return snapshot(s.id).v.join('|'); }
        var after = snaps.map(now);
        return function () {
            var same = snaps.filter(function (s, i) { return now(s) === after[i]; }), left = snaps.length - same.length;
            same.forEach(putBack);
            refresh(); badgeCheck();
            toast(!left ? 'Undone' : same.length ? 'Undone, except for ' + left + ' title' + (left === 1 ? '' : 's') + ' changed since' : 'Nothing undone: it was changed again since.');
        };
    }
    function saveEp(t, bits) {
        if (shared) { toast('These are someone else’s marks. Go back to yours to make changes.'); return; }
        var was = isOn(t.id, 'wt'), done = epCount(bits);
        if (done && done === bits.length) { storeOn(t.id, 'wt', true); store.remove(key(t.id, 'ep')); }
        else {
            storeOn(t.id, 'wt', false);
            if (done) store.set(key(t.id, 'ep'), bits.map(function (b) { return b ? '1' : '0'; }).join(''));
            else store.remove(key(t.id, 'ep'));
        }
        // Watching any of it takes it off the skipped list.
        if (done) storeOn(t.id, 'sk', false);
        if (was !== isOn(t.id, 'wt')) logWatch(t.id, !was);
    }
    // "Season 2, episode 3" for index 15 of a multi-season row; "Episode 3" otherwise.
    function epName(t, i, short) {
        var s = seasonsOf(t), si = 0;
        while (si < s.length - 1 && i >= s[si]) { i -= s[si]; si++; }
        if (s.length === 1) return (short ? 'Ep ' : 'Episode ') + (i + 1);
        return short ? 'S' + (si + 1) + ' E' + (i + 1) : 'Season ' + (si + 1) + ', episode ' + (i + 1);
    }
    // A whole-title mark: also clears any episode ticks, and watching takes it off the skipped list.
    function setWatched(id, on) {
        var was = isOn(id, 'wt');
        setOn(id, 'wt', on);
        if (shared) return;
        store.remove(key(id, 'ep'));
        if (on) storeOn(id, 'sk', false);
        if (was !== on) logWatch(id, on);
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
        // A link pasted inside a sentence can pick up a full stop, a bracket or a space; a second # is cut off.
        var code = m[1].split('#')[0].replace(/(%20|[\s).,;:!?'"])+$/, '');
        try { shared = decodeShare(decodeURIComponent(code)); } catch (e) { shared = null; }
        if (!shared) shareBroken = true;
        // The site search (site.js) reads this, so its ✓ can't change your marks behind a shared view.
        else document.documentElement.setAttribute('data-shared', '');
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

    // Marks from the very first version (MCU_FIRST_KEYS in data.js), brought over only when this
    // browser has none saved the later way, so they never bring back a mark taken off since. A mark
    // with a watch date doesn't count: it was just made on a map or in the search, before this ran.
    function firstMarks() {
        var FIRST = window.MCU_FIRST_KEYS || {}, keys = store.keys();
        if (keys.some(function (k) { return k && k.indexOf(PREFIX) === 0 && /-(wt|dl)$/.test(k) && !store.get(k.replace(/-(wt|dl)$/, '-dt')); })) return;
        Object.keys(FIRST).forEach(function (pre) {
            var ids = FIRST[pre], map = ids;
            if (ids.rows) { map = {}; ids.rows.split(' ').forEach(function (v, i) { map[ids.row + (i + 1)] = v; }); }
            keys.forEach(function (k) {
                var m = k && k.indexOf(pre) === 0 && /^(.+)-(dl|wt)$/.exec(k.slice(pre.length));
                if (!m || store.get(k) !== 'true') return;
                (map[m[1]] || m[1]).split('+').forEach(function (id) { if (KNOWN[id] === true) storeOn(id, m[2], true); });
            });
        });
    }

    // One-time migration (per browser) of ids that older page versions used for combined rows.
    // Only an old id that is no longer a title of its own (c38) is spread: most old ids are
    // live titles again, and a mark on one of those means that title only. That keeps it safe
    // even when it runs late, after marks were made on other pages.
    (function migrate() {
        var FLAG = 'mcu-migrated-v2';
        if (store.get(FLAG)) return;
        firstMarks();
        Object.keys(LEGACY).forEach(function (old) {
            if (KNOWN[old]) return;
            ['dl', 'wt'].forEach(function (type) {
                if (store.get(key(old, type)) === 'true') {
                    spreadLegacy(old, type,
                        function (id, ty) { return store.get(key(id, ty)) !== null; },
                        function (id, ty) { storeOn(id, ty, true); });
                }
                store.remove(key(old, type));
            });
        });
        // Old versions saved unticked titles as "false"; the current version simply has no key.
        store.keys().forEach(function (k) { if (k && k.indexOf(PREFIX) === 0 && store.get(k) === 'false') store.remove(k); });
        store.set(FLAG, '1');
    })();
    // X-Men: Evolution once had its seasons as 13, 17, 8 and 13 episodes (51); it has 13, 17, 13
    // and 9 (52). Ticks saved the old way (51 long) move to the same season and episode.
    (function () {
        var OLD = { xm_evo: [13, 17, 8, 13] };
        Object.keys(OLD).forEach(function (id) {
            var str = store.get(key(id, 'ep')), now = EPISODES[id], was = OLD[id];
            var oldN = was.reduce(function (a, b) { return a + b; }, 0);
            if (!str || !Array.isArray(now) || str.length !== oldN) return;
            var out = '', at = 0;
            now.forEach(function (n, si) {
                for (var i = 0; i < n; i++) out += i < (was[si] || 0) && str.charAt(at + i) === '1' ? '1' : '0';
                at += was[si] || 0;
            });
            if (out.indexOf('1') === -1) store.remove(key(id, 'ep')); else store.set(key(id, 'ep'), out);
        });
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
                if (!Array.isArray(list) && Array.isArray(uni)) list = MAIN_SOURCES.filter(function (s) { return uni.indexOf(s.split(':')[0]) !== -1 || (s.indexOf('mcu:') === 0 && uni.indexOf('mcu') !== -1); });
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
        if (m && Object.prototype.hasOwnProperty.call(PRESET_BY, m[1])) {
            selected = cleanSources(PRESET_BY[m[1]].src);
            linkedOnly = !!PRESET_BY[m[1]].linked;
            saveSources(selected, linkedOnly);
            store.remove('mcu-path');   // the link asks for these titles, not the path shown before
            firstRun = false;
            try { window.history.replaceState(null, '', window.location.pathname + window.location.hash); } catch (e) { /* ignore */ }
        }
    }
    // A ready-made path (data-paths.js) lists only its titles, in this page's order, until
    // something else is picked under "Showing". index.html?path=<key> opens one.
    var PATHS = window.MCU_PATHS || [], PATH_BY = {}, path = null;
    PATHS.forEach(function (p) { PATH_BY[p.key] = p; });
    if (view.picker) {
        var pk = store.get('mcu-path'), pm = /[?&]path=([a-z0-9-]+)/.exec(window.location.search);
        if (pm && Object.prototype.hasOwnProperty.call(PATH_BY, pm[1])) {
            pk = pm[1];
            store.set('mcu-path', pk);
            try { window.history.replaceState(null, '', window.location.pathname + window.location.hash); } catch (e) { /* ignore */ }
        }
        if (pk && Object.prototype.hasOwnProperty.call(PATH_BY, pk)) {
            path = PATH_BY[pk];
            var IN_PATH = {};
            path.ids.forEach(function (id) { IN_PATH[id] = true; });
            view.filter = function (t) { return !!IN_PATH[t.id]; };
            firstRun = false;
        } else if (pk) store.remove('mcu-path');
    }
    // What the list shows changes with a reload. If the choice couldn't be saved, a reload would
    // change nothing and lose the marks made since, so the page says so instead.
    function notKept() {
        if (!memory) return false;
        closeShow();
        setTimeout(function () { toast('This browser is blocking storage for the site, or it is full, so what the list shows can’t be changed.'); }, 0);
        return true;
    }
    function pickPath(key) {
        if (key) store.set('mcu-path', key); else store.remove('mcu-path');
        if (notKept()) return;
        try { window.sessionStorage.setItem('mcu-scroll', '0'); } catch (e) { /* ignore */ }
        window.location.reload();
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
    // Before Iron Man there is no MCU phase to sit next to, so each series of another
    // universe (Fox's X-Men, Raimi's Spider-Man, Blade...) gets a section of its own, all under
    // "Before the MCU". The key is 0:<universe>:<group>.
    function preKey(t) { return '0:' + t.universe + ':' + t.group; }
    function isPreKey(k) { return typeof k === 'string' && k.indexOf('0:') === 0; }
    function preMeta(k) {
        var p = k.split(':'), U = UNIVERSES[p[1]] || { label: p[1] };
        var g = (U.groups || []).filter(function (x) { return x.key === p[2]; })[0] || { label: p[2] };
        return { label: U.label, title: (g.title || g.label).replace(/ \(.*\)$/, ''), saga: 'Before the MCU', multi: g.multi };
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

    // Episode ticks that cover every episode (say, from a backup) count as the whole title watched.
    if (!shared) TITLES.forEach(function (t) {
        var str = store.get(key(t.id, 'ep')), n = epTotal(t);
        if (str && n && !isOn(t.id, 'wt') && str.length >= n && str.slice(0, n).indexOf('0') === -1) saveEp(t, epBits(t));
    });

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
            var meta = (view.group === 'era' ? (ERAS[gk] || USECTIONS[gk]) : view.group === 'set' ? SETS[gk] : isPreKey(gk) ? preMeta(gk) : PHASES[gk]) ||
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
        link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
        tv: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="m17 2-5 5-5-5"/>',
        person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
        pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
        route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16"/>'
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

    // "Sort each section by" (in More): the list's own order, or one of these, within each section.
    var SORTS = [
        { k: 'list', label: view.order === 'chrono' ? 'Story order' : 'Release order' },
        { k: 'runtime', label: 'Running time, shortest first' }
    ].concat(JR ? [
        { k: 'rating', label: 'Your rating, highest first' },
        { k: 'watched', label: 'Date watched, latest first' }
    ] : []);
    var sortKey = uiGet('sort', 'list');
    if (!SORTS.some(function (o) { return o.k === sortKey; })) sortKey = 'list';
    var toolbar = el('div', 'toolbar');
    toolbar.setAttribute('aria-label', 'Search and filters');
    toolbar.innerHTML =
        (view.picker ? '<div class="show-wrap"><button class="chip show-btn" type="button" id="show-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="show-panel">' +
            svg('layers') + '<span class="show-lbl"><small>Showing</small><b id="show-name"></b></span>' + svg('chev') + '</button></div>' : '') +
        // Only the search box is a search landmark; the buttons beside it are filters.
        // Phones hide the long labels (.lbl) and show a short one under each icon (.lbl-s).
        '<div class="search" role="search">' + svg('search') + '<label class="sr-only" for="q">Search titles</label>' +
        '<input id="q" type="search" placeholder="Search…  ( / )" autocomplete="off" spellcheck="false"></div>' +
        '<button class="chip" type="button" id="f-main" aria-pressed="false" title="' + (universeKey ? 'Only titles linked to the MCU' : 'Only essential titles') + '">' + svg('star') + '<span class="lbl">' + (universeKey ? 'MCU links' : 'Essential') + '</span><span class="lbl-s" aria-hidden="true">' + (universeKey ? 'Links' : 'Essential') + '</span></button>' +
        '<div class="char-wrap"><button class="chip" type="button" id="f-chars" aria-haspopup="dialog" aria-expanded="false" aria-controls="char-panel" title="Show only titles with the characters you pick">' +
            svg('person') + '<span class="lbl" id="f-chars-lbl">Characters</span><span class="lbl-s" aria-hidden="true">Characters</span><span class="ch-n" id="f-chars-n" hidden></span></button>' +
            '<div class="char-panel" id="char-panel" role="dialog" aria-label="Show titles with these characters" hidden></div></div>' +
        '<button class="chip" type="button" id="f-hide" aria-pressed="false" title="Hide watched and skipped titles">' + svg('eyeoff') + '<span class="lbl">Hide watched</span><span class="lbl-s" aria-hidden="true">Hide seen</span></button>' +
        '<button class="chip" type="button" id="f-notes" aria-pressed="false" title="Show the notes under the titles">' + svg('note') + '<span class="lbl">Notes</span><span class="lbl-s" aria-hidden="true">Notes</span></button>' +
        '<div class="menu"><button class="chip" type="button" id="menu-btn" aria-haspopup="true" aria-expanded="false" aria-controls="menu-panel" title="More: sort, backup, share and reset">' + svg('more') + '<span class="sr-only">More actions</span><span class="lbl-s" aria-hidden="true">More</span></button>' +
        '<div class="menu-panel" id="menu-panel" role="menu" aria-label="More actions" hidden>' +
            '<div class="menu-k" role="presentation">Sort each section by</div>' +
            SORTS.map(function (o) { return '<button type="button" role="menuitemradio" aria-checked="false" data-act="sort" data-sort="' + o.k + '">' + svg('check') + o.label + '</button>'; }).join('') +
            '<hr>' +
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
        var others = UKEYS.filter(function (u) { return u !== 'mcu' && src.some(function (s) { return s.indexOf(u + ':') === 0; }); })
            .map(function (u) { return UNIVERSES[u].label; });
        var name = [mcuName].concat(others).filter(Boolean).join(' + ');
        return name.length > 44 ? (mcuName || 'Custom') + ' + ' + others.length + ' more' : name;
    }
    function applySources(next, linked) {
        next = cleanSources(next);
        if (!next.length) { nothing('Pick at least one thing to show.'); return; }
        if (sameSet(next, selected) && !!linked === linkedOnly && !firstRun && !path) {
            // Saved all the same: another tab may have picked something else since.
            saveSources(next, linked);
            store.remove('mcu-path');
            closeShow();
            return;
        }
        saveSources(next, linked);
        store.remove('mcu-path');
        if (notKept()) return;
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
                (PATHS.length ? '<div class="sp-k">Ready-made paths</div><div class="sp-presets sp-paths"></div>' : '') +
                '<div class="sp-k">MCU</div><div class="sp-urow sp-mcu-row"><label class="sp-check sp-master"><input type="checkbox" data-uni="mcu"><span class="sp-name">Whole MCU</span><span class="sp-n">' + countFor(MCU_ALL, false) + '</span></label><div class="sp-mcu"></div></div>' +
                '<div class="sp-k">Multiverse <a href="connections.html">What does the MCU need? →</a></div><div class="sp-uni"></div>' +
                '<label class="sp-switch"><input type="checkbox" id="sp-linked"><span class="sw" aria-hidden="true"></span><span>Only titles from other universes that link to the MCU</span></label>' +
            '</div>' +
            '<div class="sp-foot"><button class="mini-btn" type="button" data-sp="cancel">Cancel</button><button class="mini-btn primary" type="button" data-sp="apply">Show</button></div>';

        var pre = box.querySelector('.sp-presets');
        PRESETS.forEach(function (p) {
            var b = text('button', 'chip', p.label);
            b.type = 'button';
            b.title = p.tip;
            b.dataset.preset = p.key;
            b.addEventListener('click', function () { applySources(p.src, p.linked); });
            pre.appendChild(b);
        });

        var pathBox = box.querySelector('.sp-paths');
        PATHS.forEach(function (p) {
            var b = text('button', 'chip', p.label);
            b.type = 'button';
            b.title = p.tip + ' (' + p.ids.length + ' titles)';
            b.setAttribute('aria-pressed', String(!!path && path.key === p.key));
            b.addEventListener('click', function () {
                if (!path || path.key !== p.key) { pickPath(p.key); return; }
                store.set('mcu-path', p.key);   // another tab may have left the path since
                closeShow();
            });
            pathBox.appendChild(b);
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
                var c = check(u + ':' + g.key, g.label, COUNT[u + ':' + g.key] || 0, g.title + (g.multi ? '. Several worlds: ' + g.multi : '') + (g.deep ? '. Rarer titles that nothing else needs; left out unless ticked here.' : ''));
                if (g.multi) { c.classList.add('multi'); c.querySelector('.sp-name').insertAdjacentHTML('afterend', '<i class="sp-multi" aria-label="several worlds"></i>'); }
                if (g.deep) c.classList.add('deep');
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
        var p = path ? null : presetOf(src, draftLinked);
        showPanel.querySelectorAll('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!p && p.key === b.dataset.preset)); });
        var n = countFor(src, draftLinked), apply = showPanel.querySelector('[data-sp="apply"]');
        apply.textContent = !src.length ? 'Pick something to show' : n ? 'Show ' + n + ' title' + (n === 1 ? '' : 's') : 'None of these link to the MCU';
        apply.disabled = !n;
    }
    var showBtn = null;
    // A panel that drops below the toolbar can run past the bottom of the window when the page
    // is at the top; the page then moves up until the toolbar sits under the header, which gives
    // the panel its full height. Phones show these panels as sheets, so nothing moves there.
    function makeRoom(panel) {
        var r = panel.getBoundingClientRect();
        if (getComputedStyle(panel).position === 'fixed' || r.bottom <= window.innerHeight - 8) return;
        var tb = panel.closest('.toolbar');
        if (!tb) return;
        var head = parseFloat(getComputedStyle(tb).top) || 0;
        var by = Math.min(tb.getBoundingClientRect().top - head, r.bottom - window.innerHeight + 16);
        if (by > 0) window.scrollBy({ top: by, behavior: 'smooth' });
    }
    // Panels: focus moves in when one opens, Tab stays inside it, and closing it puts focus
    // back on its button (unless something else outside was clicked).
    function focusables(box) {
        return Array.prototype.filter.call(box.querySelectorAll('button, input, a[href], select, textarea, [tabindex]:not([tabindex="-1"])'),
            function (n) { return !n.disabled && n.getClientRects().length > 0; });
    }
    function trapTab(box, e) {
        if (e.key !== 'Tab' || box.hidden) return;
        var f = focusables(box);
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
    function backTo(btn, box) {
        var a = document.activeElement;
        if (!a || a === document.body || box.contains(a)) btn.focus({ preventScroll: true });
    }
    function openShow() {
        closeChars(); closeMenu();
        draft = selected.slice();
        draftLinked = linkedOnly;
        paintShow();
        showPanel.hidden = false;
        showBtn.setAttribute('aria-expanded', 'true');
        document.body.classList.add('show-open');
        makeRoom(showPanel);
        var first = showPanel.querySelector('.sp-presets [aria-pressed="true"]') || showPanel.querySelector('.sp-presets .chip') || showPanel.querySelector('.sp-x');
        if (first) first.focus({ preventScroll: true });
    }
    function closeShow() {
        if (!showPanel || showPanel.hidden) return;
        showPanel.hidden = true;
        showBtn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('show-open');
        backTo(showBtn, showPanel);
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
    // Nothing to list: what is narrowing it, and the ways out.
    var empty = el('div', 'empty');
    empty.appendChild(text('p', '', ''));
    var emptyClear = text('button', 'mini-btn', 'Clear search and filters'), emptyFind = text('button', 'mini-btn', 'Search every title');
    emptyClear.type = emptyFind.type = 'button';
    emptyClear.addEventListener('click', clearFilters);
    emptyFind.addEventListener('click', function () { MCU_SITE.search(emptyFind, filters.q); });
    empty.appendChild(emptyClear);
    empty.appendChild(emptyFind);
    empty.hidden = true;
    function paintEmpty() {
        var on = [];
        if (filters.main) on.push(universeKey ? 'MCU links' : 'Essential');
        if (filters.chars.length) on.push(filters.chars.map(charShort).join(filters.charAll ? ' and ' : ' or '));
        if (filters.hide) on.push('Hide watched');
        setText(empty.firstChild, 'No title in this list matches ' + (filters.q ? '“' + filters.q + '”' + (on.length ? ' with these filters on: ' : '.') : 'these filters: ') + (on.length ? on.join(', ') + '.' : ''));
        setText(emptyClear, !on.length ? 'Clear search' : filters.q ? 'Clear search and filters' : 'Clear filters');
        setHidden(emptyFind, !filters.q || !window.MCU_SITE);
    }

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
                    sIds.forEach(function (t) { if (store.get(key(t.id, 'wt')) !== 'true') { storeOn(t.id, 'wt', true); if (memory) return; store.remove(key(t.id, 'ep')); store.remove(key(t.id, 'sk')); if (window.MCU_SITE && MCU_SITE.journal) MCU_SITE.journal.onWatch(t.id, true); n++; } });
                    try { window.sessionStorage.setItem('mcu-toast', memory ? (n ? 'Only ' + n + ' of these marks were added' : 'Nothing was added') + ': this browser is blocking storage for the site, or it is full.' : n ? 'Added ' + n + ' watched mark' + (n === 1 ? '' : 's') + ' to yours' : 'You had already watched all of these.'); } catch (err) { /* ignore */ }
                }
                leaveShared();
            });
        }
    }

    // While a path is shown, a line says so, with the way back to everything.
    var pathBar = null;
    if (path) {
        pathBar = el('section', 'share-bar path-bar');
        pathBar.setAttribute('aria-label', 'Ready-made path');
        pathBar.innerHTML = '<div class="sb-ic">' + svg('route') + '</div>' +
            '<div class="sb-txt"><b></b><span></span></div>' +
            '<div class="sb-acts"><button class="mini-btn" type="button">Show everything again</button></div>';
        pathBar.querySelector('b').textContent = 'Path: ' + path.label;
        pathBar.querySelector('.sb-txt span').textContent = path.tip + '. ' + path.ids.length + ' titles.';
        pathBar.querySelector('button').addEventListener('click', function () { pickPath(null); });
    }
    var frag = document.createDocumentFragment();
    [shareBar, pathBar, setup, dash, toolbar, list, empty].forEach(function (n) { if (n) frag.appendChild(n); });
    if (heroEnd && heroEnd.nextSibling) app.insertBefore(frag, heroEnd.nextSibling); else app.appendChild(frag);
    if (view.picker) {
        showBtn = document.getElementById('show-btn');
        showPanel = buildShowPanel();
        showBtn.parentNode.appendChild(showPanel);
        document.getElementById('show-name').textContent = path ? (path.short || path.label) : showName(selected, linkedOnly);
        showBtn.title = items.length + ' title' + (items.length === 1 ? '' : 's') + ' · click to change what is shown';
        showBtn.addEventListener('click', function (e) { e.stopPropagation(); if (showPanel.hidden) openShow(); else closeShow(); });
        document.addEventListener('click', function (e) { if (!showPanel.hidden && !showPanel.contains(e.target) && !showBtn.contains(e.target)) closeShow(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !showPanel.hidden) { closeShow(); showBtn.focus(); } });
        showPanel.addEventListener('keydown', function (e) { trapTab(showPanel, e); });
    }

    /* ── Render rows ─────────────────────────────────────── */
    var rowsById = {};
    var sections = [];
    var collapsed = uiGet('collapsed', {});
    function goodFolds(v) { return typeof v !== 'object' || Array.isArray(v) ? {} : v; }
    collapsed = goodFolds(collapsed);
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
        // On a universe page a deep section starts folded until it is opened once (then its
        // state is saved as false). Elsewhere it only shows when picked, so it opens as usual.
        g.deep = !!universeKey && !!DEEP[universeKey + ':' + g.key];
        var shut = Object.prototype.hasOwnProperty.call(collapsed, g.key) ? !!collapsed[g.key] : g.deep;
        if (shut) sec.classList.add('collapsed');
        if (g.deep) sec.classList.add('deep');
        var head = el('div', 'section-head');
        var tog = el('button', 'section-toggle');
        tog.type = 'button';
        tog.setAttribute('aria-expanded', String(!shut));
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
        if (g.deep) {
            var dp = text('span', 'multi-pill deep-pill', 'Rarer');
            dp.title = 'Older, rarer or very short titles that nothing else needs. Not counted in this page’s progress.';
            tog.appendChild(dp);
        }
        tog.appendChild(el('span', 'section-line'));
        var count = text('span', 'section-count', '');
        tog.appendChild(count);
        var all = el('button', 'mini-btn section-all', svg('check') + '<span class="lbl">Mark all</span>');
        all.type = 'button';
        // The toggle sits in a heading, so screen readers can jump from section to section.
        var h2 = el('h2', 'section-h');
        h2.appendChild(tog);
        head.appendChild(h2);
        head.appendChild(all);
        sec.appendChild(head);
        var rows = el('div', 'rows');
        sec.appendChild(rows);
        list.appendChild(sec);

        tog.addEventListener('click', function () {
            // Opened only by a search or the Characters filter: a click folds it, for this search.
            if (sec.classList.contains('peek')) { sec.classList.remove('peek'); g.unpeek = true; tog.setAttribute('aria-expanded', 'false'); return; }
            var isCollapsed = sec.classList.toggle('collapsed');
            tog.setAttribute('aria-expanded', String(!isCollapsed));
            collapsed = goodFolds(uiGet('collapsed', {}));   // with what another tab folded since
            if (isCollapsed) collapsed[g.key] = true; else if (g.deep) collapsed[g.key] = false; else delete collapsed[g.key];
            uiSet('collapsed', collapsed);
        });
        all.addEventListener('click', function () { toggleGroup(g); });

        g.items.forEach(function (t) {
            n += 1;
            var row = buildRow(t, n);
            rows.appendChild(row);
            rowsById[t.id] = row;
        });
        g.el = sec; g.countEl = count; g.allBtn = all; g.tog = tog;
        sections.push(g);
    });

    // Each phase and era has its own colour (see base.css); sections of another universe
    // take that universe's colour.
    function groupColor(k) {
        if (isPreKey(k)) return (UNIVERSES[k.split(':')[1]] || {}).color || 'var(--ph-0)';
        if (view.group === 'phase') return 'var(--ph-' + (PHASES[k] ? k : 0) + ')';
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
        row._skb = skb;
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
        // A released series with known episode counts can be ticked episode by episode.
        var epPanel = null;
        if (t._released && seasonsOf(t)) {
            var eb = el('button', 'ep-btn', svg('tv') + '<span class="ep-n"></span>' + svg('chev'));
            eb.type = 'button';
            eb.setAttribute('aria-expanded', 'false');
            eb.setAttribute('aria-controls', 'ep-' + t.id);
            meta.appendChild(eb);
            row._eb = eb;
            epPanel = el('div', 'ep-panel');
            epPanel.id = 'ep-' + t.id;
            epPanel.hidden = true;
            eb.addEventListener('click', function () {
                buildEp(t, epPanel);
                epPanel.hidden = !epPanel.hidden;
                eb.setAttribute('aria-expanded', String(!epPanel.hidden));
                row.classList.toggle('ep-open', !epPanel.hidden);
                if (!epPanel.hidden) paintEp(t, row);
            });
        }
        // A watched title keeps when it was watched, how often, a rating and a note (site.js).
        var jrPanel = null;
        if (t._released && !shared && JR) {
            var jb = el('button', 'jr-btn', svg('pen') + '<span class="jr-t"></span>');
            jb.type = 'button';
            jb.hidden = true;
            jb.setAttribute('aria-expanded', 'false');
            jb.setAttribute('aria-controls', 'jr-' + t.id);
            jb.title = 'When you watched it, how often, your rating and a note';
            meta.appendChild(jb);
            row._jb = jb;
            jrPanel = el('div', 'jr-panel');
            jrPanel.id = 'jr-' + t.id;
            jrPanel.hidden = true;
            jb.addEventListener('click', function () {
                if (jrPanel.hidden) buildJr(t, jrPanel, row);
                jrPanel.hidden = !jrPanel.hidden;
                jb.setAttribute('aria-expanded', String(!jrPanel.hidden));
                row.classList.toggle('jr-open', !jrPanel.hidden);
            });
        }
        if (viewKey === 'chrono') {
            if (t.setIn) meta.appendChild(text('span', 'set dotted', 'Set: ' + t.setIn));
            if (isMcu(t)) {
                var ph = text('span', 'phase dotted', PHASES[t.phase] && t.phase > 6 ? 'After Secret Wars' : 'Phase ' + t.phase);
                ph.style.color = 'var(--ph-' + t.phase + ')';
                meta.appendChild(ph);
            }
        }
        var ct = el('span', 'char-tags');
        ct.hidden = true;
        meta.appendChild(ct);
        row._ct = ct;
        body.appendChild(meta);
        // In spoiler-free mode (site.js) a note stays blurred until its titles are watched: a
        // title's own note waits for that title, a "why" for the MCU titles it points to.
        if (t.note) { var np = text('p', 'row-note', t.note); np.dataset.spoil = t.id; body.appendChild(np); }
        if (t.why) { var wp = text('p', 'row-note why' + (t.link ? ' linked' : ''), t.why); wp.dataset.spoil = spoilIds(t).join(' '); body.appendChild(wp); }
        // With the notes hidden, they still show on hover over the title.
        title.dataset.note = [t.note, t.why].filter(Boolean).join('\n');
        row._title = title;
        row._ep = epPanel;
        row._jr = jrPanel;
        if (epPanel) body.appendChild(epPanel);
        if (jrPanel) body.appendChild(jrPanel);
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
                // Watching a skipped title takes it off the skipped list, and a whole-title
                // mark replaces any episode ticks.
                if (a[0] === 'wt') {
                    var before = snapshot(t.id), ep = store.get(key(t.id, 'ep'));
                    setWatched(t.id, on);
                    refresh();
                    // Unwatching drops the watch date and count (kept for an Undo or a re-tick).
                    if (!on && !shared) toast('Unmarked “' + t.title + '”', 'Undo', undoTo([before]));
                    // Its row goes out of sight with "Hide watched" on, so that offers the way back too.
                    else if (on && !shared && (ep || filters.hide)) toast('Marked “' + t.title + '” as watched', 'Undo', undoTo([before]));
                    return;
                }
                setOn(t.id, a[0], on);
                refresh();
            });
            actions.appendChild(b);
            row['_' + a[0]] = b;
        });
        row.appendChild(actions);
        return row;
    }

    /* ── Journal: date, times, rating and note ───────────────── */
    // "2026-12-20" -> "Dec 20, 2026"
    function fmtYmd(v) { var p = v.split('-').map(Number); return MONTHS[p[1] - 1] + ' ' + p[2] + ', ' + p[0]; }
    function jrSummary(id) {
        var d = JR.date(id), r = JR.rating(id), n = JR.times(id), bits = [d ? fmtYmd(d) : 'Add date & rating'];
        if (r) bits.push('★ ' + r);
        if (n > 1) bits.push(n + '×');
        return bits.join(' · ');
    }
    function paintJr(t, row) {
        var jb = row._jb;
        if (!jb) return;
        // With storage blocked or full the journal (site.js) can't keep anything, so it isn't offered.
        var on = isOn(t.id, 'wt') && !memory;
        setHidden(jb, !on);
        if (on) {
            var sum = jrSummary(t.id);
            setText(jb.querySelector('.jr-t'), sum);
            setAttr(jb, 'aria-label', 'Your watch notes for ' + t.title + ': ' + sum);
        }
        var p = row._jr;
        if (!on && p && !p.hidden) { p.hidden = true; jb.setAttribute('aria-expanded', 'false'); row.classList.remove('jr-open'); }
    }
    function badgeCheck() { if (window.MCU_BADGES && window.MCU_SITE) MCU_BADGES.check(MCU_SITE.toast); }
    // Built once per row; opening it again only repaints it (a second build would add a second
    // click handler, so a rating tap would set and clear it at once).
    function buildJr(t, panel, row) {
        if (panel.dataset.built) { if (panel._paint) panel._paint(); return; }
        panel.dataset.built = '1';
        var id = t.id, today = JR.today();
        panel.innerHTML =
            '<div class="jr-line">' +
                '<label class="jr-f"><span class="jr-k">Watched on</span><input type="date" class="jr-date" max="' + today + '"></label>' +
                '<div class="jr-f"><span class="jr-k" id="jr-tk-' + id + '">Times watched</span><div class="jr-times" role="group" aria-labelledby="jr-tk-' + id + '">' +
                    '<button type="button" class="jr-step" data-n="-1" aria-label="One time fewer">−</button><output class="jr-n" aria-live="polite"></output>' +
                    '<button type="button" class="jr-step" data-n="1" aria-label="One more time">+</button></div></div>' +
            '</div>' +
            '<div class="jr-f"><span class="jr-k" id="jr-rk-' + id + '">Your rating</span><div class="jr-rate" role="group" aria-labelledby="jr-rk-' + id + '">' +
                [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button type="button" class="jr-r" data-r="' + n + '" aria-label="' + n + ' out of 10">' + n + '</button>'; }).join('') +
            '</div></div>' +
            '<label class="jr-f"><span class="jr-k">Note</span><textarea class="jr-note" rows="2" maxlength="500" placeholder="A few words for yourself"></textarea></label>';
        var date = panel.querySelector('.jr-date'), note = panel.querySelector('.jr-note');
        function paint() {
            date.value = JR.date(id) || '';
            panel.querySelector('.jr-n').textContent = String(JR.times(id));
            panel.querySelector('[data-n="-1"]').disabled = JR.times(id) <= 1;
            var r = JR.rating(id);
            panel.querySelectorAll('.jr-r').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.r) === r)); });
            paintJr(t, row);
        }
        note.value = JR.note(id);
        // A year typed digit by digit passes through dates like 0002-03-15. Those (and days still to
        // come) are not saved; leaving the field puts the saved date back.
        date.addEventListener('change', function () { if (date.value ? JR.valid(date.value) : !date.validity.badInput) { JR.setDate(id, date.value); paint(); } });
        date.addEventListener('blur', function () {
            if (date.value ? !JR.valid(date.value) : date.validity.badInput) nothing(date.value > JR.today() ? 'A watch date can’t be in the future.' : 'That date isn’t valid.');
            paint();
        });
        panel.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b) return;
            if (b.dataset.n) { JR.setTimes(id, JR.times(id) + Number(b.dataset.n)); paint(); badgeCheck(); }
            else if (b.dataset.r) {
                // A second tap on your rating takes it away.
                var r = Number(b.dataset.r);
                JR.setRating(id, JR.rating(id) === r ? 0 : r);
                paint(); badgeCheck();
            }
        });
        note.addEventListener('input', function () { JR.setNote(id, note.value); });
        note.addEventListener('change', badgeCheck);
        panel._paint = function () {
            date.max = JR.today();
            // Every letter typed is saved at once, so what is saved is never behind this box; it is
            // ahead after a change in another tab. (The saved note has no spaces at its ends.)
            if (note.value.trim() !== JR.note(id)) note.value = JR.note(id);
            paint();
        };
        paint();
    }

    /* ── Episode panel ───────────────────────────────────────── */
    // Numbered chips, one row per season. A season label ticks or clears that season, and
    // Shift-click ticks every episode between the last one clicked and this one.
    var lastEp = {};
    function buildEp(t, panel) {
        if (panel.dataset.built) return;
        panel.dataset.built = '1';
        var seasons = seasonsOf(t), idx = 0, html = '';
        seasons.forEach(function (n, si) {
            html += '<div class="ep-season">';
            if (seasons.length > 1) html += '<button type="button" class="ep-s" data-s="' + si + '" title="Tick or clear all of season ' + (si + 1) + '">S' + (si + 1) + '</button>';
            html += '<div class="ep-grid">';
            for (var i = 0; i < n; i++, idx++) html += '<button type="button" class="ep" data-i="' + idx + '" aria-label="' + epName(t, idx) + '">' + (i + 1) + '</button>';
            html += '</div></div>';
        });
        html += '<div class="ep-foot"><span class="ep-tip">Tap an episode once you’ve seen it' + (seasons.length > 1 ? ', or a season to tick all of it' : '') + '. <span class="ep-shift">Shift-click ticks a run.</span></span>' +
            '<button type="button" class="ep-clear">Clear ticks</button></div>';
        panel.innerHTML = html;
        panel.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b || !panel.contains(b)) return;
            var before = epBits(t), bits = before.slice(), wasDone = epCount(before) === before.length;
            if (b.classList.contains('ep')) {
                var i = Number(b.dataset.i), on = !bits[i];
                if (e.shiftKey && lastEp[t.id] != null && lastEp[t.id] !== i) {
                    // From a ticked episode, or to one not ticked yet, it ticks; otherwise it clears.
                    on = bits[lastEp[t.id]] || on;
                    for (var j = Math.min(i, lastEp[t.id]); j <= Math.max(i, lastEp[t.id]); j++) bits[j] = on;
                } else bits[i] = on;
                lastEp[t.id] = i;
            } else if (b.classList.contains('ep-s')) {
                var si = Number(b.dataset.s), start = 0;
                for (var k = 0; k < si; k++) start += seasonsOf(t)[k];
                var end = start + seasonsOf(t)[si], full = bits.slice(start, end).every(Boolean);
                for (var m = start; m < end; m++) bits[m] = !full;
            } else if (b.classList.contains('ep-clear')) {
                var snap = snapshot(t.id);
                saveEp(t, bits.map(function () { return false; }));
                refresh();
                toast('Cleared the episode ticks on “' + t.title + '”', 'Undo', undoTo([snap]));
                return;
            } else return;
            saveEp(t, bits);
            refresh();
            var done = epCount(bits) === bits.length;
            if (done && !wasDone) toast('Every episode ticked: “' + t.title + '” is watched');
        });
    }
    function paintEp(t, row) {
        var eb = row._eb;
        if (!eb) return;
        var bits = epBits(t), done = epCount(bits), total = bits.length, next = done && done < total ? bits.indexOf(false) : -1;
        setText(eb.querySelector('.ep-n'), !done ? total + ' episodes' : done === total ? 'All ' + total + ' episodes' : done + ' of ' + total + ' episodes');
        setProp(eb, 'title', (eb.getAttribute('aria-expanded') === 'true' ? 'Hide' : 'Show') + ' the episodes' + (next >= 0 ? '. Next: ' + epName(t, next).toLowerCase() : ''));
        setVar(eb, '--ep', (total ? done / total * 100 : 0) + '%');
        eb.classList.toggle('part', done > 0 && done < total);
        row.classList.toggle('is-partial', done > 0 && done < total);
        var panel = row._ep;
        if (!panel || !panel.dataset.built || panel.hidden) return;
        panel.querySelectorAll('.ep').forEach(function (b) {
            var i = Number(b.dataset.i);
            setAttr(b, 'aria-pressed', String(bits[i]));
            b.classList.toggle('next', i === next);
        });
        var start = 0;
        panel.querySelectorAll('.ep-s').forEach(function (b, si) {
            var n = seasonsOf(t)[si], part = bits.slice(start, start + n), c = epCount(part);
            b.setAttribute('aria-pressed', String(c === n));
            b.classList.toggle('part', c > 0 && c < n);
            b.setAttribute('aria-label', 'Season ' + (si + 1) + ': ' + c + ' of ' + n + ' ticked. ' + (c === n ? 'Clear' : 'Tick') + ' the whole season');
            start += n;
        });
        var clr = panel.querySelector('.ep-clear');
        // Focus on Clear ticks moves to the first season (or episode) button when it hides.
        if (!done && clr === document.activeElement) { var to = panel.querySelector('.ep-s, button:not(.ep-clear)'); if (to) to.focus(); }
        clr.hidden = !done || shared;
    }

    /* ── State → DOM ──────────────────────────────────────── */
    /* ── Characters (data-characters.js) ───────────────────── */
    // The Characters filter keeps titles with the picked characters: any of them, or all of
    // them together. A small part (a cameo, a credits scene) is marked in the row and, in
    // spoiler-free mode, only counts once that title is watched.
    var CHARS = window.MCU_CHARACTERS || {};
    var CH_LEAD = {}, CH_SMALL = {};
    Object.keys(CHARS).forEach(function (k) {
        CH_LEAD[k] = {}; CH_SMALL[k] = {};
        CHARS[k].lead.forEach(function (id) { CH_LEAD[k][id] = 1; });
        (CHARS[k].small || []).forEach(function (id) { CH_SMALL[k][id] = 1; });
    });
    function charShort(k) { return CHARS[k].label.replace(/ \(.*\)$/, ''); }
    function charPart(k, t) {
        if (CH_LEAD[k][t.id]) return 'lead';
        if (CH_SMALL[k][t.id] && !(window.MCU_SITE && MCU_SITE.spoilers() && !isOn(t.id, 'wt'))) return 'small';
        return null;
    }
    // Only characters with a title in this list are offered.
    var CH_KEYS = Object.keys(CHARS).filter(function (k) { return items.some(function (t) { return CH_LEAD[k][t.id] || CH_SMALL[k][t.id]; }); });

    var filters = {
        q: '',
        main: !!uiGet('main', false),
        hide: !!uiGet('hide', false),
        chars: (function (v) { return Array.isArray(v) ? v : []; })(uiGet('chars', [])).filter(function (k) { return CH_KEYS.indexOf(k) !== -1; }),
        charAll: !!uiGet('charAll', false)
    };
    function charHits(t) { return filters.chars.filter(function (k) { return charPart(k, t); }); }

    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim(); }
    // Search reads each title twice: as words ("spider man") and with the spaces and dots taken
    // out ("spiderman", "shield"), so either way of typing a name finds it. A few short names
    // people use stand for their full titles.
    var ALIAS = {
        mcu: 'marvel cinematic universe', gotg: 'guardians of the galaxy', ff: 'fantastic four', f4: 'fantastic four',
        aos: 'agents of shield', shield: 'agents of shield', tfatws: 'falcon and the winter soldier', fatws: 'falcon and the winter soldier',
        aou: 'age of ultron', iw: 'infinity war', eg: 'endgame', cw: 'civil war', nwh: 'no way home', ffh: 'far from home',
        mom: 'multiverse of madness', wv: 'wandavision', bp: 'black panther', dd: 'daredevil', tasm: 'amazing spider man',
        dofp: 'days of future past', bna: 'born again', cap: 'captain america', yfns: 'your friendly neighborhood spider man',
        sw: 'secret wars', xmen: 'x men', spiderman: 'spider man', antman: 'ant man'
    };
    items.forEach(function (t) {
        var u = UNIVERSES[t.universe] || {};
        t._q = norm(t.title + ' ' + (TYPES[t.type] || {}).label + ' ' + t.date.slice(0, 4) + ' ' + (isMcu(t) ? 'mcu marvel cinematic universe' : u.label || ''));
        t._qc = t._q.replace(/ /g, '');
    });
    // The search, split once per change rather than once per title.
    var qWords = [], qAll = '';
    function setQuery(v) {
        filters.q = v;
        qWords = norm(v).split(' ').filter(Boolean);
        qAll = qWords.join('');
    }
    function wordHit(t, w) {
        if (t._q.indexOf(w) !== -1 || (w.length > 2 && t._qc.indexOf(w) !== -1)) return true;
        var a = Object.prototype.hasOwnProperty.call(ALIAS, w) && ALIAS[w];
        return !!a && (t._q.indexOf(a) !== -1 || t._qc.indexOf(a.replace(/ /g, '')) !== -1);
    }
    var HAS_LETTER = /[^\u0000-\u00bf\u2000-\u2bff\u3000-\u303f]/;
    function queryHit(t) {
        // Letters of a script no title uses (say, Bangla) match nothing; bare punctuation is no search.
        if (!qWords.length) return !HAS_LETTER.test(filters.q);
        // "spider man" also matches "Spider-Man", and "spiderman" or "antman" match too.
        if (qAll.length > 2 && t._qc.indexOf(qAll) !== -1) return true;
        for (var i = 0; i < qWords.length; i++) if (!wordHit(t, qWords[i])) return false;
        return true;
    }

    // A title opened from the site search stays in sight until the filters change.
    var forceId = null;
    function visible(t) {
        if (t.id === forceId) return true;
        if (filters.main && !(universeKey ? t.link : t.main)) return false;
        if (filters.hide && (isOn(t.id, 'wt') || isSkipped(t))) return false;
        if (filters.chars.length) {
            var hits = charHits(t).length;
            if (filters.charAll ? hits < filters.chars.length : !hits) return false;
        }
        return !filters.q || queryHit(t);
    }

    function paintCharTags(t, row) {
        var ct = row._ct;
        if (!filters.chars.length) { setHidden(ct, true); return; }
        var hits = charHits(t);
        setHidden(ct, !hits.length);
        var sig = hits.map(function (k) { return k + ':' + charPart(k, t); }).join(' ');
        if (ct._sig === sig) return;
        ct._sig = sig;
        ct.innerHTML = '';
        hits.forEach(function (k) {
            var small = charPart(k, t) === 'small';
            var tag = text('span', 'char-tag' + (small ? ' small' : ''), charShort(k));
            tag.title = small ? charShort(k) + ' has a small part here, like a cameo or a credits scene' : charShort(k) + ' has a main part here';
            ct.appendChild(tag);
        });
    }

    // Each refresh touches every row, so these only write when the value really changes. Writing
    // the same text or attribute again still makes the browser redo the layout and repaint the list.
    function setText(n, v) { if (n.textContent !== v) n.textContent = v; }
    function setHtml(n, v) { if (n._html !== v) { n.innerHTML = v; n._html = v; } }
    function setAttr(n, k, v) { if (n.getAttribute(k) !== v) n.setAttribute(k, v); }
    function setHidden(n, v) { if (n.hidden !== v) n.hidden = v; }
    function setProp(n, k, v) { if (n[k] !== v) n[k] = v; }
    function setVar(n, k, v) { if (n.style.getPropertyValue(k) !== v) n.style.setProperty(k, v); }
    function setBar(id, pct) {
        var bar = document.getElementById(id);
        if (bar.firstChild.style.width !== pct + '%') bar.firstChild.style.width = pct + '%';
        setAttr(bar, 'aria-valuenow', String(Math.round(pct)));
    }
    function pct(a, b) { return b ? (a / b) * 100 : 0; }

    var CLOCK = svg('clock');
    function paintTime(tm) {
        var a = tm.approx ? '~' : '';
        var note = 'Running time of the released titles here' + (tm.approx ? '. Series are added up from their episodes, so they are approximate' : '') +
            (tm.unknown ? '. ' + tm.unknown + ' title' + (tm.unknown === 1 ? ' has' : 's have') + ' no running time yet and ' + (tm.unknown === 1 ? 'is' : 'are') + ' not counted' : '') + '.';
        var pm = document.getElementById('pt-main'), pa = document.getElementById('pt-all');
        // Both cards read the same way: time left, and the whole when some of it is watched.
        function line(w, l) {
            return CLOCK + '<span>' + (l ? a + fmtMin(l) + ' left' : w ? 'All ' + a + fmtMin(w) + ' watched' : '—') +
                (l && w ? ' <i>of ' + a + fmtMin(w + l) + '</i>' : '') + '</span>';
        }
        setHtml(pm, line(tm.mainW, tm.mainL));
        setHtml(pa, line(tm.allW, tm.allL));
        setProp(pm, 'title', note); setProp(pa, 'title', note);
    }

    var nextItem = null, nextEp = -1, findSig = '';

    // A skipped title stays in the list, dimmed, but never comes up next and is left out of
    // the counts and the time left. A watched mark always wins over a skip.
    function isSkipped(t) { return isOn(t.id, 'sk') && !isOn(t.id, 'wt'); }
    function skip(t, on) {
        if (shared) { setOn(t.id, 'sk', on); return; }
        setOn(t.id, 'sk', on);
        refresh();
        if (on) toast('Skipped “' + t.title + '”. It won’t come up next.', 'Undo', function () {
            // Ticked, or brought back in another tab, since: it isn't skipped any more.
            var still = isOn(t.id, 'sk');
            setOn(t.id, 'sk', false); refresh();
            toast(still ? 'Undone' : 'Nothing undone: it was changed again since.');
        });
        else toast('“' + t.title + '” is back in the list');
    }

    function refresh() {
        var mainTotal = 0, mainDone = 0, allTotal = 0, allDone = 0, upcoming = 0, downloaded = 0, mainUpcoming = 0, unwatched = 0, skipped = 0, partial = 0;
        // Minutes: watched and left, for everything here and for the essential titles.
        var tm = { allW: 0, allL: 0, mainW: 0, mainL: 0, approx: false, unknown: 0 };
        nextItem = null;

        items.forEach(function (t) {
            var wt = isOn(t.id, 'wt'), dl = isOn(t.id, 'dl'), sk = !(wt && t._released) && isOn(t.id, 'sk');
            var row = rowsById[t.id];
            row.classList.toggle('is-watched', wt && t._released);
            row.classList.toggle('is-skipped', sk);
            setAttr(row._wt, 'aria-pressed', String(wt && t._released));
            setAttr(row._dl, 'aria-pressed', String(dl && t._released));
            var skBtn = row._sk;
            setAttr(skBtn, 'aria-pressed', String(sk));
            setProp(skBtn, 'disabled', !!(wt && t._released));
            setAttr(skBtn, 'data-tip', skBtn.disabled ? 'Already watched' : sk ? 'Skipped: click to undo' : 'Skip');
            setHidden(row._skb, !sk);
            if (row.classList.contains('is-next')) row.classList.remove('is-next');
            paintEp(t, row);
            paintJr(t, row);
            paintCharTags(t, row);
            // On a universe page the rarer titles only count in their own section.
            if (universeKey && t.deep) return;
            if (sk) { skipped++; return; }
            if (!t._released) { upcoming++; if (t.main) mainUpcoming++; return; }
            allTotal++; if (wt) allDone++; if (dl) downloaded++;
            if (t.main) { mainTotal++; if (wt) mainDone++; }
            // A series part-way through counts its ticked episodes as watched time.
            var seen = wt ? 1 : 0;
            if (!wt && seasonsOf(t)) { var eb = epBits(t), ec = epCount(eb); if (ec) { seen = ec / eb.length; partial++; } }
            var rt = runtimeOf(t);
            if (!rt) tm.unknown++;
            else {
                if (rt.approx) tm.approx = true;
                tm.allW += rt.min * seen; tm.allL += rt.min * (1 - seen);
                if (t.main) { tm.mainW += rt.min * seen; tm.mainL += rt.min * (1 - seen); }
            }
            if (!wt) { unwatched++; if (!nextItem && visible(t)) nextItem = t; }
        });

        setHtml(document.getElementById('pv-main'), '<strong>' + mainDone + '</strong> / ' + mainTotal);
        setHtml(document.getElementById('pv-all'), '<strong>' + allDone + '</strong> / ' + allTotal);
        setBar('pb-main', pct(mainDone, mainTotal));
        setBar('pb-all', pct(allDone, allTotal));
        setText(document.getElementById('ps-main'), Math.round(pct(mainDone, mainTotal)) + '% done' +
            (mainUpcoming ? ' · ' + mainUpcoming + ' more coming' : ''));
        setText(document.getElementById('ps-all'), Math.round(pct(allDone, allTotal)) + '% done' + (partial ? ' · ' + partial + ' in progress' : '') + (downloaded ? ' · ' + downloaded + ' downloaded' : '') +
            (upcoming ? ' · ' + upcoming + ' coming' : '') + (skipped ? ' · ' + skipped + ' skipped' : ''));

        paintTime(tm);

        // Up next
        var nt = document.getElementById('next-title'), ns = document.getElementById('next-sub'), nb = document.getElementById('next-btn'), sb = document.getElementById('skip-btn');
        // Keyboard focus on Watched or Skip stays in Up next when the last title goes and they hide.
        var nextFocus = nb.contains(document.activeElement) || sb.contains(document.activeElement);
        nextEp = -1;
        if (nextItem && seasonsOf(nextItem)) {
            var nbits = epBits(nextItem);
            if (epCount(nbits)) nextEp = nbits.indexOf(false);
        }
        var nbl = nb.querySelector('span');
        if (nextItem) {
            nt.textContent = nextItem.title;
            if (nextEp >= 0) {
                // A series part-way through: the next episode comes up, and the button ticks it.
                var nbits2 = epBits(nextItem);
                ns.textContent = epName(nextItem, nextEp) + ' next · ' + epCount(nbits2) + ' of ' + nbits2.length + ' seen';
                nbl.textContent = epName(nextItem, nextEp, true);
                nb.title = 'Mark ' + epName(nextItem, nextEp).toLowerCase() + ' as watched';
            } else {
                ns.textContent = (TYPES[nextItem.type] || {}).label + ' · ' + fmtDate(nextItem) + (isMcu(nextItem) ? (nextItem.main ? ' · Essential' : ' · Optional') : (universeKey ? '' : ' · ' + UNIVERSES[nextItem.universe].label) + (nextItem.link ? ' · ' + linkLabel(nextItem) : ''));
                nbl.textContent = 'Watched';
                nb.title = 'Mark as watched';
            }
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
        if (nextFocus && nb.hidden) nt.focus();

        // Sections. While a search or the Characters filter is on, a folded section with hits
        // shows them (the fold itself is kept for later).
        var finding = qWords.length > 0 || filters.chars.length > 0 || forceId != null;
        var sig = [qAll, filters.chars, filters.charAll, forceId].join('|');
        if (sig !== findSig) { findSig = sig; sections.forEach(function (g) { g.unpeek = false; }); }
        sections.forEach(function (g) {
            var total = 0, done = 0, shown = 0, shownRel = [];
            g.items.forEach(function (t) {
                var show = visible(t);
                setHidden(rowsById[t.id], !show);
                if (show) shown++;
                if (t._released && !isSkipped(t)) {
                    total++; if (isOn(t.id, 'wt')) done++;
                    if (show) shownRel.push(t);
                }
            });
            setHidden(g.el, shown === 0);
            var peek = finding && shown > 0 && g.el.classList.contains('collapsed') && !g.unpeek;
            g.el.classList.toggle('peek', peek);
            setAttr(g.tog, 'aria-expanded', String(!g.el.classList.contains('collapsed') || peek));
            setText(g.countEl, total ? done + ' / ' + total : g.items.some(function (t) { return t._released; }) ? 'Skipped' : 'Upcoming');
            var complete = total > 0 && done === total;
            g.el.classList.toggle('done', complete);
            setProp(g.allBtn, 'disabled', total === 0);
            var shownDone = shownRel.length > 0 && shownRel.every(function (t) { return isOn(t.id, 'wt'); });
            if (!shownRel.length) shownDone = complete;
            complete = shownDone;
            setText(g.allBtn.querySelector('.lbl'), complete ? 'Unmark all' : 'Mark all');
            setAttr(g.allBtn, 'aria-label', (complete ? 'Unmark all in ' : 'Mark all watched in ') + g.label + ' ' + g.title);
        });
        // Saga dividers follow their first section's visibility.
        sections.forEach(function (g, i) {
            if (!g.sagaEl) return;
            var any = false;
            for (var j = i; j < sections.length && (j === i || !sections[j].sagaEl); j++) if (!sections[j].el.hidden) any = true;
            setHidden(g.sagaEl, !any);
        });
        setHidden(empty, sections.some(function (g) { return !g.el.hidden; }));
        if (!empty.hidden) paintEmpty();

        var foot = document.getElementById('total-count');
        if (foot) setText(foot, String(items.length));
        if (window.MCU_SITE) { MCU_SITE.paint(); if (fNotes) paintNotes(); }
        // In spoiler-free mode an open Characters panel counts with marks from another tab too.
        if (chPanel && !chPanel.hidden) paintCharPanel();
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
        var gName = view.group === 'set' || g.pre ? g.title.replace(/ \(.*\)$/, '') : USECTIONS[g.key] ? g.title.replace(/ · story order$/, '') : g.label;
        if (allDone && !window.confirm('Mark ' + target.length + ' title' + (target.length === 1 ? '' : 's') + ' in ' + gName + ' as unwatched?')) return;
        var before = target.map(function (t) { return snapshot(t.id); });
        target.forEach(function (t) { setWatched(t.id, !allDone); });
        refresh();
        var what = target.length + ' title' + (target.length === 1 ? '' : 's') + (filtered ? ' shown' : '') + ' in ' + gName;
        toast((allDone ? 'Unmarked ' : 'Marked ') + what, 'Undo', undoTo(before));
    }

    // Release state and countdowns are worked out for the day the page was opened. If the
    // page stays open past midnight, reload it so new releases unlock and countdowns move.
    var loadedDay = today().getTime();
    // With storage blocked a reload would lose the marks, so the page is left as it is.
    // Nor in the middle of typing, or with a panel or dialog open: that waits until it's done.
    var lastInput = 0;
    ['keydown', 'input'].forEach(function (n) { document.addEventListener(n, function () { lastInput = Date.now(); }, true); });
    function inUse() {
        return Date.now() - lastInput < 30000 || (showPanel && !showPanel.hidden) || !chPanel.hidden || document.documentElement.classList.contains('sx-lock');
    }
    function checkDay() { if (!memory && today().getTime() !== loadedDay && !inUse()) window.location.reload(); }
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
        qTimer = setTimeout(function () { setQuery(q.value.trim()); forceId = null; refresh(); }, 80);
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { q.value = ''; setQuery(''); refresh(); q.blur(); } });
    // The whole box (its icon too) puts the cursor in the field.
    q.parentNode.addEventListener('click', function (e) { if (e.target !== q) q.focus(); });
    document.addEventListener('keydown', function (e) {
        if (e.key === '/' && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey &&
            !document.documentElement.classList.contains('sx-lock') && !document.activeElement.isContentEditable &&
            !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    });
    fMain.addEventListener('click', function () {
        filters.main = !filters.main; forceId = null; fMain.setAttribute('aria-pressed', String(filters.main)); uiSet('main', filters.main); refresh();
    });
    fHide.addEventListener('click', function () {
        filters.hide = !filters.hide; forceId = null; fHide.setAttribute('aria-pressed', String(filters.hide)); uiSet('hide', filters.hide); refresh();
    });

    // Characters: a panel of name chips under the Characters button.
    var chBtn = document.getElementById('f-chars'), chPanel = document.getElementById('char-panel');
    if (!CH_KEYS.length) chBtn.parentNode.hidden = true;
    function clearFilters() {
        clearTimeout(qTimer);
        q.value = ''; setQuery('');
        filters.main = filters.hide = false; filters.chars = []; forceId = null;
        fMain.setAttribute('aria-pressed', 'false'); fHide.setAttribute('aria-pressed', 'false');
        uiSet('main', false); uiSet('hide', false);
        saveChars(); paintCharBtn(); paintCharPanel(); refresh();
        // On a touch screen this would pop the keyboard up.
        if (!window.matchMedia || !window.matchMedia('(pointer: coarse)').matches) q.focus({ preventScroll: true });
    }
    function saveChars() { uiSet('chars', filters.chars); uiSet('charAll', filters.charAll); }
    function paintCharBtn() {
        var n = filters.chars.length;
        chBtn.setAttribute('aria-pressed', String(n > 0));
        document.getElementById('f-chars-lbl').textContent = !n ? 'Characters' : n === 1 ? charShort(filters.chars[0]) : n + ' characters';
        var cn = document.getElementById('f-chars-n');
        cn.hidden = !n; cn.textContent = String(n);
        chBtn.title = n ? 'Showing titles with ' + filters.chars.map(charShort).join(filters.charAll ? ' and ' : ' or ') : 'Show only titles with the characters you pick';
    }
    function buildChars() {
        chPanel.innerHTML =
            '<div class="sp-top"><b>Titles with…</b><button type="button" class="sp-x" data-cp="close" aria-label="Close">' + svg('x') + '</button></div>' +
            '<div class="cp-find">' + svg('search') + '<input type="search" placeholder="Find a character" aria-label="Find a character" autocomplete="off" spellcheck="false"></div>' +
            '<div class="cp-mode" role="group" aria-label="When you pick more than one"><button type="button" data-mode="any">Any of them</button><button type="button" data-mode="all">All of them together</button></div>' +
            '<div class="sp-scroll"><div class="cp-list"></div><p class="cp-none" hidden>No character by that name in this list.</p><p class="cp-note">A dashed outline in the list marks a small part, like a cameo or a credits scene.</p></div>' +
            '<div class="sp-foot"><button type="button" class="mini-btn" data-cp="clear">Clear</button><button type="button" class="mini-btn primary" data-cp="close">Done</button></div>';
        var list = chPanel.querySelector('.cp-list');
        CH_KEYS.forEach(function (k) {
            var b = el('button', 'cp-ch');
            b.type = 'button';
            b.dataset.ch = k;
            b.title = [CHARS[k].label].concat(CHARS[k].names || []).join(' · ');
            b.appendChild(text('span', '', charShort(k)));
            b.appendChild(text('small', '', ''));
            list.appendChild(b);
        });
        // Narrows the chips to names that start with what was typed (any word of any name).
        var find = chPanel.querySelector('.cp-find input');
        find.addEventListener('input', function () {
            var q = find.value.trim().toLowerCase().replace(/[^a-z0-9' -]/g, '');
            var shown = 0;
            chPanel.querySelectorAll('.cp-ch').forEach(function (b) {
                var c = CHARS[b.dataset.ch];
                var all = [c.label].concat(c.names || []).map(function (n) { return n.toLowerCase(); });
                var hay = ' ' + all.join(' ').replace(/[^a-z0-9' ]/g, ' ');
                var qn = q.replace(/[^a-z0-9]/g, '');
                var ok = !q && !HAS_LETTER.test(find.value) || !!q && (hay.indexOf(' ' + q) !== -1 ||
                    all.some(function (n) { return n.replace(/[^a-z0-9]/g, '').indexOf(qn) === 0; }));
                b.hidden = !ok;
                if (ok) shown++;
            });
            chPanel.querySelector('.cp-none').hidden = shown > 0;
        });
        find.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && find.value) { e.stopPropagation(); find.value = ''; find.dispatchEvent(new Event('input')); }
            if (e.key === 'Enter') {
                e.preventDefault();
                if (!find.value.trim()) return;
                var only = Array.prototype.filter.call(chPanel.querySelectorAll('.cp-ch'), function (b) { return !b.hidden; });
                // A chip whose own name starts with the text wins over a team that only lists it.
                var q = find.value.trim().toLowerCase();
                var best = only.filter(function (b) { return CHARS[b.dataset.ch].label.toLowerCase().indexOf(q) === 0; })[0] || only[0];
                if (best) best.click();
            }
        });
        chPanel.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b) return;
            if (b.dataset.cp === 'close') { closeChars(); chBtn.focus(); return; }
            if (b.dataset.cp === 'clear') filters.chars = [];
            else if (b.dataset.mode) filters.charAll = b.dataset.mode === 'all';
            else if (b.dataset.ch) {
                var i = filters.chars.indexOf(b.dataset.ch);
                if (i === -1) filters.chars.push(b.dataset.ch); else filters.chars.splice(i, 1);
            } else return;
            forceId = null;
            saveChars(); paintCharBtn(); paintCharPanel(); refresh();
        });
    }
    function paintCharPanel() {
        if (!chPanel.firstChild) return;
        chPanel.querySelectorAll('.cp-ch').forEach(function (b) {
            var k = b.dataset.ch, n = items.filter(function (t) { return charPart(k, t); }).length;
            b.setAttribute('aria-pressed', String(filters.chars.indexOf(k) !== -1));
            b.querySelector('small').textContent = String(n);
            b.setAttribute('aria-label', charShort(k) + ', ' + n + ' title' + (n === 1 ? '' : 's'));
        });
        var mode = chPanel.querySelector('.cp-mode');
        mode.hidden = filters.chars.length < 2;
        mode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.mode === 'all') === filters.charAll)); });
        chPanel.querySelector('[data-cp="clear"]').disabled = !filters.chars.length;
    }
    function openChars() {
        closeShow(); closeMenu();
        if (!chPanel.firstChild) buildChars();
        paintCharPanel();
        chPanel.hidden = false;
        chBtn.setAttribute('aria-expanded', 'true');
        document.body.classList.add('chars-open');
        makeRoom(chPanel);
        // The find box takes focus, except after a tap on a touch screen, where it would pop the keyboard up.
        var first = chTouch
            ? (chPanel.querySelector('.cp-ch[aria-pressed="true"]') || chPanel.querySelector('.cp-ch'))
            : chPanel.querySelector('.cp-find input');
        if (first) first.focus({ preventScroll: true });
    }
    function closeChars() {
        if (chPanel.hidden) return;
        chPanel.hidden = true;
        chBtn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('chars-open');
        backTo(chBtn, chPanel);
    }
    chPanel.addEventListener('keydown', function (e) { trapTab(chPanel, e); });
    var chTouch = false;
    chBtn.addEventListener('pointerdown', function (e) { chTouch = e.pointerType === 'touch'; });
    chBtn.addEventListener('keydown', function () { chTouch = false; });
    chBtn.addEventListener('click', function (e) { e.stopPropagation(); if (chPanel.hidden) openChars(); else closeChars(); });
    document.addEventListener('click', function (e) { if (!chPanel.hidden && !chPanel.contains(e.target) && !chBtn.contains(e.target)) closeChars(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !chPanel.hidden) { closeChars(); chBtn.focus(); } });
    // A small part counts only when watched in spoiler-free mode, so the counts move with it.
    document.addEventListener('mcu-spoilers', function () { paintCharPanel(); refresh(); });
    paintCharBtn();

    document.getElementById('next-btn').addEventListener('click', function () {
        if (!nextItem) return;
        var t = nextItem, before = snapshot(t.id);
        if (nextEp >= 0) {
            var bits = epBits(t), name = epName(t, nextEp);
            bits[nextEp] = true;
            saveEp(t, bits);
            refresh();
            toast(epCount(bits) === bits.length ? 'That was the last episode: “' + t.title + '” is watched' : 'Ticked ' + name.charAt(0).toLowerCase() + name.slice(1) + ' of “' + t.title + '”', 'Undo', undoTo([before]));
            return;
        }
        setWatched(t.id, true);
        refresh();
        toast('Marked “' + t.title + '” as watched', 'Undo', undoTo([before]));
    });
    document.getElementById('skip-btn').addEventListener('click', function () { if (nextItem) skip(nextItem, true); });
    document.getElementById('next-title').addEventListener('click', function () {
        if (!nextItem) return;
        var row = rowsById[nextItem.id], sec = row.closest('.section');
        if (sec.classList.contains('collapsed') && !sec.classList.contains('peek')) sec.querySelector('.section-toggle').click();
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
        if (open) { closeShow(); closeChars(); }
        panel.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        if (open) { makeRoom(panel); panel.querySelector('button').focus({ preventScroll: true }); }
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { closeMenu(); menuBtn.focus(); } });
    // Arrow keys, Home and End move through the menu; Tab leaves it and closes it.
    panel.addEventListener('keydown', function (e) {
        var f = Array.prototype.filter.call(panel.querySelectorAll('[role="menuitem"], [role="menuitemradio"]'), function (b) { return !b.disabled; });
        var i = f.indexOf(document.activeElement), to = -1;
        if (e.key === 'ArrowDown') to = (i + 1) % f.length;
        else if (e.key === 'ArrowUp') to = (i - 1 + f.length) % f.length;
        else if (e.key === 'Home') to = 0;
        else if (e.key === 'End') to = f.length - 1;
        else if (e.key === 'Tab') { closeMenu(); return; }
        else return;
        e.preventDefault();
        f[to].focus();
    });
    menuBtn.addEventListener('keydown', function (e) {
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && panel.hidden) { e.preventDefault(); menuBtn.click(); if (e.key === 'ArrowUp') { var all = panel.querySelectorAll('[role="menuitem"]'); all[all.length - 1].focus(); } }
    });
    panel.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-act]');
        if (!b) return;
        closeMenu();
        menuBtn.focus({ preventScroll: true });
        ACTIONS[b.dataset.act](b);
    });

    function progressKeys() { return store.keys().filter(function (k) { return k && k.indexOf(PREFIX) === 0; }); }

    function sortVal(t) {
        if (sortKey === 'runtime') { var r = runtimeOf(t); return r ? r.min : Infinity; }
        if (sortKey === 'rating') return -(JR.rating(t.id) || 0);
        if (sortKey === 'watched') { var d = isOn(t.id, 'wt') && JR.date(t.id); return d ? -Number(d.replace(/-/g, '')) : Infinity; }
        return 0;
    }
    function applySort() {
        sections.forEach(function (g) {
            var list = g.items.slice();
            if (sortKey !== 'list') {
                var v = {};
                list.forEach(function (t) { v[t.id] = sortVal(t); });
                list.sort(function (a, b) { return v[a.id] === v[b.id] ? 0 : v[a.id] < v[b.id] ? -1 : 1; });
            }
            var box = g.el.querySelector('.rows');
            list.forEach(function (t, i) { if (box.children[i] !== rowsById[t.id]) box.insertBefore(rowsById[t.id], box.children[i] || null); });
        });
        panel.querySelectorAll('[data-sort]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.sort === sortKey)); });
    }

    // A reset clears what the browser has saved too, when newer marks are only in memory (storage
    // full); otherwise the old marks would be back with the next page.
    function wipe(k) {
        store.remove(k);
        if (memory) { try { window.localStorage.removeItem(k); } catch (e) { /* blocked: nothing saved */ } }
    }
    // Clears the saved keys given and returns an Undo for them, or nothing while marks are only in
    // memory. A title marked again since (here or in another tab) keeps its newer marks.
    function clear(keys, forget) {
        var old = {}, after = {}, both = !!memory, badges = store.get('mcu-badges-seen');
        function split(k) { var m = /^(.+)-([a-z]+)$/.exec(k.slice(PREFIX.length)); return m && MARKS.indexOf(m[2]) !== -1 ? m[1] : null; }
        function now(id) { return snapshot(id).v.join('|'); }
        keys.forEach(function (k) { old[k] = store.get(k); wipe(k); });
        keys.forEach(function (k) { var id = split(k); if (id) after[id] = now(id); });
        var recall = forget && JR ? JR.forget() : null;
        if (both || memory) return null;
        return function () {
            var left = {};
            Object.keys(after).forEach(function (id) { if (now(id) !== after[id]) left[id] = 1; });
            keys.forEach(function (k) {
                var id = split(k);
                if (id ? left[id] : store.get(k) != null) return;
                if (old[k] != null) store.set(k, old[k]);
            });
            if (recall) recall();
            // The badges that come back were announced before.
            if (badges != null) store.set('mcu-badges-seen', badges);
            var n = Object.keys(left).length;
            refresh(); applySort(); badgeCheck(); paintOpenJr();
            toast('Undone' + (n ? ', except for ' + n + ' title' + (n === 1 ? '' : 's') + ' changed since' : ''));
        };
    }
    function cleared(msg, undo) { toast(msg, undo ? 'Undo' : null, undo); }
    // For a click that changed nothing: an Undo still on the screen stays, and this is said above it.
    function nothing(msg) {
        var waits = toastEl.classList.contains('show') && toastEl.querySelector('.toast-action');
        if (waits && window.MCU_SITE) MCU_SITE.toast(msg); else toast(msg);
    }
    var ACTIONS = {
        sort: function (b) {
            var same = sortKey === b.dataset.sort;
            sortKey = b.dataset.sort;
            uiSet('sort', sortKey);
            applySort();
            (same ? nothing : toast)(sortKey === 'list' ? 'Back to ' + SORTS[0].label.toLowerCase() : 'Each section sorted by ' + b.textContent.replace(/,.*$/, '').toLowerCase());
        },
        // Backups live in site.js, so the Settings button in the header does the same on every page.
        export: function () { if (window.MCU_SITE) MCU_SITE.backup(); },
        import: function () { if (window.MCU_SITE) MCU_SITE.restore(menuBtn); },
        link: function () {
            var ids = TITLES.filter(function (t) { return isOn(t.id, 'wt'); }).map(function (t) { return t.id; });
            if (!ids.length) { nothing('Mark a title as watched first, then share your progress.'); return; }
            var url = new URL('index.html', window.location.href);
            url.search = ''; url.hash = 'share=' + encodeShare(ids);
            var s = url.toString();
            copy(s).then(function () { toast('Share link copied (' + ids.length + ' watched title' + (ids.length === 1 ? '' : 's') + ')'); },
                function () { window.prompt('Copy your share link:', s); });
        },
        share: function () {
            // Counted like the progress bars: a universe page leaves its rarer titles out.
            var all = items.filter(function (t) { return t._released && !isSkipped(t) && !(universeKey && t.deep); }), wl = all.filter(function (t) { return isOn(t.id, 'wt'); }), w = wl.length;
            var main = all.filter(function (t) { return t.main; }), mw = main.filter(function (t) { return isOn(t.id, 'wt'); }).length;
            var mins = wl.reduce(function (n, t) { var r = runtimeOf(t); return n + (r ? r.min : 0); }, 0);
            var msg = 'MCU Watchlist (' + view.name + '): ' + w + '/' + all.length + ' titles watched (' + Math.round(pct(w, all.length)) + '%), ' + mainLabel.charAt(0).toLowerCase() + mainLabel.slice(1) + ' ' +
                mw + '/' + main.length + (mins ? ', about ' + fmtMin(mins) + ' of watching' : '') + '.';
            copy(msg).then(function () { toast('Copied: ' + msg); }, function () { window.prompt('Copy your summary:', msg); });
        },
        'reset-wt': function () {
            var keys = progressKeys().filter(function (k) { return /-(wt|ep|dt|n)$/.test(k); });
            if (!keys.length && !memory) { nothing('There is nothing to clear.'); return; }
            if (!window.confirm('Clear every “watched” mark, episode tick and watch date? Downloads, ratings and notes are kept. This affects all views.')) return;
            var undo = clear(keys, true);
            refresh(); applySort(); badgeCheck(); cleared('Watched marks cleared', undo);
        },
        'reset-sk': function () {
            var n = progressKeys().filter(function (k) { return /-sk$/.test(k); });
            if (!n.length) { nothing('Nothing is skipped.'); return; }
            if (!window.confirm('Bring back all ' + n.length + ' skipped title' + (n.length === 1 ? '' : 's') + '? This affects all views.')) return;
            var undo = clear(n);
            refresh(); cleared('Skipped titles are back', undo);
        },
        'reset-all': function () {
            if (!progressKeys().length && !memory) { nothing('There is nothing to clear.'); return; }
            if (!window.confirm('Reset ALL progress (watched, downloaded, skipped, dates, ratings and notes) in every view? Consider exporting a backup first.')) return;
            var undo = clear(progressKeys(), true);
            refresh(); applySort(); badgeCheck(); cleared('All progress reset', undo);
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
    var toastTimer, toastWaited = false;
    function toast(msg, actionLabel, onAction) {
        toastWaited = false;
        toastEl.textContent = msg;
        if (actionLabel) {
            var b = el('button', 'toast-action');
            b.type = 'button';
            b.textContent = actionLabel;
            b.addEventListener('click', function () {
                hideToast();
                onAction();
            });
            toastEl.appendChild(b);
        }
        // The site's own toast (a badge, say) sits above this one, so an Undo here stays in reach.
        document.body.style.setProperty('--toast-up', (toastEl.offsetHeight + 10) + 'px');
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(actionLabel ? expire : hideToast, actionLabel ? 6000 : 2600);
    }
    // Settings or the site search (site.js) covers it: an Undo waits there, and stays a few seconds
    // more once that is closed.
    function expire() {
        var covered = document.documentElement.classList.contains('sx-lock');
        toastWaited = covered || toastWaited;
        if (covered) toastTimer = setTimeout(expire, 250);
        else if (toastWaited) { toastWaited = false; toastTimer = setTimeout(expire, 5000); }
        else hideToast();
    }
    // A hidden toast keeps no button that Tab could still reach.
    function hideToast() {
        clearTimeout(toastTimer);
        toastEl.classList.remove('show');
        document.body.style.removeProperty('--toast-up');
        toastTimer = setTimeout(function () {
            var b = toastEl.querySelector('.toast-action');
            if (b && !toastEl.classList.contains('show')) b.remove();
        }, 300);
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
    window.addEventListener('resize', headerOffset);

    // Keep several open tabs/pages in sync.
    // A reset in another tab changes hundreds of keys at once: one refresh per frame is enough.
    var syncFrame = 0;
    window.addEventListener('storage', function (e) {
        if (e.key && e.key.indexOf(PREFIX) !== 0) return;
        if (syncFrame) return;
        syncFrame = window.requestAnimationFrame(function () {
            syncFrame = 0;
            refresh();
            paintOpenJr();
        });
    });
    // An open notes panel shows what the other tab saved.
    function paintOpenJr() { items.forEach(function (t) { var p = rowsById[t.id]._jr; if (p && !p.hidden && p._paint) p._paint(); }); }
    // Back or Forward can bring the page back just as it was left. Marks made meanwhile are read
    // again; a change to what the list shows, or to a setting, needs the page rebuilt.
    function listSetup() { return [SRC_KEY, 'mcu-path', 'mcu-theme', 'mcu-spoilers', 'mcu-ui-notes'].map(function (k) { return store.get(k); }).join('|'); }
    var leftWith = '';
    window.addEventListener('pagehide', function () { leftWith = listSetup(); });
    window.addEventListener('pageshow', function (e) {
        if (!e.persisted) return;
        if (listSetup() !== leftWith) { window.location.reload(); return; }
        checkDay();
        refresh();
        paintOpenJr();
    });
    // A mark made in the site search (site.js).
    window.addEventListener('mcu-watched', function () { refresh(); });

    /* ── #t=<id>: open the list at one title (from the site search) ── */
    var BY_ID = {};
    TITLES.forEach(function (t) { BY_ID[t.id] = t; });
    function jumpTo(id) {
        if (!Object.prototype.hasOwnProperty.call(BY_ID, id)) return;
        var t = BY_ID[id], row = rowsById[id];
        if (!row) {
            // The title isn't in what this list shows: offer to add its part and come back to it.
            if (!view.picker) return;
            var s = srcOf(t);
            // A ready-made path hides everything else, so adding the title's part means leaving it.
            toast('“' + t.title + '” isn’t in the ' + (path ? 'path' : 'list') + ' you’re showing.', path ? 'Show everything' : 'Add it', function () {
                selected = cleanSources(selected.concat(s));
                if (linkedOnly && !isMcu(t) && !t.link) linkedOnly = false;
                saveSources(selected, linkedOnly);
                store.remove('mcu-path');
                if (notKept()) return;
                try { window.sessionStorage.setItem('mcu-scroll', String(window.scrollY)); } catch (e) { /* ignore */ }
                window.location.reload();
            });
            return;
        }
        // forceId keeps it in sight, even in a folded section (which stays folded for later).
        forceId = id;
        findSig = '';
        refresh();
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash', 'found');
        setTimeout(function () { row.classList.remove('found'); }, 2600);
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* ignore */ }
    }
    function hashJump() {
        var m = /^#t=([a-z0-9_]+)$/i.exec(window.location.hash);
        if (m) jumpTo(m[1]);
        var c = /^#c=([a-z0-9-]+)$/i.exec(window.location.hash);
        if (c && Object.prototype.hasOwnProperty.call(CHARS, c[1])) showChar(c[1]);
    }
    // #c=<character>: the list filtered to one character (from the site search). If some of
    // their titles are in parts of the list that aren't shown, offer to add those parts.
    function showChar(k) {
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* ignore */ }
        var ids = CHARS[k].lead.concat((CHARS[k].small || []).filter(function (id) { return !(window.MCU_SITE && MCU_SITE.spoilers() && !isOn(id, 'wt')); }));
        var missing = ids.filter(function (id) { return BY_ID[id] && !BY_ID[id].deep && !rowsById[id]; });
        if (CH_KEYS.indexOf(k) !== -1) {
            filters.chars = [k];
            // Words left in the list's own search box would hide them again.
            clearTimeout(qTimer); q.value = ''; setQuery('');
            forceId = null;
            saveChars(); paintCharBtn(); paintCharPanel(); refresh();
            window.scrollTo({ top: listTop(), behavior: 'smooth' });
        }
        if (missing.length && view.picker) {
            var add = cleanSources(selected.concat(missing.map(function (id) { return srcOf(BY_ID[id]); })));
            var shown = ids.some(function (id) { return rowsById[id]; });
            toast((shown ? missing.length + ' more title' + (missing.length === 1 ? '' : 's') + ' with ' : 'The titles with ') + charShort(k) + ' ' + (missing.length === 1 && shown ? 'isn’t' : 'aren’t') + ' in the ' + (path ? 'path' : 'list') + ' you’re showing.', path ? 'Show everything' : 'Add ' + (missing.length === 1 ? 'it' : 'them'), function () {
                if (linkedOnly && missing.some(function (id) { var t = BY_ID[id]; return !isMcu(t) && !t.link; })) linkedOnly = false;
                saveSources(add, linkedOnly);
                store.remove('mcu-path');
                if (notKept()) return;
                try { window.history.replaceState(null, '', window.location.pathname + window.location.search + '#c=' + k); } catch (e) { /* ignore */ }
                window.location.reload();
            });
        } else if (CH_KEYS.indexOf(k) === -1) nothing('None of the titles with ' + charShort(k) + ' are on this page.');
    }
    window.addEventListener('hashchange', hashJump);

    refresh();
    applySort();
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
    if (/^#[tc]=/.test(window.location.hash)) setTimeout(hashJump, 60);
})();
