/* Tools for every page, loaded right after nav.js:
 *  - Search (the magnifier, Ctrl/Cmd+K, or "/" on pages without a list search): every title
 *    from every universe, plus the pages of the site. A result opens its list at that title.
 *  - Settings (the gear): spoiler-free mode, and backing up or restoring everything saved
 *    in this browser.
 * Spoiler-free mode: any element with data-spoil="<id> <id>…" is blurred until every title it
 * names is watched. A tap shows it. Pages only add the attribute; this file does the rest.
 * Also: the watch journal (dates, rewatches, ratings, notes), the site toast (with an optional
 * Undo button), a warning when the browser's storage is full, and the offline service worker.
 * Exposes window.MCU_SITE. */
(function () {
    'use strict';
    var root = document.documentElement;
    var PREFIX = 'mcu-global-';
    var SPOIL_KEY = 'mcu-spoilers';
    function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) {
        try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); return true; } catch (e) { return false; }
    }
    function allKeys() {
        var out = [];
        try { for (var i = 0; i < window.localStorage.length; i++) out.push(window.localStorage.key(i)); } catch (e) { /* blocked */ }
        return out.filter(Boolean);
    }
    function watched(id) { return get(PREFIX + id + '-wt') === 'true'; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function svg(paths) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>'; }
    var I = {
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        page: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
        down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
        up: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
    };

    /* ── Spoiler-free mode ──────────────────────────────────── */
    var spoilOn = get(SPOIL_KEY) === 'hide';
    function markRoot() { if (spoilOn) root.setAttribute('data-spoilers', 'hide'); else root.removeAttribute('data-spoilers'); }
    markRoot();
    var shown = {};   // texts shown with a tap, for as long as the page is open
    function ids(str) { return String(str || '').split(/\s+/).filter(Boolean); }
    // True when a text about these titles should stay hidden right now.
    function hidden(list) {
        if (!spoilOn) return false;
        list = Array.isArray(list) ? list : ids(list);
        return list.length > 0 && !list.every(watched);
    }
    var paintQueued = false;
    function paintSpoilers() {
        paintQueued = false;
        if (!spoilOn && !document.querySelector('.spoil-on')) return;
        var cache = {};
        function seen(id) { if (!(id in cache)) cache[id] = watched(id); return cache[id]; }
        document.querySelectorAll('[data-spoil]').forEach(function (n) {
            var list = ids(n.getAttribute('data-spoil'));
            var hide = spoilOn && list.length > 0 && !shown[n.textContent] && !list.every(seen);
            if (n.classList.contains('spoil-on') === hide) return;
            n.classList.toggle('spoil-on', hide);
            if (hide) conceal(n); else reveal(n);
        });
    }
    var SPOIL_LABEL = 'Spoiler hidden. Press to reveal';
    // A hidden text is a button of its own (Enter or Space shows it) that screen readers hear as
    // "Spoiler hidden" instead of its words. One inside a link or button only goes quiet, since
    // a button can't hold another; a tap still shows it.
    function inControl(n) { var p = n.parentNode && n.parentNode.closest ? n.parentNode.closest('a[href],button,[role="button"],[tabindex]') : null; return !!p; }
    function conceal(n) {
        n.setAttribute('title', 'Spoiler: tap to read');
        if (inControl(n) || n.hasAttribute('tabindex') || n.hasAttribute('role')) { n.setAttribute('aria-hidden', 'true'); n.setAttribute('data-sp', 'q'); return; }
        n.setAttribute('data-sp', 'b');
        n.setAttribute('tabindex', '0');
        n.setAttribute('role', 'button');
        n.setAttribute('aria-label', SPOIL_LABEL);
    }
    function reveal(n) {
        if (n.getAttribute('title') === 'Spoiler: tap to read') n.removeAttribute('title');
        var how = n.getAttribute('data-sp');
        if (how === 'q') n.removeAttribute('aria-hidden');
        if (how === 'b') { n.removeAttribute('tabindex'); n.removeAttribute('role'); n.removeAttribute('aria-label'); }
        n.removeAttribute('data-sp');
    }
    function queuePaint() {
        if (paintQueued) return;
        paintQueued = true;
        (window.requestAnimationFrame || setTimeout)(paintSpoilers);
    }
    // Pages build and rebuild their lists and maps at any time; repaint after each change.
    function watchDom() {
        if (!window.MutationObserver) return;
        new MutationObserver(function (recs) {
            for (var i = 0; i < recs.length; i++) if (recs[i].addedNodes.length) { queuePaint(); return; }
        }).observe(document.body, { childList: true, subtree: true });
        queuePaint();
    }
    // A tap on a hidden text (or Enter or Space on it) shows it, and does nothing else.
    function showSpoiler(s) {
        shown[s.textContent] = true;
        s.classList.remove('spoil-on');
        var had = s.getAttribute('data-sp') === 'b' && document.activeElement === s;
        reveal(s);
        // Keep the place in the tab order: the text itself takes focus once more, quietly.
        if (had) {
            s.setAttribute('tabindex', '-1');
            s.focus();
            s.addEventListener('blur', function off() { s.removeEventListener('blur', off); if (!s.classList.contains('spoil-on')) s.removeAttribute('tabindex'); });
        }
    }
    document.addEventListener('click', function (e) {
        var s = e.target && e.target.closest && e.target.closest('.spoil-on');
        if (!s) return;
        e.preventDefault();
        e.stopPropagation();
        showSpoiler(s);
    }, true);
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var s = e.target && e.target.classList && e.target.classList.contains('spoil-on') ? e.target : null;
        if (!s) return;
        e.preventDefault();
        e.stopPropagation();
        showSpoiler(s);
    }, true);
    window.addEventListener('mcu-watched', queuePaint);
    // Back to a page the browser kept as it was: marks and settings may have changed since.
    window.addEventListener('pageshow', function (e) {
        if (!e.persisted) return;
        var hide = get(SPOIL_KEY) === 'hide';
        if (hide !== spoilOn) { spoilOn = hide; markRoot(); fire(); }
        try { window.dispatchEvent(new CustomEvent('mcu-watched', { detail: { from: 'back' } })); } catch (err) { /* old browser */ }
    });
    window.addEventListener('storage', function (e) {
        if (!e.key || e.key === SPOIL_KEY) { spoilOn = get(SPOIL_KEY) === 'hide'; markRoot(); fire(); }
        if (!e.key || e.key === SPOIL_KEY || e.key.indexOf(PREFIX) === 0) queuePaint();
    });
    function fire() { try { document.dispatchEvent(new CustomEvent('mcu-spoilers', { detail: spoilOn })); } catch (e) { /* old browser */ } }
    function setSpoilers(on) {
        spoilOn = !!on;
        var kept = put(SPOIL_KEY, spoilOn ? 'hide' : null);
        if (!spoilOn) shown = {};
        markRoot();
        paintSpoilers();
        fire();
        return kept;
    }

    /* ── Small helpers: toast and dialogs ─────────────────────── */
    var toastEl, toastTimer;
    // toast('Saved') says something for a few seconds. toast(msg, { action: 'Undo', run: fn })
    // adds a button to it and stays up longer.
    function toast(msg, opt) {
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.className = 'site-toast';
            toastEl.setAttribute('role', 'status');
            toastEl.setAttribute('aria-live', 'polite');
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = '';
        var tx = document.createElement('span');
        tx.textContent = msg;
        toastEl.appendChild(tx);
        toastEl.classList.toggle('has-act', !!(opt && opt.action));
        if (opt && opt.action) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'toast-act';
            b.textContent = opt.action;
            b.addEventListener('click', function () {
                hideToast();
                if (opt.run) opt.run();
            });
            toastEl.appendChild(b);
        }
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(hideToast, opt && opt.action ? 8000 : 3200);
    }
    // A faded toast keeps no button that Tab could still reach.
    function hideToast() {
        clearTimeout(toastTimer);
        toastEl.classList.remove('show');
        toastTimer = setTimeout(function () {
            var b = toastEl.querySelector('.toast-act');
            if (b) b.remove();
        }, 300);
    }

    /* ── Storage running out ──────────────────────────────────── */
    // Every page writes through localStorage.setItem. When the browser's space for this site is
    // full a write fails; say so once (the writers themselves carry on as if blocked).
    var fullSaid = false;
    function isQuota(e) {
        return !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
    }
    function sayFull() {
        if (fullSaid) return;
        fullSaid = true;
        var say = function () { toast('This browser’s storage for the site is full, so the last change was not saved. Back up from Settings, then clear some space.'); };
        if (document.body) say(); else document.addEventListener('DOMContentLoaded', say);
    }
    try {
        var SP = window.Storage && Storage.prototype, rawSet = SP && SP.setItem;
        if (rawSet && !rawSet.mcuWrapped) {
            var wrapped = function (k, v) {
                try { return rawSet.call(this, k, v); } catch (e) { if (isQuota(e)) sayFull(); throw e; }
            };
            wrapped.mcuWrapped = true;
            SP.setItem = wrapped;
        }
    } catch (e) { /* leave storage as it is */ }
    // Roughly how much of the usual 5 MB (about 5 million characters) the site is using.
    function usedChars() {
        var n = 0;
        allKeys().forEach(function (k) { n += k.length + (get(k) || '').length; });
        return n;
    }
    var SOFT_LIMIT = 4500000;

    // A modal box: Esc or a click outside closes it, Tab stays inside, the page behind is inert
    // while it is open, and focus goes back after.
    var FOCUSABLE = 'button,input,select,textarea,a[href],summary,[tabindex]:not([tabindex="-1"])';
    function setInert(back, on) {
        Array.prototype.forEach.call(document.body.children, function (n) {
            if (n === back || n === toastEl) return;
            if (on) {
                if (n.inert) return;
                n.inert = true;
                n.setAttribute('aria-hidden', 'true');
                n.setAttribute('data-sx-inert', '');
            } else if (n.hasAttribute('data-sx-inert')) {
                n.inert = false;
                n.removeAttribute('aria-hidden');
                n.removeAttribute('data-sx-inert');
            }
        });
    }
    function modal(cls, label) {
        var back = document.createElement('div');
        back.className = 'sx-back';
        back.hidden = true;
        var box = document.createElement('div');
        box.className = 'sx ' + cls;
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-label', label);
        back.appendChild(box);
        document.body.appendChild(back);
        var opener = null, onClose = null;
        var m = {
            back: back, box: box,
            open: function (from, first) {
                closeAll(m);
                opener = from || document.activeElement;
                back.hidden = false;
                root.classList.add('sx-lock');
                setInert(back, true);
                requestAnimationFrame(function () { back.classList.add('in'); });
                if (first) first.focus();
            },
            close: function () {
                if (back.hidden) return;
                back.hidden = true;
                back.classList.remove('in');
                root.classList.remove('sx-lock');
                setInert(back, false);
                if (onClose) onClose();
                if (opener && opener.focus && document.contains(opener)) opener.focus();
            },
            onClose: function (fn) { onClose = fn; },
            isOpen: function () { return !back.hidden; }
        };
        back.addEventListener('mousedown', function (e) { if (e.target === back) m.close(); });
        // Escape still closes it after a click has moved focus out of the box.
        window.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape' || back.hidden || box.contains(e.target)) return;
            e.preventDefault(); e.stopPropagation(); m.close();
        }, true);
        box.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); m.close(); return; }
            if (e.key !== 'Tab') return;
            var f = Array.prototype.filter.call(box.querySelectorAll(FOCUSABLE), function (n) { return !n.disabled && n.offsetParent !== null && n.tabIndex >= 0; });
            if (!f.length) return;
            var a = f[0], z = f[f.length - 1];
            if (e.shiftKey && (document.activeElement === a || !box.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
            else if (!e.shiftKey && (document.activeElement === z || !box.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
        });
        modals.push(m);
        return m;
    }
    var modals = [];
    function closeAll(except) { modals.forEach(function (m) { if (m !== except) m.close(); }); }

    /* ── Titles ───────────────────────────────────────────────── */
    var DATA = null;
    function data() {
        if (DATA) return DATA;
        var list = (window.MCU_TITLES || []).concat(window.MCU_EXTENDED || []);
        var byId = {};
        list.forEach(function (t) { byId[t.id] = t; });
        DATA = { list: list, byId: byId, U: window.MCU_UNIVERSES || {}, TYPES: window.MCU_TYPES || {}, PHASES: window.MCU_PHASES || {} };
        return DATA;
    }
    function uni(t) { return t.universe || 'mcu'; }
    function isDeep(t) { return ((data().U[uni(t)] || {}).groups || []).some(function (g) { return g.key === t.group && g.deep; }); }
    function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function isOut(t) {
        if (t.released === true) return true;
        var p = String(t.date).split('-').map(Number);
        var end = p[2] ? new Date(p[0], p[1] - 1, p[2]) : p[1] ? new Date(p[0], p[1], 0) : new Date(p[0], 11, 31);
        return p[2] ? end <= today() : end < today();
    }
    // Where a title's list is: the MCU's on the Watchlist (or Story Order, from there), the
    // others on their universe's page.
    function pageOf(t) {
        var u = uni(t), here = (document.getElementById('app') || {}).dataset || {};
        if (u === 'mcu') return here.view === 'chrono' ? 'chronological.html' : 'index.html';
        return ((data().U[u] || {}).page || 'index.html').split('?')[0];
    }

    /* ── Search ──────────────────────────────────────────────── */
    // "&" and "and" are the same word; bare() leaves it out, so "deadpool wolverine" is the film's name too.
    function bare(s) { return s.replace(/ and (?=.)/g, ' '); }
    function norm(s) { return String(s || '').toLowerCase().replace(/&/g, ' and ').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
    // "Spider-Man: No Way Home" also answers to "nwh"; "Guardians of the Galaxy" to "gotg".
    function initials(s) {
        return norm(String(s).replace(/&/g, ' ')).split(' ').map(function (w) { return /^\d+$/.test(w) ? w : w.charAt(0); }).join('');
    }
    var INDEX = null;
    function index() {
        if (INDEX) return INDEX;
        var D = data();
        INDEX = D.list.map(function (t) {
            var U = D.U[uni(t)] || {}, title = t.title;
            var parts = title.split(/:\s+/);
            var keys = [initials(title)].concat(parts.length > 1 ? [initials(parts.slice(1).join(' '))] : []);
            return {
                t: t,
                title: bare(norm(title)),
                hay: norm([title, t.label, t.short, (D.TYPES[t.type] || {}).label, U.label, String(t.date).slice(0, 4)].filter(Boolean).join(' ')) + ' ' + keys.join(' '),
                more: norm([t.note, t.why, t.setIn].filter(Boolean).join(' '))
            };
        });
        return INDEX;
    }
    function pages() {
        var N = window.MCU_NAV || { main: [], groups: [] }, out = [];
        N.main.forEach(function (l) { out.push({ label: l.label, sub: l.sub || '', href: l.href, color: 'var(--gold)' }); });
        N.groups.forEach(function (g) { g.items.forEach(function (l) { if (l.href) out.push({ label: l.label, sub: l.sub, href: l.href, color: l.color }); }); });
        return out;
    }
    /* Characters (data-characters.js): a search for "thor" or "tony stark" finds the character,
       which opens a list filtered to them, and the titles they are in. */
    var CH = null;
    function chars() {
        if (CH) return CH;
        var C = window.MCU_CHARACTERS || {}, D = data();
        CH = Object.keys(C).map(function (k) {
            var c = C[k], us = {};
            c.lead.forEach(function (id) { if (D.byId[id]) us[uni(D.byId[id])] = 1; });
            var only = Object.keys(us);
            return {
                key: k, c: c, short: c.label.replace(/ \(.*\)$/, ''),
                names: [c.label].concat(c.names || []).map(function (n) { return bare(norm(n)); }),
                lead: c.lead, small: c.small || [],
                // A character whose main parts are all in one other universe opens that universe's page.
                page: only.length === 1 && only[0] !== 'mcu' ? ((D.U[only[0]] || {}).page || 'index.html').split('?')[0] : null
            };
        });
        return CH;
    }
    // A small part (a cameo, a credits scene) can give a story away, so in spoiler-free mode it
    // counts only once that title is watched.
    function charTitles(ch) {
        return ch.lead.concat(ch.small.filter(function (id) { return !spoilOn || watched(id); }));
    }
    function charPage(ch) {
        if (ch.page) return ch.page;
        var here = (document.getElementById('app') || {}).dataset || {};
        return here.view === 'chrono' ? 'chronological.html' : 'index.html';
    }
    function findChars(words, whole) {
        if (whole.replace(/ /g, '').length < 2) return [];
        var out = [];
        chars().forEach(function (ch) {
            var best = 9;
            ch.names.forEach(function (n) {
                var ws = n.split(' ');
                var ok = words.every(function (w) { return ws.some(function (x) { return x.indexOf(w) === 0; }); });
                if (!ok) return;
                best = Math.min(best, n === whole ? 0 : n.indexOf(whole) === 0 ? 1 : 2);
            });
            if (best < 9) out.push({ ch: ch, score: best + (ch.names[0] === whole || ch.names[0].indexOf(whole) === 0 ? 0 : 0.5) });
        });
        out.sort(function (a, b) { return a.score - b.score; });
        return out.slice(0, 4);
    }
    function find(q) {
        var words = bare(norm(q)).split(' ').filter(Boolean);
        // Nothing typed lists the pages; text with no letters or digits it can search finds nothing.
        if (!words.length) return { pages: String(q).trim() ? [] : pages(), titles: [], chars: [] };
        var pg = pages().filter(function (p) {
            var h = norm(p.label + ' ' + p.sub);
            return words.every(function (w) { return h.indexOf(w) !== -1; });
        });
        var whole = bare(norm(q)), res = [];
        index().forEach(function (e) {
            var inMain = words.every(function (w) { return e.hay.indexOf(w) !== -1; });
            var inMore = false;
            if (!inMain) {
                // A note can give a story away, so in spoiler-free mode only watched titles' notes count.
                if (!e.more || hidden(e.t.to && e.t.to.length ? e.t.to : [e.t.id])) return;
                inMore = words.every(function (w) { return (e.hay + ' ' + e.more).indexOf(w) !== -1; });
                if (!inMore) return;
            }
            var score = inMore ? 40 : e.title === whole ? 0 : e.title.indexOf(whole) === 0 ? 1 :
                (' ' + e.title).indexOf(' ' + whole) !== -1 ? 2 : e.title.indexOf(whole) !== -1 ? 3 :
                // Otherwise, the more words that start a word of the title, the higher it goes.
                Math.max(4, 10 - words.filter(function (w) { return (' ' + e.title).indexOf(' ' + w) !== -1; }).length);
            if (uni(e.t) !== 'mcu') score += 0.5;
            // The rarer "deep" titles (see data-extended.js) come after the others that match as well.
            if (isDeep(e.t)) score += 0.6;
            res.push({ e: e, score: score, note: inMore });
        });
        // Titles the matched characters are in come after titles that match by name.
        var cs = findChars(words, whole), seen = {};
        res.forEach(function (x) { seen[x.e.t.id] = x; });
        var byId = {};
        index().forEach(function (e) { byId[e.t.id] = e; });
        cs.slice(0, 2).forEach(function (m) {
            charTitles(m.ch).forEach(function (id) {
                var e = byId[id];
                if (!e) return;
                var small = m.ch.lead.indexOf(id) === -1;
                // "Thor" needs no "with Thor"; "The Avengers" does.
                var via = e.title.indexOf(bare(norm(m.ch.short))) !== -1 ? '' : m.ch.short + (small ? ', a small part' : '');
                var score = 5 + (small ? 1 : 0) + (uni(e.t) !== 'mcu' ? 0.5 : 0) + m.score / 10;
                var had = seen[id];
                if (had) { if (had.score > score) { had.score = score; had.note = false; } if (!had.via) had.via = via; return; }
                seen[id] = { e: e, score: score, via: via };
                res.push(seen[id]);
            });
        });
        res.sort(function (a, b) { return a.score - b.score || String(a.e.t.date).localeCompare(String(b.e.t.date)); });
        return { pages: pg.slice(0, 4), titles: res.slice(0, 40), chars: cs };
    }

    /* The results are a grid the search box controls (the ARIA "combobox with a grid" pattern):
       ↑ ↓ move between rows, → and ← between a title and its watched button, Enter opens the
       row or flips the button. Focus stays in the box; aria-activedescendant names the cell. */
    var sx = null, sxInput, sxList, sxItems = [], sxActive = -1, sxCol = 0;
    function buildSearch() {
        sx = modal('sx-search', 'Search the site');
        sx.box.innerHTML =
            '<div class="sx-bar">' + svg(I.search) +
                '<input type="search" id="sx-q" placeholder="Search titles, characters and pages" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-haspopup="grid" aria-controls="sx-list" aria-autocomplete="list" aria-describedby="sx-keys">' +
                '<button type="button" class="sx-x" aria-label="Close search">' + svg(I.x) + '</button>' +
            '</div>' +
            '<div class="sx-list" id="sx-list" role="grid" aria-label="Results"></div>' +
            '<div class="sx-foot" id="sx-keys"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>→</kbd> watched mark</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>';
        sxInput = sx.box.querySelector('#sx-q');
        sxList = sx.box.querySelector('#sx-list');
        sx.box.querySelector('.sx-x').addEventListener('click', function () { sx.close(); });
        var timer;
        sxInput.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { timer = 0; renderResults(); }, 60); });
        sxInput.addEventListener('keydown', function (e) {
            // Enter or an arrow right after typing acts on what was typed, not on the results before it.
            if (timer && (e.key === 'Enter' || e.key.indexOf('Arrow') === 0)) { clearTimeout(timer); timer = 0; renderResults(); }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!sxItems.length) return;
                setActive((sxActive + (e.key === 'ArrowDown' ? 1 : -1) + sxItems.length) % sxItems.length, false, sxCol);
            } else if (e.key === 'ArrowRight' && sxActive !== -1 && sxCol === 0 && wtOf(sxItems[sxActive]) &&
                sxInput.selectionStart === sxInput.value.length && sxInput.selectionEnd === sxInput.value.length) {
                e.preventDefault();
                setActive(sxActive, true, 1);
            } else if (e.key === 'ArrowLeft' && sxCol === 1) {
                e.preventDefault();
                setActive(sxActive, true, 0);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                var it = sxItems[sxActive];
                if (!it) return;
                if (sxCol === 1 && wtOf(it)) toggleWatched(wtOf(it)); else go(it.getAttribute('data-href'));
            }
        });
        sxList.addEventListener('click', function (e) {
            var w = e.target.closest('.sx-wt');
            if (w) { toggleWatched(w); return; }
            var it = e.target.closest('.sx-item');
            if (it) go(it.getAttribute('data-href'));
        });
        sxList.addEventListener('mousemove', function (e) {
            var it = e.target.closest('.sx-item');
            if (it) { var i = sxItems.indexOf(it); if (i !== -1 && (i !== sxActive || sxCol)) setActive(i, true, 0); }
        });
        // Results move with marks made elsewhere on the page.
        window.addEventListener('mcu-watched', function () { if (sx.isOpen()) paintChecks(); });
        window.addEventListener('storage', function (e) { if (sx.isOpen() && (!e.key || e.key.indexOf(PREFIX) === 0)) paintChecks(); });
    }
    function wtOf(it) { var row = it && it.parentNode, c = row && row.querySelector('.sx-wtc'); return c ? c.querySelector('.sx-wt') : null; }
    function setActive(i, noScroll, col) {
        sxList.querySelectorAll('.on').forEach(function (n) { n.classList.remove('on'); });
        sxActive = i;
        var it = sxItems[i];
        if (!it) { sxCol = 0; sxInput.removeAttribute('aria-activedescendant'); return; }
        var w = wtOf(it);
        sxCol = col === 1 && w ? 1 : 0;
        var cell = sxCol ? w.parentNode : it;
        cell.classList.add('on');
        if (sxCol) it.classList.add('on');
        sxInput.setAttribute('aria-activedescendant', cell.id);
        if (!noScroll) it.scrollIntoView({ block: 'nearest' });
    }
    function metaOf(t) {
        var D = data(), U = D.U[uni(t)] || {}, bits = [(D.TYPES[t.type] || {}).label || t.type];
        bits.push(isOut(t) ? String(t.date).slice(0, 4) : 'Coming ' + String(t.date).slice(0, 4));
        if (uni(t) === 'mcu') {
            bits.push(t.era === 'alt' ? 'MCU, other worlds' : (D.PHASES[t.phase] ? 'Phase ' + t.phase : 'MCU'));
            if (t.main) bits.push('Essential');
        } else {
            bits.push(U.label || uni(t));
            if (t.link === 'needed') bits.push('Needed for the MCU');
        }
        return bits.join(' · ');
    }
    function wtLabel(t, w) { return w ? t.title + ': watched. Press Enter to unmark' : 'Mark ' + t.title + ' as watched'; }
    function renderResults() {
        var q = sxInput.value, r = find(q), D = data(), html = '', n = 0;
        // Each section is a row group named by its heading; every row has the same two cells.
        function group(title, rows) { return '<div class="sx-grp" role="rowgroup" aria-label="' + esc(title) + '"><div class="sx-sec" aria-hidden="true">' + esc(title) + '</div>' + rows + '</div>'; }
        var empty = '<div class="sx-wtc" role="gridcell"></div>';
        if (r.pages.length) {
            html += group(q.trim() ? 'Pages' : 'Go to a page', r.pages.map(function (p) {
                return '<div class="sx-row" role="row"><button type="button" class="sx-item page" id="sx-i' + (n++) + '" role="gridcell" tabindex="-1" data-href="' + esc(p.href) + '" style="--u:' + p.color + '">' +
                    '<span class="sx-ic">' + svg(I.page) + '</span><span class="sx-tx"><b>' + esc(p.label) + '</b><small>' + esc(p.sub) + '</small></span></button>' + empty + '</div>';
            }).join(''));
        }
        if (r.chars.length) {
            html += group('Characters', r.chars.map(function (m) {
                var ch = m.ch, n2 = charTitles(ch).filter(function (id) { return D.byId[id]; }).length;
                return '<div class="sx-row" role="row"><button type="button" class="sx-item char" id="sx-i' + (n++) + '" role="gridcell" tabindex="-1" data-href="' + esc(charPage(ch) + '#c=' + ch.key) + '" style="--u:var(--gold)">' +
                    '<span class="sx-ic">' + svg(I.person) + '</span><span class="sx-tx"><b>' + esc(ch.c.label) + '</b><small>In ' + n2 + ' title' + (n2 === 1 ? '' : 's') + ' · show only these in the list</small></span></button>' + empty + '</div>';
            }).join(''));
        }
        if (r.titles.length) {
            html += group('Titles', r.titles.map(function (x) {
                var t = x.e.t, U = D.U[uni(t)] || {}, out = isOut(t), w = out && watched(t.id), id = n++;
                return '<div class="sx-row' + (w ? ' done' : '') + '" role="row">' +
                    '<button type="button" class="sx-item" id="sx-i' + id + '" role="gridcell" tabindex="-1" data-href="' + esc(pageOf(t) + '#t=' + t.id) + '" style="--u:' + (U.color || 'var(--u-mcu)') + '">' +
                        '<span class="sx-dot"></span><span class="sx-tx"><b>' + esc(t.title) + '</b><small>' + esc(metaOf(t)) + (x.note ? ' · <i>found in its note</i>' : x.via ? ' · <i>with ' + esc(x.via) + '</i>' : '') + '</small></span></button>' +
                    (out
                        ? '<div class="sx-wtc" role="gridcell" id="sx-w' + id + '" aria-label="' + esc(wtLabel(t, w)) + '"><button type="button" class="sx-wt" tabindex="-1" data-id="' + esc(t.id) + '" aria-pressed="' + w + '" aria-label="Watched: ' + esc(t.title) + '" title="' + (w ? 'Watched' : 'Mark as watched') + '">' + svg(I.check) + '</button></div>'
                        : '<div class="sx-wtc" role="gridcell"><span class="sx-soon">Not out</span></div>') +
                '</div>';
            }).join(''));
        }
        if (!n) html = '<p class="sx-none" role="status">Nothing matches “' + esc(q.trim()) + '”. Try part of a title, a character, a year or a universe.</p>';
        sxList.innerHTML = html;
        sxList.setAttribute('role', n ? 'grid' : 'region');
        sxInput.setAttribute('aria-expanded', String(!!n));
        sxItems = Array.prototype.slice.call(sxList.querySelectorAll('.sx-item'));
        sxActive = -1;
        setActive(sxItems.length ? 0 : -1, true, 0);
        sxList.scrollTop = 0;
    }
    function paintChecks() {
        var D = data();
        sxList.querySelectorAll('.sx-wt').forEach(function (b) {
            var id = b.getAttribute('data-id'), w = watched(id), t = D.byId[id];
            b.setAttribute('aria-pressed', String(w));
            b.title = w ? 'Watched' : 'Mark as watched';
            if (t) b.parentNode.setAttribute('aria-label', wtLabel(t, w));
            b.closest('.sx-row').classList.toggle('done', w);
        });
    }
    function toggleWatched(b) {
        if (document.documentElement.hasAttribute('data-shared')) { toast('These are someone else’s marks. Go back to yours to make changes.'); return; }
        var id = b.getAttribute('data-id'), on = !watched(id);
        if (!put(PREFIX + id + '-wt', on ? 'true' : null)) { toast(fullSaid ? 'That mark wasn’t saved: this browser’s storage for the site is full. Back up from Settings, then clear some space.' : 'This browser is not saving marks.'); return; }
        // Watching a skipped title takes it off the skipped list, as in the lists.
        if (on) put(PREFIX + id + '-sk', null);
        // A whole-title mark replaces any episode ticks (see data-episodes.js).
        put(PREFIX + id + '-ep', null);
        journal.onWatch(id, on);
        paintChecks();
        try { window.dispatchEvent(new CustomEvent('mcu-watched', { detail: { id: id, on: on, from: 'search' } })); } catch (e) { /* old browser */ }
    }
    function go(href) {
        var a = document.createElement('a');
        a.href = href;
        sx.close();
        // A real step in the history, so Back returns to where the search was opened.
        if (a.pathname === window.location.pathname && a.search === window.location.search) {
            if (window.location.hash === a.hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
            else window.location.assign(a.hash);
        } else window.location.assign(a.href);
    }
    function openSearch(from, q) {
        if (!sx) buildSearch();
        sxInput.value = q || '';
        renderResults();
        sx.open(from, sxInput);
    }

    /* ── Watch journal: when, how often, rating and note ─────────── */
    // Kept beside the marks, so backups carry them: <id>-dt (the day it was watched, YYYY-MM-DD),
    // <id>-n (times watched, kept only from 2 up), <id>-rt (a rating from 1 to 10) and <id>-rv
    // (a short note). Ticking a title fills in today's date; unticking it clears date and count.
    var DT_RE = /^\d{4}-\d{2}-\d{2}$/, NOTE_MAX = 500;
    function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function int(v, lo, hi) { var n = parseInt(v, 10); return isFinite(n) && n >= lo && n <= hi ? n : 0; }
    // A watch date must be a real day (no 2026-02-31), from 1900 on, and not after today.
    function goodDate(v) {
        if (typeof v !== 'string' || !DT_RE.test(v)) return false;
        var p = v.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2]);
        if (p[0] < 1900 || d.getFullYear() !== p[0] || d.getMonth() !== p[1] - 1 || d.getDate() !== p[2]) return false;
        // A day ahead is allowed: a date saved just after midnight further east is still a real day.
        var t = new Date(); t.setDate(t.getDate() + 1);
        return v <= ymd(t);
    }
    // Unticking keeps the date and count it clears for as long as the page is open, so ticking the
    // title again brings them back instead of stamping today. A reset or a restore forgets them, on
    // every open page: it changes CLEARED, and what was kept before that no longer counts.
    var kept = {}, CLEARED = 'mcu-cleared';
    var journal = {
        kept: kept,
        // Returns what brings them back (a reset undone), unless there was another reset since.
        forget: function () {
            var had = {}, was = get(CLEARED), mark = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
            Object.keys(kept).forEach(function (id) { had[id] = kept[id]; delete kept[id]; });
            put(CLEARED, mark);
            return function () {
                if (get(CLEARED) !== mark) return;
                Object.keys(kept).forEach(function (id) { kept[id].at = was; });
                Object.keys(had).forEach(function (id) { if (!kept[id]) kept[id] = had[id]; });
                put(CLEARED, was);
            };
        },
        today: function () { return ymd(new Date()); },
        valid: goodDate,
        date: function (id) { var v = get(PREFIX + id + '-dt'); return goodDate(v) ? v : null; },
        setDate: function (id, v) { return put(PREFIX + id + '-dt', goodDate(v) ? v : null); },
        times: function (id) { return watched(id) ? Math.max(1, int(get(PREFIX + id + '-n'), 2, 99)) : 0; },
        setTimes: function (id, n) { n = Math.min(99, Math.max(1, n | 0)); return put(PREFIX + id + '-n', n > 1 ? String(n) : null); },
        rating: function (id) { return int(get(PREFIX + id + '-rt'), 1, 10); },
        setRating: function (id, r) { r = int(r, 1, 10); return put(PREFIX + id + '-rt', r ? String(r) : null); },
        note: function (id) { return (get(PREFIX + id + '-rv') || '').slice(0, NOTE_MAX); },
        setNote: function (id, v) { v = String(v || '').trim().slice(0, NOTE_MAX); return put(PREFIX + id + '-rv', v || null); },
        // Every place that ticks or unticks a title calls this right after.
        onWatch: function (id, on) {
            var dt = get(PREFIX + id + '-dt'), n = get(PREFIX + id + '-n'), k = kept[id];
            delete kept[id];
            if (k && k.at !== get(CLEARED)) k = null;
            if (on) {
                if (k && k.n && !n) put(PREFIX + id + '-n', k.n);
                if (!journal.date(id)) journal.setDate(id, k && goodDate(k.dt) ? k.dt : ymd(new Date()));
            } else {
                if (dt || n) kept[id] = { dt: dt, n: n, at: get(CLEARED) };
                put(PREFIX + id + '-dt', null); put(PREFIX + id + '-n', null);
            }
            if (window.MCU_BADGES) setTimeout(function () { window.MCU_BADGES.check(toast); }, 0);
        }
    };

    /* ── Settings: theme, spoilers, backup and restore ────────── */
    var st = null;
    function counts(marks) {
        var c = { wt: 0, dl: 0, sk: 0, ep: 0, rt: 0, rv: 0 };
        Object.keys(marks).forEach(function (k) { var m = /-(wt|dl|sk|ep|rt|rv)$/.exec(k); if (m) c[m[1]]++; });
        return c;
    }
    // The journal's values, checked the same way when saved and when read from a backup.
    function goodJournal(type, v) {
        if (typeof v !== 'string') v = typeof v === 'number' ? String(v) : '';
        if (type === 'dt') return goodDate(v) ? v : null;
        if (type === 'n') return int(v, 2, 99) ? String(int(v, 2, 99)) : null;
        if (type === 'rt') return int(v, 1, 10) ? String(int(v, 1, 10)) : null;
        if (type === 'rv') { v = v.trim().slice(0, NOTE_MAX); return v || null; }
        return null;
    }
    // A mark is "true"; an episode mark (-ep) is a string of 0s and 1s, one per episode.
    var EP_RE = /^[01]{1,400}$/;
    function myMarks() {
        var out = {};
        allKeys().forEach(function (k) {
            if (k.indexOf(PREFIX) !== 0) return;
            var v = get(k);
            var jm = /-(dt|n|rt|rv)$/.exec(k);
            if (jm) { var jv = goodJournal(jm[1], v); if (jv) out[k.slice(PREFIX.length)] = jv; }
            else if (v === 'true') out[k.slice(PREFIX.length)] = true;
            else if (/-ep$/.test(k) && EP_RE.test(v || '') && v.indexOf('1') !== -1) out[k.slice(PREFIX.length)] = v;
        });
        return out;
    }
    // Everything else the site keeps: theme, what the lists show, filters, open sections...
    var SKIP_SETTINGS = { 'mcu-migrated-v2': 1 };
    function mySettings() {
        var out = {};
        allKeys().forEach(function (k) {
            if (k.indexOf('mcu-') !== 0 || k.indexOf(PREFIX) === 0 || SKIP_SETTINGS[k]) return;
            var v = get(k);
            // Only what a restore takes back: keys left by the first version of the site stay out.
            if (v != null && goodSetting(k, v) != null) out[k] = v;
        });
        return out;
    }
    function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
    function summary(c) {
        var bits = [c.wt + ' watched'];
        if (c.dl) bits.push(c.dl + ' downloaded');
        if (c.sk) bits.push(c.sk + ' skipped');
        if (c.ep) bits.push(c.ep + ' series part-watched');
        if (c.rt) bits.push(c.rt + ' rated');
        if (c.rv) bits.push(plural(c.rv, 'note'));
        return bits.join(', ');
    }
    function backup() {
        var marks = myMarks(), settings = mySettings();
        var payload = { app: 'mcu-watchlist-tracker', version: 3, exported: new Date().toISOString(), progress: marks, settings: settings };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        var d = new Date();
        a.download = 'mcu-watchlist-backup-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
        toast('Backup saved: ' + summary(counts(marks)) + '.');
    }

    /* Watch orders (`mcu-orders`), cleaned the way My Orders (orders.js) reads them: a list needs a
       name and titles this site lists, each title once; ids are unique; at most 200 lists of 1000
       titles. The open order is not part of it (each tab keeps its own). */
    var ORDER_ID = /^[A-Za-z0-9_-]{1,40}$/;
    // Cut to n characters, never through the middle of an emoji.
    function clip(s, n) { return Array.from(String(s).slice(0, n)).filter(function (c) { return !/^[\uD800-\uDFFF]$/.test(c); }).join(''); }
    function orderId() { return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
    function cleanOrders(v) {
        var d;
        try { d = typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; }
        if (!d || typeof d !== 'object' || !Array.isArray(d.lists)) return null;
        var byId = data().byId, ids = {}, out = [];
        d.lists.slice(0, 200).forEach(function (l) {
            if (!l || typeof l !== 'object' || typeof l.name !== 'string' || !Array.isArray(l.ids)) return;
            var seen = {}, list = [];
            l.ids.slice(0, 1000).forEach(function (id) {
                if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(byId, id) || seen[id]) return;
                seen[id] = 1; list.push(id);
            });
            var id = typeof l.id === 'string' && ORDER_ID.test(l.id) && !ids[l.id] ? l.id : orderId();
            while (ids[id]) id = orderId();
            ids[id] = 1;
            out.push({ id: id, name: clip(l.name.trim(), 60) || 'My watch order', ids: list });
        });
        return { v: 1, lists: out };
    }

    // A setting from a backup is kept only where it is one this site writes, in the form it writes.
    // Returns the value to keep (orders come back cleaned), or null with the reason in why.
    var SETTING_MAX = 4000, ORDERS_MAX = 2000000;
    function goodSetting(k, v, why) {
        why = why || {};
        if (typeof v !== 'string') { why.r = 'not text'; return null; }
        if (k === 'mcu-orders') {
            if (v.length > ORDERS_MAX) { why.r = 'too long'; return null; }
            var od = cleanOrders(v);
            if (!od) { why.r = 'not watch orders'; return null; }
            return JSON.stringify(od);
        }
        if (v.length > SETTING_MAX) { why.r = 'too long'; return null; }
        if (k === 'mcu-theme') return v === 'light' || v === 'dark' ? v : (why.r = 'unknown value', null);
        if (k === 'mcu-spoilers') return v === 'hide' ? v : (why.r = 'unknown value', null);
        if (k === 'mcu-sources') {
            try { var o = JSON.parse(v); if (o && Array.isArray(o.src)) return v; } catch (e) { /* fall through */ }
            why.r = 'unknown value'; return null;
        }
        if (k === 'mcu-path') return /^[a-z0-9-]{1,40}$/.test(v) ? v : (why.r = 'unknown value', null);
        if (k === 'mcu-badges-seen') return /^[a-z0-9-]+(,[a-z0-9-]+)*$/.test(v) ? v : (why.r = 'unknown value', null);
        if (/^mcu-ui-[a-z0-9-]{1,80}$/i.test(k)) {
            // The lists' and maps' own choices: JSON, or a short word like "on" or "line".
            if (/^[\w.-]{0,40}$/.test(v)) return v;
            try { JSON.parse(v); return v; } catch (e) { why.r = 'unknown value'; return null; }
        }
        why.r = 'not used by this site';
        return null;
    }
    // Reads a backup from any version of the site. Old ones keep marks on retired combined ids,
    // which are spread onto the titles they stood for.
    function parseBackup(text) {
        var json = JSON.parse(text);
        var prog = json && typeof json === 'object' ? (json.progress || json) : null;
        if (!prog || typeof prog !== 'object' || Array.isArray(prog)) throw new Error('bad');
        var old = !(json.app === 'mcu-watchlist-tracker' && json.version >= 2);
        var byId = data().byId, legacyIds = window.MCU_LEGACY_IDS || {}, marks = {}, entries = 0, unknown = 0, bad = 0;
        // Only the site's own ids count, never names every object has (like "constructor").
        function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
        function known(id) { return own(byId, id); }
        Object.keys(prog).forEach(function (k) {
            var m = /^(?:mcu-global-)?(.+)-(dl|wt|sk|ep|dt|n|rt|rv)$/.exec(k);
            if (!m) return;
            entries++;
            if (/^(dt|n|rt|rv)$/.test(m[2])) {
                // The journal (date, times, rating, note): kept for a title this site still lists.
                var jv = goodJournal(m[2], prog[k]);
                if (!jv) { bad++; return; }
                if (known(m[1])) marks[m[1] + '-' + m[2]] = jv; else unknown++;
                return;
            }
            if (m[2] === 'ep') {
                // Episode ticks: kept as they are, for a title this site still lists.
                var v = prog[k];
                if (typeof v !== 'string' || !EP_RE.test(v) || v.indexOf('1') === -1) { bad++; return; }
                if (known(m[1])) marks[m[1] + '-ep'] = v; else unknown++;
                return;
            }
            if (!(prog[k] === true || prog[k] === 'true')) return;
            var list = known(m[1]) ? [m[1]] : old && own(legacyIds, m[1]) && Array.isArray(legacyIds[m[1]]) ? legacyIds[m[1]] : [];
            if (!list.length) { unknown++; return; }
            list.forEach(function (id) { if (known(id)) marks[id + '-' + m[2]] = true; });
        });
        var settings = {}, dropped = [];
        if (json.settings && typeof json.settings === 'object' && !Array.isArray(json.settings)) {
            var keys = Object.keys(json.settings);
            keys.forEach(function (k, i) {
                if (own(SKIP_SETTINGS, k) || k.indexOf(PREFIX) === 0) return;
                var why = {};
                if (i >= 300) why.r = 'too many settings';
                var v = !why.r && /^mcu-[a-z0-9-]+$/i.test(k) ? goodSetting(k, json.settings[k], why) : null;
                if (v != null) settings[k] = v; else dropped.push({ key: k, why: why.r || 'not used by this site' });
            });
        }
        if (!entries && !Object.keys(settings).length) throw new Error('bad');
        var exported = json.exported ? new Date(json.exported) : null;
        return { marks: marks, settings: settings, dropped: dropped, date: exported && !isNaN(exported) ? exported : null, unknown: unknown, bad: bad };
    }
    // What "Add to mine" would do with the backup's watch orders: the ones to add, each with an id
    // and a name of its own. An order you already have (same name, same titles) is left out.
    function mergeOrders(theirs) {
        var mine = cleanOrders(get('mcu-orders') || 'null') || { v: 1, lists: [] };
        var add = [], ids = Object.create(null), names = Object.create(null);
        // Every order under a name (any case), since two can share one.
        function note(l) { var k = l.name.toLowerCase(); (names[k] = names[k] || []).push(l); }
        mine.lists.forEach(function (l) { ids[l.id] = 1; note(l); });
        (theirs ? theirs.lists : []).forEach(function (l) {
            var key = l.ids.join('~');
            if ((names[l.name.toLowerCase()] || []).some(function (o) { return o.ids.join('~') === key; })) return;
            var name = l.name, i = 2;
            while (names[name.toLowerCase()]) name = clip(l.name, 54) + ' (' + (i++) + ')';
            var id = l.id;
            while (ids[id]) id = orderId();
            var copy = { id: id, name: name, ids: l.ids.slice() };
            ids[id] = 1; note(copy);
            add.push(copy);
        });
        return { mine: mine, add: add };
    }
    // The backup's marks "Add to mine" would write: the ones you don't have. A title watched on
    // either side is simply watched, so no skipped mark or part-ticked episodes are added to it.
    // What the dialog and the message count as a mark: the same kinds as the backup's summary
    // (watched, downloaded, skipped, episode ticks, rating, note), not a date or times watched.
    function isMark(k) { return /-(wt|dl|sk|ep|rt|rv)$/.test(k); }
    function newMarks(b, before) {
        return Object.keys(b.marks).filter(function (k) {
            var m = /^(.+)-(sk|ep)$/.exec(k);
            return !before[k] && !(m && (before[m[1] + '-wt'] || b.marks[m[1] + '-wt']));
        });
    }
    // Every write goes through here; if one fails (storage full), everything goes back to how it was.
    function applyBackup(b, replace) {
        var snap = {};
        allKeys().forEach(function (k) { if (k.indexOf('mcu-') === 0) snap[k] = get(k); });
        function rollback() {
            allKeys().forEach(function (k) { if (k.indexOf('mcu-') === 0 && !Object.prototype.hasOwnProperty.call(snap, k)) put(k, null); });
            // What the backup changed is cleared first, so there is room for every old value.
            var changed = Object.keys(snap).filter(function (k) { return get(k) !== snap[k]; });
            changed.forEach(function (k) { put(k, null); });
            changed.forEach(function (k) { put(k, snap[k]); });
        }
        var before = myMarks(), added = 0, extra = 0, addedOrders = 0, ok = true;
        try {
            // Replacing writes the backup first and only then takes away the marks it doesn't have,
            // so a failed write never leaves you with less than you started with.
            (replace ? Object.keys(b.marks) : newMarks(b, before)).forEach(function (k) {
                if (!ok) return;
                ok = put(PREFIX + k, b.marks[k] === true ? 'true' : b.marks[k]);
                if (isMark(k)) added++; else extra++;
                // Newly watched: your own skipped mark or episode ticks for it are done with.
                if (ok && !replace && /-wt$/.test(k)) { put(PREFIX + k.replace(/-wt$/, '-sk'), null); put(PREFIX + k.replace(/-wt$/, '-ep'), null); }
            });
            if (ok && replace) {
                Object.keys(b.settings).forEach(function (k) { if (ok) ok = put(k, b.settings[k]); });
                // Every saved mark and journal value the backup doesn't have goes, bad ones included.
                if (ok) allKeys().forEach(function (k) { if (k.indexOf(PREFIX) === 0 && !Object.prototype.hasOwnProperty.call(b.marks, k.slice(PREFIX.length))) put(k, null); });
            }
            // Adding keeps your own watch orders and adds the backup's you don't have.
            if (ok && !replace && b.settings['mcu-orders']) {
                var mo = mergeOrders(cleanOrders(b.settings['mcu-orders']));
                if (mo.add.length) {
                    mo.add = mo.add.slice(0, Math.max(0, 200 - mo.mine.lists.length));   // the most a backup or My Orders keeps
                    mo.mine.lists = mo.mine.lists.concat(mo.add);
                    ok = put('mcu-orders', JSON.stringify(mo.mine));
                    addedOrders = mo.add.length;
                }
            }
        } catch (e) { ok = false; }
        if (!ok) {
            rollback();
            toast('This browser is blocking storage for the site, or it is full, so nothing from the backup was saved. Your marks are as they were.');
            return;
        }
        if (replace) journal.forget();
        var msg = replace ? 'Restored the backup: ' + summary(counts(b.marks)) + '.' :
            added || addedOrders ? 'Added ' + [added ? plural(added, 'mark') : '', addedOrders ? plural(addedOrders, 'watch order') : ''].filter(Boolean).join(' and ') + ' from the backup.' : extra ? 'Added watch dates and times watched from the backup.' : 'Nothing new in that backup: every mark is already here.';
        try { window.sessionStorage.setItem('mcu-site-toast', msg); } catch (e) { /* ignore */ }
        window.location.reload();
    }
    function pickTheme(mode) { if (!window.MCU_THEME.set(mode)) themeUnsaved(); }
    function themeUnsaved() { toast('This theme is for this page only: this browser is blocking storage for the site, or it is full.'); }
    var THEMES = [['system', 'Device'], ['light', 'Light'], ['dark', 'Dark']];
    function buildSettings() {
        st = modal('sx-settings', 'Settings');
        st.box.innerHTML =
            '<div class="st-head"><h2>Settings</h2><button type="button" class="sx-x" aria-label="Close settings">' + svg(I.x) + '</button></div>' +
            '<div class="st-body">' +
            '<section class="st-sec">' +
                '<div class="st-row"><span class="st-tx" id="st-theme-l"><b>Theme</b><small>Device follows your phone’s or computer’s light or dark setting.</small></span>' +
                '<div class="st-seg" role="radiogroup" aria-labelledby="st-theme-l">' + THEMES.map(function (t) {
                    return '<button type="button" role="radio" data-theme-mode="' + t[0] + '">' + t[1] + '</button>';
                }).join('') + '</div></div>' +
            '</section>' +
            '<section class="st-sec">' +
                '<button type="button" class="st-switch" id="st-spoil" role="switch">' +
                    '<span class="st-tx"><b>Spoiler-free mode</b><small>Blurs notes and map labels about titles you haven’t watched yet. Tap a blurred line, or press Enter on it, to read it.</small></span>' +
                    '<span class="st-knob" aria-hidden="true"></span></button>' +
            '</section>' +
            '<section class="st-sec">' +
                '<h3>Your marks</h3>' +
                '<p class="st-now" id="st-now"></p>' +
                '<p class="st-help">They live only in this browser. A backup file keeps them safe, or moves them to another phone or computer. It also keeps your watch orders, your theme and what each list shows.</p>' +
                '<p class="st-warn" id="st-full" hidden></p>' +
                '<div class="st-btns">' +
                    '<button type="button" class="st-btn" id="st-backup">' + svg(I.down) + 'Back up</button>' +
                    '<button type="button" class="st-btn" id="st-restore">' + svg(I.up) + 'Restore…</button>' +
                '</div>' +
                '<div class="st-confirm" id="st-confirm" hidden></div>' +
                '<input type="file" id="st-file" accept="application/json,.json" hidden>' +
            '</section>' +
            '</div>';
        st.box.querySelector('.sx-x').addEventListener('click', function () { st.close(); });
        var seg = st.box.querySelector('.st-seg');
        seg.addEventListener('click', function (e) {
            var b = e.target.closest('[data-theme-mode]');
            if (!b || !window.MCU_THEME) return;
            pickTheme(b.getAttribute('data-theme-mode'));
            paintSettings();
        });
        // Arrow keys move along the three choices, as in any radio group.
        seg.addEventListener('keydown', function (e) {
            var dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
            if (!dir || !window.MCU_THEME) return;
            e.preventDefault();
            var bs = Array.prototype.slice.call(seg.querySelectorAll('[data-theme-mode]'));
            var i = (bs.indexOf(document.activeElement) + dir + bs.length) % bs.length;
            pickTheme(bs[i].getAttribute('data-theme-mode'));
            paintSettings();
            bs[i].focus();
        });
        // Changed in another tab while this is open.
        function again() { if (st.isOpen()) paintSettings(); }
        document.addEventListener('mcu-theme', again);
        window.addEventListener('storage', again);
        var sw = st.box.querySelector('#st-spoil');
        sw.addEventListener('click', function () {
            var kept = setSpoilers(!spoilOn);
            paintSettings();
            toast(!spoilOn ? 'Spoiler-free mode is off' : kept ? 'Spoiler-free mode is on' : 'Spoiler-free mode is on for this page only: this browser is blocking storage for the site, or it is full.');
        });
        st.box.querySelector('#st-backup').addEventListener('click', backup);
        var file = st.box.querySelector('#st-file');
        st.box.querySelector('#st-restore').addEventListener('click', function () { file.click(); });
        file.addEventListener('change', function () {
            var f = file.files && file.files[0];
            file.value = '';
            if (!f) return;
            st.box.querySelector('#st-confirm').hidden = true;   // the plan for a file picked before this one
            // Without the title list every mark in the file would look unknown, and replacing would lose yours.
            if (!window.MCU_TITLES || !window.MCU_EXTENDED || !data().list.length) { DATA = null; toast('The list of titles didn’t load, so a backup can’t be read right now. Reload the page and try again.'); return; }
            // A backup is a few hundred KB at most; anything far bigger is not one.
            if (f.size > 5 * 1024 * 1024) { toast('That file is too big to be an MCU Watchlist backup (over 5 MB).'); return; }
            var reader = new FileReader();
            reader.onload = function () {
                var b;
                try { b = parseBackup(reader.result); } catch (err) { toast('That file is not an MCU Watchlist backup.'); return; }
                askRestore(b);
            };
            reader.onerror = function () { toast('Could not read that file.'); };
            reader.readAsText(f);
        });
        st.onClose(function () { st.box.querySelector('#st-confirm').hidden = true; });
    }
    function paintSettings() {
        var sw = st.box.querySelector('#st-spoil');
        sw.setAttribute('aria-checked', String(spoilOn));
        var mode = window.MCU_THEME ? window.MCU_THEME.mode() : 'system';
        st.box.querySelectorAll('[data-theme-mode]').forEach(function (b) {
            var on = b.getAttribute('data-theme-mode') === mode;
            b.setAttribute('aria-checked', String(on));
            b.tabIndex = on ? 0 : -1;
        });
        st.box.querySelector('#st-now').textContent = 'Saved here: ' + summary(counts(myMarks())) + '.';
        var used = usedChars(), warn = st.box.querySelector('#st-full');
        warn.hidden = used < SOFT_LIMIT;
        if (!warn.hidden) warn.textContent = 'This browser’s storage for the site is nearly full (' + Math.min(100, Math.round(used / 50000)) + '% of the usual 5 MB). Back up now, and take out watch orders you no longer need.';
    }
    function fmtDay(d) {
        return d && !isNaN(d) ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : null;
    }
    var SETTING_NAMES = { 'mcu-theme': 'theme', 'mcu-spoilers': 'spoiler-free mode', 'mcu-sources': 'what the lists show', 'mcu-path': 'the path being shown', 'mcu-badges-seen': 'badges already announced', 'mcu-orders': 'watch orders' };
    function settingName(k) { return SETTING_NAMES[k] || (k.indexOf('mcu-ui-') === 0 ? 'a list or map choice (' + k.slice(7) + ')' : k); }
    // Before anything is written: what the backup holds, what will be added or replaced, and
    // what will be left out and why.
    function askRestore(b) {
        var box = st.box.querySelector('#st-confirm'), c = counts(b.marks), day = fmtDay(b.date), ns = Object.keys(b.settings).length;
        var orders = cleanOrders(b.settings['mcu-orders'] || 'null'), nOrders = orders ? orders.lists.length : 0;
        var newOrders = nOrders ? mergeOrders(orders).add.length : 0;
        var before = myMarks(), freshAll = newMarks(b, before), fresh = freshAll.filter(isMark).length, dates = freshAll.length - fresh;
        var lost = Object.keys(before).filter(function (k) { return !Object.prototype.hasOwnProperty.call(b.marks, k); });
        var gone = lost.filter(isMark).length, goneDates = Object.keys(lost.filter(function (k) { return !isMark(k); }).reduce(function (o, k) { o[k.replace(/-[a-z]+$/, '')] = 1; return o; }, {})).length;
        var out = [];
        if (b.unknown) out.push(plural(b.unknown, 'mark') + ' for titles this site no longer lists');
        if (b.bad) out.push(plural(b.bad, 'value') + ' that can’t be right (like a watch date that doesn’t exist or is still to come)');
        b.dropped.forEach(function (d) { out.push('the setting “' + settingName(d.key) + '” (' + d.why + ')'); });
        box.innerHTML =
            '<p><b>This backup' + (day ? ' from ' + esc(day) : '') + '</b> has ' + esc(summary(c)) +
                (nOrders ? ', ' + plural(nOrders, 'watch order') : '') + (ns - (orders ? 1 : 0) > 0 ? ', plus ' + plural(ns - (orders ? 1 : 0), 'setting') : '') + '.</p>' +
            '<ul class="st-plan">' +
                '<li><b>Add to mine:</b> ' + esc(fresh ? plural(fresh, 'new mark') : 'no new marks') + (dates ? esc((fresh ? ' and ' : ', but ') + 'watch dates you don’t have') : '') + (nOrders ? ', ' + esc(newOrders ? plural(newOrders, 'new watch order') : 'no new watch orders') : '') + '. Nothing of yours changes.</li>' +
                '<li><b>Replace mine:</b> your marks become the backup’s' + (gone || goneDates ? ' (' + esc([gone ? plural(gone, 'mark') : '', goneDates ? 'watch dates or counts on ' + plural(goneDates, 'title') : ''].filter(Boolean).join(' and ')) + ' of yours not in it will go)' : '') + (ns ? '; its settings' + (nOrders ? ' and watch orders' : '') + ' take the place of yours' : '') + '. Settings the backup doesn’t have stay as they are.</li>' +
            '</ul>' +
            (out.length ? '<details class="st-drop"><summary>Left out: ' + esc(plural(out.length, 'thing')) + '</summary><ul>' + out.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' : '') +
            '<div class="st-btns">' +
                '<button type="button" class="st-btn primary" data-do="add">Add to mine</button>' +
                '<button type="button" class="st-btn danger" data-do="replace">Replace mine</button>' +
                '<button type="button" class="st-btn quiet" data-do="cancel">Cancel</button>' +
            '</div>';
        box.hidden = false;
        box.querySelector('[data-do="add"]').focus();
        box.onclick = function (e) {
            var d = e.target.closest('[data-do]');
            if (!d) return;
            if (d.dataset.do === 'cancel') { box.hidden = true; st.box.querySelector('#st-restore').focus(); return; }
            if (d.dataset.do === 'replace' && !window.confirm('Replace your marks with the ones in this backup? Marks the backup doesn’t have will be gone unless you back them up first.')) return;
            applyBackup(b, d.dataset.do === 'replace');
        };
    }
    function openSettings(from, thenRestore) {
        if (!st) buildSettings();
        paintSettings();
        st.open(from, st.box.querySelector('#st-spoil'));
        if (thenRestore) st.box.querySelector('#st-file').click();
    }

    /* ── Header buttons and keys ──────────────────────────────── */
    var tools = document.querySelector('.site-header .head-tools');
    var sBtn, gBtn;
    if (tools) {
        sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = 'theme-btn search-btn';
        sBtn.setAttribute('aria-label', 'Search the site');
        sBtn.title = 'Search the site (Ctrl+K)';
        sBtn.innerHTML = svg(I.search);
        gBtn = document.createElement('button');
        gBtn.type = 'button';
        gBtn.className = 'theme-btn gear-btn';
        gBtn.setAttribute('aria-label', 'Settings: spoilers, backup and restore');
        gBtn.title = 'Settings';
        gBtn.innerHTML = svg(I.gear);
        tools.insertBefore(gBtn, tools.firstChild);
        tools.insertBefore(sBtn, gBtn);
        sBtn.addEventListener('click', function () { openSearch(sBtn); });
        gBtn.addEventListener('click', function () { openSettings(gBtn); });
    }
    document.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
            e.preventDefault();
            if (sx && sx.isOpen()) sx.close(); else openSearch(null);
            return;
        }
        // "/" searches the page's own list where it has one (app.js), and the site elsewhere.
        if (e.key === '/' && !e.ctrlKey && !e.metaKey && !document.getElementById('q') &&
            !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable) {
            e.preventDefault();
            openSearch(null);
        }
    });

    function ready() {
        watchDom();
        try {
            var msg = window.sessionStorage.getItem('mcu-site-toast');
            if (msg) { window.sessionStorage.removeItem('mcu-site-toast'); setTimeout(function () { toast(msg); }, 300); }
            // Nearly out of room: say so once a visit (Settings says it too while it's true).
            else if (!window.sessionStorage.getItem('mcu-full-said') && usedChars() > SOFT_LIMIT) {
                window.sessionStorage.setItem('mcu-full-said', '1');
                setTimeout(function () { toast('This browser’s storage for the site is nearly full. Back up from Settings soon.'); }, 600);
            }
        } catch (e) { /* ignore */ }
        offline();
    }
    /* ── Offline: a service worker (sw.js) keeps the site's own files, so pages open without a
       connection once they've been visited. Only over http(s); opened as a file, there's none. */
    function offline() {
        if (!('serviceWorker' in navigator) || !/^https?:$/.test(window.location.protocol)) return;
        var go = function () { navigator.serviceWorker.register('sw.js').catch(function () { /* no offline copy, the site still works */ }); };
        if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

    window.MCU_SITE = {
        hidden: hidden,
        spoilers: function () { return spoilOn; },
        paint: queuePaint,
        backup: backup,
        journal: journal,
        toast: toast,
        themeUnsaved: themeUnsaved,
        restore: function (from) { openSettings(from, true); },
        search: function (from, q) { openSearch(from, q); }
    };
})();
