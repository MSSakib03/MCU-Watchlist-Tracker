/* Tools for every page, loaded right after nav.js:
 *  - Search (the magnifier, Ctrl/Cmd+K, or "/" on pages without a list search): every title
 *    from every universe, plus the pages of the site. A result opens its list at that title.
 *  - Settings (the gear): spoiler-free mode, and backing up or restoring everything saved
 *    in this browser.
 * Spoiler-free mode: any element with data-spoil="<id> <id>…" is blurred until every title it
 * names is watched. A tap shows it. Pages only add the attribute; this file does the rest.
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
            if (hide) n.setAttribute('title', 'Spoiler: tap to read');
            else if (n.getAttribute('title') === 'Spoiler: tap to read') n.removeAttribute('title');
        });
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
    // A tap on a hidden text shows it, and does nothing else.
    document.addEventListener('click', function (e) {
        var s = e.target && e.target.closest && e.target.closest('.spoil-on');
        if (!s) return;
        e.preventDefault();
        e.stopPropagation();
        shown[s.textContent] = true;
        s.classList.remove('spoil-on');
        s.removeAttribute('title');
    }, true);
    window.addEventListener('mcu-watched', queuePaint);
    window.addEventListener('storage', function (e) {
        if (e.key === SPOIL_KEY) { spoilOn = e.newValue === 'hide'; markRoot(); fire(); }
        if (!e.key || e.key === SPOIL_KEY || e.key.indexOf(PREFIX) === 0) queuePaint();
    });
    function fire() { try { document.dispatchEvent(new CustomEvent('mcu-spoilers', { detail: spoilOn })); } catch (e) { /* old browser */ } }
    function setSpoilers(on) {
        spoilOn = !!on;
        put(SPOIL_KEY, spoilOn ? 'hide' : null);
        if (!spoilOn) shown = {};
        markRoot();
        paintSpoilers();
        fire();
    }

    /* ── Small helpers: toast and dialogs ─────────────────────── */
    var toastEl, toastTimer;
    function toast(msg) {
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.className = 'site-toast';
            toastEl.setAttribute('role', 'status');
            toastEl.setAttribute('aria-live', 'polite');
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3200);
    }
    // A modal box: Esc or a click outside closes it, Tab stays inside, focus goes back after.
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
                requestAnimationFrame(function () { back.classList.add('in'); });
                if (first) first.focus();
            },
            close: function () {
                if (back.hidden) return;
                back.hidden = true;
                back.classList.remove('in');
                root.classList.remove('sx-lock');
                if (onClose) onClose();
                if (opener && opener.focus) opener.focus();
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
            var f = Array.prototype.filter.call(box.querySelectorAll('button,input,a[href],[tabindex="0"]'), function (n) { return !n.disabled && n.offsetParent !== null; });
            if (!f.length) return;
            var a = f[0], z = f[f.length - 1];
            if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
            else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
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
    function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
    // "Spider-Man: No Way Home" also answers to "nwh"; "Guardians of the Galaxy" to "gotg".
    function initials(s) {
        return norm(s).split(' ').map(function (w) { return /^\d+$/.test(w) ? w : w.charAt(0); }).join('');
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
                title: norm(title),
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
                names: [c.label].concat(c.names || []).map(norm),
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
        var words = norm(q).split(' ').filter(Boolean);
        if (!words.length) return { pages: pages(), titles: [], chars: [] };
        var pg = pages().filter(function (p) {
            var h = norm(p.label + ' ' + p.sub);
            return words.every(function (w) { return h.indexOf(w) !== -1; });
        });
        var whole = norm(q), res = [];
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
                var via = e.title.indexOf(norm(m.ch.short)) !== -1 ? '' : m.ch.short + (small ? ', a small part' : '');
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

    var sx = null, sxInput, sxList, sxItems = [], sxActive = -1;
    function buildSearch() {
        sx = modal('sx-search', 'Search the site');
        sx.box.innerHTML =
            '<div class="sx-bar">' + svg(I.search) +
                '<input type="search" id="sx-q" placeholder="Search titles, characters and pages" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="sx-list" aria-autocomplete="list">' +
                '<button type="button" class="sx-x" aria-label="Close search">' + svg(I.x) + '</button>' +
            '</div>' +
            '<div class="sx-list" id="sx-list" role="listbox" aria-label="Results"></div>' +
            '<div class="sx-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>';
        sxInput = sx.box.querySelector('#sx-q');
        sxList = sx.box.querySelector('#sx-list');
        sx.box.querySelector('.sx-x').addEventListener('click', function () { sx.close(); });
        var timer;
        sxInput.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(renderResults, 60); });
        sxInput.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!sxItems.length) return;
                setActive((sxActive + (e.key === 'ArrowDown' ? 1 : -1) + sxItems.length) % sxItems.length);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (sxItems[sxActive]) sxItems[sxActive].click();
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
            if (it) { var i = sxItems.indexOf(it); if (i !== -1 && i !== sxActive) setActive(i, true); }
        });
        // Results move with marks made elsewhere on the page.
        window.addEventListener('mcu-watched', function () { if (sx.isOpen()) paintChecks(); });
    }
    function setActive(i, noScroll) {
        if (sxItems[sxActive]) sxItems[sxActive].classList.remove('on');
        sxActive = i;
        var it = sxItems[i];
        if (!it) { sxInput.removeAttribute('aria-activedescendant'); return; }
        it.classList.add('on');
        sxInput.setAttribute('aria-activedescendant', it.id);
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
    function renderResults() {
        var q = sxInput.value, r = find(q), D = data(), html = '', n = 0;
        if (r.pages.length) {
            html += '<div class="sx-sec">' + (q.trim() ? 'Pages' : 'Go to a page') + '</div>';
            r.pages.forEach(function (p) {
                html += '<div class="sx-row"><button type="button" class="sx-item page" id="sx-i' + (n++) + '" role="option" data-href="' + esc(p.href) + '" style="--u:' + p.color + '">' +
                    '<span class="sx-ic">' + svg(I.page) + '</span><span class="sx-tx"><b>' + esc(p.label) + '</b><small>' + esc(p.sub) + '</small></span></button></div>';
            });
        }
        if (r.chars.length) {
            html += '<div class="sx-sec">Characters</div>';
            r.chars.forEach(function (m) {
                var ch = m.ch, n2 = charTitles(ch).filter(function (id) { return D.byId[id]; }).length;
                html += '<div class="sx-row"><button type="button" class="sx-item char" id="sx-i' + (n++) + '" role="option" data-href="' + esc(charPage(ch) + '#c=' + ch.key) + '" style="--u:var(--gold)">' +
                    '<span class="sx-ic">' + svg(I.person) + '</span><span class="sx-tx"><b>' + esc(ch.c.label) + '</b><small>In ' + n2 + ' title' + (n2 === 1 ? '' : 's') + ' · show only these in the list</small></span></button></div>';
            });
        }
        if (r.titles.length) {
            html += '<div class="sx-sec">Titles</div>';
            r.titles.forEach(function (x) {
                var t = x.e.t, U = D.U[uni(t)] || {}, out = isOut(t), w = out && watched(t.id);
                html += '<div class="sx-row' + (w ? ' done' : '') + '">' +
                    '<button type="button" class="sx-item" id="sx-i' + (n++) + '" role="option" data-href="' + esc(pageOf(t) + '#t=' + t.id) + '" style="--u:' + (U.color || 'var(--u-mcu)') + '">' +
                        '<span class="sx-dot"></span><span class="sx-tx"><b>' + esc(t.title) + '</b><small>' + esc(metaOf(t)) + (x.note ? ' · <i>found in its note</i>' : x.via ? ' · <i>with ' + esc(x.via) + '</i>' : '') + '</small></span></button>' +
                    (out
                        ? '<button type="button" class="sx-wt" data-id="' + esc(t.id) + '" aria-pressed="' + w + '" aria-label="Watched: ' + esc(t.title) + '" title="' + (w ? 'Watched' : 'Mark as watched') + '">' + svg(I.check) + '</button>'
                        : '<span class="sx-soon">Not out</span>') +
                '</div>';
            });
        }
        if (!n) html = '<p class="sx-none">Nothing matches “' + esc(q.trim()) + '”. Try part of a title, a character, a year or a universe.</p>';
        sxList.innerHTML = html;
        sxItems = Array.prototype.slice.call(sxList.querySelectorAll('.sx-item'));
        sxActive = -1;
        setActive(sxItems.length ? 0 : -1, true);
        sxList.scrollTop = 0;
    }
    function paintChecks() {
        sxList.querySelectorAll('.sx-wt').forEach(function (b) {
            var w = watched(b.getAttribute('data-id'));
            b.setAttribute('aria-pressed', String(w));
            b.title = w ? 'Watched' : 'Mark as watched';
            b.parentNode.classList.toggle('done', w);
        });
    }
    function toggleWatched(b) {
        var id = b.getAttribute('data-id'), on = !watched(id);
        if (!put(PREFIX + id + '-wt', on ? 'true' : null)) { toast('This browser is not saving marks.'); return; }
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
        if (a.pathname === window.location.pathname && a.search === window.location.search) {
            if (window.location.hash === a.hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
            else window.location.replace(a.hash);
        } else window.location.href = a.href;
    }
    function openSearch(from) {
        if (!sx) buildSearch();
        sxInput.value = '';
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
    var journal = {
        today: function () { return ymd(new Date()); },
        date: function (id) { var v = get(PREFIX + id + '-dt'); return v && DT_RE.test(v) ? v : null; },
        setDate: function (id, v) { put(PREFIX + id + '-dt', v && DT_RE.test(v) ? v : null); },
        times: function (id) { return watched(id) ? Math.max(1, int(get(PREFIX + id + '-n'), 2, 99)) : 0; },
        setTimes: function (id, n) { n = Math.min(99, Math.max(1, n | 0)); put(PREFIX + id + '-n', n > 1 ? String(n) : null); },
        rating: function (id) { return int(get(PREFIX + id + '-rt'), 1, 10); },
        setRating: function (id, r) { r = int(r, 1, 10); put(PREFIX + id + '-rt', r ? String(r) : null); },
        note: function (id) { return (get(PREFIX + id + '-rv') || '').slice(0, NOTE_MAX); },
        setNote: function (id, v) { v = String(v || '').trim().slice(0, NOTE_MAX); put(PREFIX + id + '-rv', v || null); },
        // Every place that ticks or unticks a title calls this right after.
        onWatch: function (id, on) {
            if (on) { if (!journal.date(id)) journal.setDate(id, ymd(new Date())); }
            else { put(PREFIX + id + '-dt', null); put(PREFIX + id + '-n', null); }
            if (window.MCU_BADGES) setTimeout(function () { window.MCU_BADGES.check(toast); }, 0);
        }
    };

    /* ── Settings: spoilers, backup and restore ───────────────── */
    var st = null;
    function counts(marks) {
        var c = { wt: 0, dl: 0, sk: 0, ep: 0, rt: 0, rv: 0 };
        Object.keys(marks).forEach(function (k) { var m = /-(wt|dl|sk|ep|rt|rv)$/.exec(k); if (m) c[m[1]]++; });
        return c;
    }
    // The journal's values, checked the same way when saved and when read from a backup.
    function goodJournal(type, v) {
        if (typeof v !== 'string') v = v == null ? '' : String(v);
        if (type === 'dt') return DT_RE.test(v) ? v : null;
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
            if (v != null) out[k] = v;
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
    // Reads a backup from any version of the site. Old ones keep marks on retired combined ids,
    // which are spread onto the titles they stood for.
    // A setting from a backup is kept only where it is one this site writes, in the form it writes.
    function goodSetting(k, v) {
        if (k === 'mcu-theme') return v === 'light' || v === 'dark';
        if (k === 'mcu-spoilers') return v === 'hide';
        if (k === 'mcu-sources') {
            try { var o = JSON.parse(v); return !!o && Array.isArray(o.src); } catch (e) { return false; }
        }
        if (k === 'mcu-orders') {
            try { var od = JSON.parse(v); return !!od && Array.isArray(od.lists); } catch (e) { return false; }
        }
        if (k === 'mcu-path') return /^[a-z0-9-]{1,40}$/.test(v);
        if (k === 'mcu-badges-seen') return /^[a-z0-9-]+(,[a-z0-9-]+)*$/.test(v);
        return k.indexOf('mcu-ui-') === 0;
    }
    function parseBackup(text) {
        var json = JSON.parse(text);
        var prog = json && typeof json === 'object' ? (json.progress || json) : null;
        if (!prog || typeof prog !== 'object' || Array.isArray(prog)) throw new Error('bad');
        var old = !(json.app === 'mcu-watchlist-tracker' && json.version >= 2);
        var byId = data().byId, legacyIds = window.MCU_LEGACY_IDS || {}, marks = {}, entries = 0, unknown = 0;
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
                if (!jv) return;
                if (known(m[1])) marks[m[1] + '-' + m[2]] = jv; else unknown++;
                return;
            }
            if (m[2] === 'ep') {
                // Episode ticks: kept as they are, for a title this site still lists.
                var v = prog[k];
                if (typeof v !== 'string' || !EP_RE.test(v) || v.indexOf('1') === -1) return;
                if (known(m[1])) marks[m[1] + '-ep'] = v; else unknown++;
                return;
            }
            if (!(prog[k] === true || prog[k] === 'true')) return;
            var list = known(m[1]) ? [m[1]] : old && own(legacyIds, m[1]) && Array.isArray(legacyIds[m[1]]) ? legacyIds[m[1]] : [];
            if (!list.length) { unknown++; return; }
            list.forEach(function (id) { if (known(id)) marks[id + '-' + m[2]] = true; });
        });
        var settings = {};
        if (json.settings && typeof json.settings === 'object' && !Array.isArray(json.settings)) {
            Object.keys(json.settings).slice(0, 300).forEach(function (k) {
                var v = json.settings[k];
                if (/^mcu-[a-z0-9-]+$/i.test(k) && k.indexOf(PREFIX) !== 0 && !own(SKIP_SETTINGS, k) && typeof v === 'string' && v.length < 20000 && goodSetting(k, v)) settings[k] = v;
            });
        }
        if (!entries && !Object.keys(settings).length) throw new Error('bad');
        return { marks: marks, settings: settings, date: json.exported ? new Date(json.exported) : null, unknown: unknown };
    }
    function applyBackup(b, replace) {
        var before = myMarks(), added = 0, addedOrders = 0, ok = true;
        if (replace) {
            Object.keys(before).forEach(function (k) { put(PREFIX + k, null); });
            Object.keys(b.settings).forEach(function (k) { ok = put(k, b.settings[k]) && ok; });
        }
        Object.keys(b.marks).forEach(function (k) {
            if (!replace && before[k]) return;
            ok = put(PREFIX + k, b.marks[k] === true ? 'true' : b.marks[k]) && ok;
            added++;
        });
        // Adding keeps your own watch orders and adds the backup's that have a name you don't use.
        if (!replace && b.settings['mcu-orders']) {
            try {
                var mine = JSON.parse(get('mcu-orders') || 'null') || { v: 1, lists: [] }, theirs = JSON.parse(b.settings['mcu-orders']);
                var names = mine.lists.map(function (l) { return String(l.name).toLowerCase(); });
                theirs.lists.forEach(function (l) {
                    if (!l || typeof l.name !== 'string' || !Array.isArray(l.ids) || names.indexOf(l.name.toLowerCase()) !== -1) return;
                    mine.lists.push(l); names.push(l.name.toLowerCase()); addedOrders++;
                });
                ok = put('mcu-orders', JSON.stringify(mine)) && ok;
            } catch (e) { /* a bad list is left out */ }
        }
        if (!ok) { toast('This browser would not save the backup.'); return; }
        var msg = replace ? 'Restored the backup: ' + summary(counts(b.marks)) + '.' :
            added || addedOrders ? 'Added ' + [added ? plural(added, 'mark') : '', addedOrders ? plural(addedOrders, 'watch order') : ''].filter(Boolean).join(' and ') + ' from the backup.' : 'Nothing new in that backup: every mark is already here.';
        try { window.sessionStorage.setItem('mcu-site-toast', msg); } catch (e) { /* ignore */ }
        window.location.reload();
    }
    function buildSettings() {
        st = modal('sx-settings', 'Settings');
        st.box.innerHTML =
            '<div class="st-head"><h2>Settings</h2><button type="button" class="sx-x" aria-label="Close settings">' + svg(I.x) + '</button></div>' +
            '<section class="st-sec">' +
                '<button type="button" class="st-switch" id="st-spoil" role="switch">' +
                    '<span class="st-tx"><b>Spoiler-free mode</b><small>Blurs notes and map labels about titles you haven’t watched yet. Tap a blurred line to read it.</small></span>' +
                    '<span class="st-knob" aria-hidden="true"></span></button>' +
            '</section>' +
            '<section class="st-sec">' +
                '<h3>Your marks</h3>' +
                '<p class="st-now" id="st-now"></p>' +
                '<p class="st-help">They live only in this browser. A backup file keeps them safe, or moves them to another phone or computer. It also keeps your theme and what each list shows.</p>' +
                '<div class="st-btns">' +
                    '<button type="button" class="st-btn" id="st-backup">' + svg(I.down) + 'Back up</button>' +
                    '<button type="button" class="st-btn" id="st-restore">' + svg(I.up) + 'Restore…</button>' +
                '</div>' +
                '<div class="st-confirm" id="st-confirm" hidden></div>' +
                '<input type="file" id="st-file" accept="application/json,.json" hidden>' +
            '</section>';
        st.box.querySelector('.sx-x').addEventListener('click', function () { st.close(); });
        var sw = st.box.querySelector('#st-spoil');
        sw.addEventListener('click', function () {
            setSpoilers(!spoilOn);
            paintSettings();
            toast(spoilOn ? 'Spoiler-free mode is on' : 'Spoiler-free mode is off');
        });
        st.box.querySelector('#st-backup').addEventListener('click', backup);
        var file = st.box.querySelector('#st-file');
        st.box.querySelector('#st-restore').addEventListener('click', function () { file.click(); });
        file.addEventListener('change', function () {
            var f = file.files && file.files[0];
            file.value = '';
            if (!f) return;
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
        st.box.querySelector('#st-now').textContent = 'Saved here: ' + summary(counts(myMarks())) + '.';
    }
    function fmtDay(d) {
        return d && !isNaN(d) ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : null;
    }
    function askRestore(b) {
        var box = st.box.querySelector('#st-confirm'), c = counts(b.marks), day = fmtDay(b.date), ns = Object.keys(b.settings).length;
        box.innerHTML =
            '<p><b>This backup' + (day ? ' from ' + esc(day) : '') + '</b> has ' + esc(summary(c)) + (ns ? ', plus your settings' : '') + '.' +
                (b.unknown ? ' ' + plural(b.unknown, 'mark') + ' for titles this site no longer lists will be left out.' : '') + '</p>' +
            '<div class="st-btns">' +
                '<button type="button" class="st-btn primary" data-do="add">Add to mine</button>' +
                '<button type="button" class="st-btn danger" data-do="replace">Replace mine</button>' +
                '<button type="button" class="st-btn quiet" data-do="cancel">Cancel</button>' +
            '</div>' +
            '<p class="st-help">Add to mine keeps every mark you have and adds the backup’s. Replace mine clears your marks and puts the backup’s in their place' + (ns ? ', with its settings' : '') + '.</p>';
        box.hidden = false;
        box.querySelector('[data-do="add"]').focus();
        box.onclick = function (e) {
            var d = e.target.closest('[data-do]');
            if (!d) return;
            if (d.dataset.do === 'cancel') { box.hidden = true; st.box.querySelector('#st-restore').focus(); return; }
            if (d.dataset.do === 'replace' && !window.confirm('Replace all your marks with the ones in this backup? Your current marks will be gone unless you back them up first.')) return;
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
            if (sx && sx.isOpen()) sx.close(); else openSearch(sBtn);
            return;
        }
        // "/" searches the page's own list where it has one (app.js), and the site elsewhere.
        if (e.key === '/' && !e.ctrlKey && !e.metaKey && !document.getElementById('q') &&
            !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable) {
            e.preventDefault();
            openSearch(sBtn);
        }
    });

    function ready() {
        watchDom();
        try {
            var msg = window.sessionStorage.getItem('mcu-site-toast');
            if (msg) { window.sessionStorage.removeItem('mcu-site-toast'); setTimeout(function () { toast(msg); }, 300); }
        } catch (e) { /* ignore */ }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

    window.MCU_SITE = {
        hidden: hidden,
        spoilers: function () { return spoilOn; },
        paint: queuePaint,
        backup: backup,
        journal: journal,
        toast: toast,
        restore: function (from) { openSettings(from, true); },
        search: function (from) { openSearch(from); }
    };
})();
