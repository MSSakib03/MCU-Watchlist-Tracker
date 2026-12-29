/* My Orders (my-orders.html): watch orders of your own. Each one is a name and a list of titles
 * in the order you want them.
 *  - The page opens on your orders as cards; "New watch order" or a ready-made path starts one.
 *  - Inside an order: its name is edited in place, titles are added from a filterable list of
 *    every title (tap Add), and moved with the ↑ ↓ buttons, by dragging the handle, or with the
 *    arrow keys on the handle. Ticks are the same watched marks every page uses.
 * Saved as `mcu-orders` = { v: 1, lists: [{ id, name, ids: [...] }] }, so backups carry them.
 * The order open right now is kept per tab (sessionStorage `mcu-orders-cur`), so two tabs can
 * have different orders open; older saves had it as `cur` in `mcu-orders`, which is ignored.
 * A share link ends in #order=<name>.<id~id~...>, the name URL-encoded with its dots as %2E
 * (the last dot splits name from titles, so older links with a dot in the name still work):
 * it shows that order read-only, with "Save a copy" to keep it. */
(function () {
    'use strict';
    var app = document.getElementById('app');
    if (!app) return;
    var KEY = 'mcu-orders', PREFIX = 'mcu-global-';
    var TITLES = (window.MCU_TITLES || []).concat(window.MCU_EXTENDED || []);
    var U = window.MCU_UNIVERSES || {}, TYPES = window.MCU_TYPES || {}, PATHS = window.MCU_PATHS || [];
    // Titles by id, with no inherited names: "constructor" or "__proto__" in a link is no title.
    var BY = Object.create(null);
    TITLES.forEach(function (t) { BY[t.id] = t; });
    function has(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(BY, id); }
    var CUR_KEY = 'mcu-orders-cur';
    function sget(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
    function sput(k, v) { try { if (v == null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch (e) { /* this tab only */ } }
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    // While the orders can't be saved (storage blocked or full), every message says so.
    var NOT_SAVED = 'This browser is not saving your orders: they go when you close the page.', unsaved = false;
    var said = '', offer = null;
    function toast(m, opt) { said = m; offer = opt; if (window.MCU_SITE) MCU_SITE.toast(!unsaved || m === NOT_SAVED ? m : m.replace(/\.$/, '') + '. ' + NOT_SAVED, opt); }
    function watched(id) { return get(PREFIX + id + '-wt') === 'true'; }
    function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function released(t) {
        if (t.released === true) return true;
        var p = String(t.date).split('-').map(Number);
        if (p[2]) return new Date(p[0], p[1] - 1, p[2]) <= today();
        return (p[1] ? new Date(p[0], p[1], 0) : new Date(p[0], 11, 31)) < today();
    }
    function setWatched(id, on) {
        if (!put(PREFIX + id + '-wt', on ? 'true' : null)) { toast('That mark wasn’t saved: this browser is blocking storage for the site, or it is full.'); return false; }
        put(PREFIX + id + '-ep', null);
        if (on) put(PREFIX + id + '-sk', null);
        if (window.MCU_SITE && MCU_SITE.journal) MCU_SITE.journal.onWatch(id, on);
        return true;
    }
    function minutes(t) { var v = (window.MCU_RUNTIME || {})[t.id]; return v == null ? 0 : parseInt(String(v).replace('~', ''), 10) || 0; }
    function norm(s) { return (' ' + s).toLowerCase().replace(/&| and (?=.)/g, ' ').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
    // A name cut to n characters, never through the middle of an emoji (half of one can't go in a link).
    function clip(s, n) { return Array.from(String(s).slice(0, n)).filter(function (c) { return !/^[\uD800-\uDFFF]$/.test(c); }).join(''); }
    function sortTime(t) { var p = String(t.date).split('-').map(Number); return (p[2] ? new Date(p[0], p[1] - 1, p[2]) : p[1] ? new Date(p[0], p[1], 0) : new Date(p[0], 11, 31)).getTime(); }
    var I = {
        grip: '<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        up: '<path d="m6 14 6-6 6 6"/>',
        down: '<path d="m6 10 6 6 6-6"/>',
        back: '<path d="M15 6l-6 6 6 6"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
        sort: '<path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3"/>',
        trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
        play: '<polygon points="7 4 20 12 7 20 7 4"/>',
        pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
    };
    function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }

    // The kinds of title the "Add titles" list can narrow to.
    function isMcu(t) { return (t.universe || 'mcu') === 'mcu'; }
    var KINDS = [
        { key: 'all', label: 'All', test: function () { return true; } },
        { key: 'films', label: 'MCU films', test: function (t) { return isMcu(t) && t.type === 'movie'; } },
        { key: 'series', label: 'MCU series', test: function (t) { return isMcu(t) && t.type === 'series'; } },
        { key: 'more', label: 'More MCU', test: function (t) { return isMcu(t) && t.type !== 'movie' && t.type !== 'series'; } }
    ].concat(Object.keys(U).filter(function (u) { return u !== 'mcu'; }).map(function (u) {
        return { key: u, label: U[u].label, test: function (t) { return t.universe === u; } };
    }));

    /* ── Saved orders ── */
    function load() {
        var d = null;
        try { d = JSON.parse(get(KEY) || 'null'); } catch (e) { d = null; }
        if (!d || typeof d !== 'object' || !Array.isArray(d.lists)) d = { lists: [] };
        // Each list once by id, each title once in a list, and only titles this site lists.
        var seenIds = Object.create(null);
        var lists = d.lists.filter(function (l) { return l && typeof l.name === 'string' && Array.isArray(l.ids); }).map(function (l) {
            var id = typeof l.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(l.id) ? l.id : newId();
            while (seenIds[id]) id = newId();
            seenIds[id] = 1;
            var seen = Object.create(null);
            return { id: id, name: clip(l.name, 60), ids: l.ids.filter(function (x) { if (!has(x) || seen[x]) return false; seen[x] = 1; return true; }) };
        });
        return { v: 1, lists: lists };
    }
    var data = load();
    // The order open in this tab.
    var curId = sget(CUR_KEY);
    function setCur(id) { curId = id; sput(CUR_KEY, id); }
    function save() { unsaved = !put(KEY, JSON.stringify(data)); if (unsaved) toast(NOT_SAVED); }
    function cur() { return data.lists.filter(function (l) { return l.id === curId; })[0] || null; }
    function newId() { return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
    function freeName(name, except) {
        var base = clip(name.trim(), 60).trim() || 'My watch order', n = base, i = 2;
        var names = data.lists.filter(function (l) { return l !== except; }).map(function (l) { return l.name.toLowerCase(); });
        while (names.indexOf(n.toLowerCase()) !== -1) { var end = ' ' + (i++); n = clip(base, 60 - end.length) + end; }
        return n;
    }
    // Backups keep at most this many orders (site.js cleanOrders), so no more can be made.
    var MAX_LISTS = 200;
    function addList(name, ids) {
        if (data.lists.length >= MAX_LISTS) { toast('You have ' + MAX_LISTS + ' watch orders, the most this page keeps. Delete one to make room.'); return null; }
        var seen = Object.create(null);
        var l = { id: newId(), name: freeName(name), ids: (ids || []).filter(function (id) { if (!has(id) || seen[id]) return false; seen[id] = 1; return true; }) };
        data.lists.push(l);
        setCur(l.id);
        save();
        return l;
    }

    /* ── A shared order in the link ── */
    var shared = null;
    (function () {
        if (!/^#order=/.test(window.location.hash)) return;
        // The titles follow the last dot; everything before it is the name.
        var m = /^#order=(.*)\.([a-z0-9_~]*)$/i.exec('#' + window.location.hash.slice(1).split('#')[0].replace(/(%20|[\s),;:!?'"])+$/, ''));
        var name = '';
        if (m) { try { name = clip(decodeURIComponent(m[1]).trim(), 60); } catch (e) { name = clip(m[1], 60); } }
        var seen = Object.create(null);
        var ids = m ? m[2].split('~').filter(function (id) { if (!has(id) || seen[id]) return false; seen[id] = 1; return true; }) : [];
        shared = { name: name || 'Shared order', ids: ids, broken: !ids.length };
    })();
    function shareLink(l) {
        var u = new URL('my-orders.html', window.location.href);
        u.search = '';
        u.hash = 'order=' + encodeURIComponent(l.name).replace(/\./g, '%2E') + '.' + l.ids.join('~');
        return u.toString();
    }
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

    var root = document.createElement('div');
    root.className = 'or';
    app.appendChild(root);

    /* ── Pieces ── */
    function metaOf(t) {
        var bits = [String(t.date).slice(0, 4), (TYPES[t.type] || {}).label || t.type];
        if (!isMcu(t)) bits.push((U[t.universe] || {}).label || t.universe);
        return bits.join(' · ');
    }
    function stats(ids) {
        var ts = ids.filter(has).map(function (id) { return BY[id]; }), out = ts.filter(released);
        var w = out.filter(function (t) { return watched(t.id); });
        var left = out.filter(function (t) { return !watched(t.id); }).reduce(function (n, t) { return n + minutes(t); }, 0);
        var next = ts.filter(function (t) { return released(t) && !watched(t.id); })[0] || null;
        return { n: ts.length, out: out.length, w: w.length, left: left, next: next };
    }
    function sumText(s) {
        return s.n + ' title' + (s.n === 1 ? '' : 's') + ' · ' + s.w + ' of ' + s.out + ' watched' + (s.left ? ' · about ' + (s.left < 60 ? s.left + ' min' : Math.round(s.left / 60) + 'h') + ' left' : '');
    }
    function bar(s) {
        var pct = s.out ? Math.round(s.w / s.out * 100) : 0;
        return '<div class="or-bar-p" role="progressbar" aria-label="Watched" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>';
    }
    function itemHtml(t, i, n, readOnly) {
        var w = released(t) && watched(t.id), name = esc(t.title);
        return '<li class="or-item' + (w ? ' done' : '') + '" data-id="' + t.id + '">' +
            (readOnly ? '' : '<button type="button" class="or-grip" aria-label="Drag to move ' + name + ', or press the up and down arrow keys">' + svg(I.grip) + '</button>') +
            '<span class="or-n">' + (i + 1) + '</span>' +
            '<span class="or-tt"><b>' + name + '</b><small>' + esc(metaOf(t)) + '</small></span>' +
            '<span class="or-ctrl">' +
                (readOnly ? '' : '<button type="button" class="or-mv" data-mv="-1" aria-label="Move ' + name + ' up"' + (i === 0 ? ' disabled' : '') + '>' + svg(I.up) + '</button>' +
                    '<button type="button" class="or-mv" data-mv="1" aria-label="Move ' + name + ' down"' + (i === n - 1 ? ' disabled' : '') + '>' + svg(I.down) + '</button>') +
                (released(t) ? '<button type="button" class="or-wt" aria-pressed="' + w + '" aria-label="Watched: ' + name + '">' + svg(I.check) + '</button>'
                    : '<span class="or-soon">Not out yet</span>') +
                (readOnly ? '' : '<button type="button" class="or-rm" aria-label="Take ' + name + ' out of this order">' + svg(I.x) + '</button>') +
            '</span></li>';
    }
    function pathChips() {
        return PATHS.length ? '<div class="or-paths">' + PATHS.map(function (p) {
            return '<button type="button" class="chip" data-path="' + p.key + '" title="' + esc(p.tip) + '">' + esc(p.label) + ' <small>' + p.ids.length + '</small></button>';
        }).join('') + '</div>' : '';
    }

    /* ── The add panel: every title, narrowed by kind and by search ── */
    var addKind = 'films', addQ = '', addMore = false;
    // Nothing found: says so when only the picked kind has no match (Blade under "MCU films").
    function noneText() {
        var n = norm(addQ), kind = KINDS.filter(function (k) { return k.key === addKind; })[0];
        if (!n || !kind || kind.key === 'all' || !TITLES.some(function (t) { return norm(t.title).indexOf(n) !== -1; })) return 'No title matches.';
        return 'No match in ' + esc(kind.label) + '. <button type="button" class="or-link" data-kind="all">Look in all titles</button>';
    }
    function addList_() {
        var n = norm(addQ), kind = KINDS.filter(function (k) { return k.key === addKind; })[0] || KINDS[0];
        return TITLES.filter(function (t) { return kind.test(t) && (!addQ.trim() || n && norm(t.title).indexOf(n) !== -1); })
            .sort(function (a, b) { return sortTime(a) - sortTime(b); });
    }
    function addRows() {
        var l = cur(), list = addList_(), shown = addMore ? list : list.slice(0, 40), inOrder = {};
        l.ids.forEach(function (id) { inOrder[id] = true; });
        var notIn = list.filter(function (t) { return !inOrder[t.id]; }).length;
        return '<p class="or-addsum" aria-live="polite">' + list.length + ' title' + (list.length === 1 ? '' : 's') +
            (notIn && notIn <= 60 && (addKind !== 'all' || addQ) ? ' · <button type="button" class="or-link" data-or="add-all">Add all ' + notIn + '</button>' : '') + '</p>' +
            (list.length ? '<ul class="or-pick-list">' + shown.map(function (t) {
                var on = !!inOrder[t.id];
                return '<li><span class="or-tt"><b>' + esc(t.title) + '</b><small>' + esc(metaOf(t)) + '</small></span>' +
                    '<button type="button" class="or-add-btn" data-add="' + t.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'In your order: ' : 'Add ') + esc(t.title) + (on ? '. Press to take it out' : '') + '">' +
                    (on ? svg(I.check) + 'Added' : svg(I.plus) + 'Add') + '</button></li>';
            }).join('') + '</ul>' : '<p class="or-none">' + noneText() + '</p>') +
            (!addMore && list.length > 40 ? '<button type="button" class="mini-btn or-more" data-or="more">Show all ' + list.length + '</button>' : '');
    }
    function paintAdd() {
        var box = root.querySelector('.or-addrows');
        if (box) box.innerHTML = addRows();
    }

    /* ── Drawing ── */
    var undo = null, gone = null, pickKey = '';
    // Redraws the page. The list to add from keeps its place while it shows the same titles.
    function paint(focusSel) {
        var pick = root.querySelector('.or-pick-list'), at = pick ? pick.scrollTop : 0, was = pickKey;
        pickKey = [curId, addKind, addQ].join('|');
        draw(focusSel);
        pick = root.querySelector('.or-pick-list');
        if (pick && at && was === pickKey) pick.scrollTop = at;
    }
    function draw(focusSel) {
        var html = '';
        if (shared && shared.broken) {
            root.innerHTML = '<section class="share-bar or-shared" role="alert"><div class="sb-txt"><b>This share link doesn’t work</b><span>It has no titles this site knows. It may have been cut short when it was copied; ask for the link again.</span></div>' +
                '<div class="sb-acts"><button class="mini-btn" type="button" data-or="mine">Show my orders</button></div></section>';
            if (focusSel) { var fb = root.querySelector(focusSel); if (fb) fb.focus(); }
            return;
        }
        if (shared) {
            var ss = stats(shared.ids);
            html = '<section class="share-bar or-shared"><div class="sb-txt"><b>' + esc(shared.name) + '</b><span>A watch order someone shared with you. ' + esc(sumText(ss)) + '.</span></div>' +
                '<div class="sb-acts"><button class="mini-btn primary" type="button" data-or="keep">Save a copy</button><button class="mini-btn" type="button" data-or="mine">Back to mine</button></div></section>' +
                '<ol class="or-list ro">' + shared.ids.map(function (id, i) { return itemHtml(BY[id], i, shared.ids.length, true); }).join('') + '</ol>';
            root.innerHTML = html;
            if (focusSel) { var fs = root.querySelector(focusSel); if (fs) fs.focus(); }
            return;
        }
        var l = cur();
        if (!l) {
            // All your orders, as cards.
            if (!data.lists.length) {
                html += '<section class="or-intro"><h2>Make your own watch order</h2>' +
                    '<ol class="or-steps"><li><b>Start one</b><span>Empty, or from a ready-made path below.</span></li>' +
                    '<li><b>Add titles</b><span>Pick them from the full list, by kind or by name.</span></li>' +
                    '<li><b>Put them in order</b><span>Use ↑ ↓, or drag a title by its handle.</span></li></ol>' +
                    '<button type="button" class="mini-btn primary or-new" data-or="new">' + svg(I.plus) + 'New watch order</button></section>';
            } else {
                html += '<div class="or-head"><h2>Your watch orders</h2><button type="button" class="mini-btn primary" data-or="new">' + svg(I.plus) + 'New watch order</button></div>' +
                    '<ul class="or-cards">' + data.lists.map(function (x) {
                        var s = stats(x.ids);
                        return '<li><button type="button" class="or-card" data-open="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><span>' + esc(sumText(s)) + '</span>' + bar(s) +
                            '<small>' + (s.next ? 'Next: ' + esc(s.next.title) : s.n ? (s.out ? 'All watched' : 'Nothing out yet') : 'Empty: add titles') + '</small></button></li>';
                    }).join('') + '</ul>';
            }
            if (gone) html = '<div class="or-undo" role="status">Deleted “' + esc(gone.list.name) + '”. <button type="button" class="or-link" data-or="undo-delete">Undo</button></div>' + html;
            if (PATHS.length) html += '<h3 class="or-k">Start from a ready-made path</h3>' + pathChips();
            root.innerHTML = html;
            if (focusSel) { var f0 = root.querySelector(focusSel); if (f0) f0.focus(); }
            return;
        }
        // A title that was taken out and added again has nothing left to undo.
        if (undo && undo.id && l.ids.indexOf(undo.id) !== -1) undo = null;
        whole(l);
        var s = stats(l.ids);
        html += '<button type="button" class="or-back" data-or="home">' + svg(I.back) + 'All orders</button>' +
            '<div class="or-title"><label class="sr-only" for="or-name">Order name (type to rename)</label><input id="or-name" type="text" maxlength="60" value="' + esc(l.name) + '" autocomplete="off" title="Type to rename">' + svg(I.pen) + '</div>' +
            '<p class="or-sum" aria-live="polite">' + esc(sumText(s)) + '</p>' + bar(s) +
            '<div class="or-acts">' +
                '<button type="button" class="mini-btn" data-or="share"' + (l.ids.length ? '' : ' disabled') + '>' + svg(I.link) + 'Copy share link</button>' +
                '<button type="button" class="mini-btn" data-or="sort"' + (l.ids.length > 1 ? '' : ' disabled') + '>' + svg(I.sort) + 'Sort by release date</button>' +
                '<button type="button" class="mini-btn danger" data-or="delete">' + svg(I.trash) + 'Delete</button>' +
                '<button type="button" class="mini-btn or-jump" data-or="jump">' + svg(I.plus) + 'Add titles</button>' +
            '</div>' +
            (s.next ? '<div class="or-next"><span class="or-next-k">Up next</span><b>' + esc(s.next.title) + '</b><button type="button" class="mini-btn primary" data-next="' + s.next.id + '">' + svg(I.check) + 'Watched</button></div>' : '') +
            (undo ? '<div class="or-undo" role="status">' + (undo.ids ? 'Sorted by release date.' : 'Took out ' + esc(BY[undo.id].title) + '.') + ' <button type="button" class="or-link" data-or="undo">Undo</button></div>' : '') +
            '<div class="or-cols"><section class="or-mine" aria-label="Titles in this order"><h3 class="or-k">In this order</h3>' +
                (l.ids.length ? '<ol class="or-list">' + l.ids.map(function (id, i) { return itemHtml(BY[id], i, l.ids.length, false); }).join('') + '</ol>'
                    : '<p class="me-empty">No titles yet. Add them under “Add titles”: each one goes to the end, and ↑ ↓ moves it.</p>') +
            '</section>' +
            '<section class="or-addp" aria-label="Add titles"><h3 class="or-k">Add titles</h3>' +
                '<label class="search">' + svg(I.search) + '<span class="sr-only">Find a title</span><input id="or-q" type="search" placeholder="Find a title…" autocomplete="off" value="' + esc(addQ) + '"></label>' +
                '<div class="or-kinds" role="group" aria-label="Kind of title">' + KINDS.map(function (k) {
                    return '<button type="button" class="chip" data-kind="' + k.key + '" aria-pressed="' + (k.key === addKind) + '">' + esc(k.label) + '</button>';
                }).join('') + '</div>' +
                '<div class="or-addrows">' + addRows() + '</div>' +
            '</section></div>';
        root.innerHTML = html;
        if (focusSel) { var f = root.querySelector(focusSel); if (f) f.focus(); }
    }
    function open(id) { setCur(id); undo = null; gone = null; paint('.or-back'); window.scrollTo(0, 0); }
    // Said to screen readers: where a moved title went.
    var live = document.createElement('p');
    live.className = 'sr-only';
    live.setAttribute('aria-live', 'polite');
    app.appendChild(live);
    function say(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }

    /* ── Changing an order ── */
    // Moves a row up or down by title, not by number: another tab may have changed the order while
    // this page still shows it as it was.
    function nudge(li, by, focusSel) {
        var l = cur(), at = l ? l.ids.indexOf(li.dataset.id) : -1;
        if (at !== -1) move(at, at + by, focusSel);
    }
    function move(from, to, focusSel) {
        var l = cur();
        if (!l || to < 0 || to >= l.ids.length || from === to) return;
        var id = l.ids.splice(from, 1)[0];
        l.ids.splice(to, 0, id);
        save();
        paint();
        say('Moved ' + BY[id].title + ' to position ' + (to + 1) + ' of ' + l.ids.length + '.');
        var item = root.querySelector('.or-item[data-id="' + id + '"]');
        var f = item && (focusSel ? item.querySelector(focusSel) : null);
        if (f && f.disabled) f = item.querySelector('.or-mv:not([disabled])');
        if (f) f.focus();
    }
    function toggleAdd(id) {
        var l = cur();
        if (!l || !has(id)) return;
        var at = l.ids.indexOf(id);
        if (at === -1) { l.ids.push(id); save(); toast('Added ' + BY[id].title + ' as number ' + l.ids.length); }
        else {
            var was = whole(l);
            l.ids.splice(at, 1);
            save();
            toast('Took out ' + BY[id].title, { action: 'Undo', run: function () { putBack(l.id, id, at, was); } });
        }
        // The order above grows or shrinks by a row; the button just pressed stays where it was.
        var sel = '[data-add="' + id + '"]', b = root.querySelector(sel), y = b ? b.getBoundingClientRect().top : 0;
        paint();
        b = root.querySelector(sel);
        if (!b) return;
        window.scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' });
        b.focus({ preventScroll: true });
    }
    // How each order stood before titles were taken out of it (here or in another tab). Kept while
    // what is left is still in that order, so an Undo finds a title's place whatever else is gone.
    var wholes = {};
    function whole(l) {
        var w = wholes[l.id];
        if (!w || w.filter(function (x) { return l.ids.indexOf(x) !== -1; }).join() !== l.ids.join()) w = wholes[l.id] = l.ids.slice();
        return w;
    }
    // Back after the nearest title that stood before it; by number if the rest was reordered since.
    function insert(l, id, at, was) {
        var there = was.filter(function (x) { return l.ids.indexOf(x) !== -1; });
        if (there.join() === l.ids.filter(function (x) { return was.indexOf(x) !== -1; }).join()) {
            var i = was.indexOf(id) - 1;
            while (i >= 0 && l.ids.indexOf(was[i]) === -1) i--;
            at = i < 0 ? 0 : l.ids.indexOf(was[i]) + 1;
        }
        l.ids.splice(at, 0, id);
    }
    // Puts a title that was taken out back where it was.
    function putBack(listId, id, at, was) {
        var l = data.lists.filter(function (x) { return x.id === listId; })[0];
        if (!l || l.ids.indexOf(id) !== -1) return;
        insert(l, id, at, was);
        save();
        paint();
    }

    /* ── Dragging by the handle ── */
    // The row follows the finger, page scroll included. Held near the top or bottom of the
    // window, the page keeps scrolling (each frame) until the finger moves away or lets go.
    var drag = null;
    function dragAt() {
        var d = drag;
        if (!d) return;
        d.li.style.transform = 'translateY(' + (d.y - d.y0 + window.scrollY - d.s0) + 'px)';
        // Where it would land: count the other rows whose middle it has passed.
        var items = Array.prototype.slice.call(d.list.children).filter(function (x) { return x !== d.li; });
        var to = 0;
        items.forEach(function (x) { var r = x.getBoundingClientRect(); if (d.y > r.top + r.height / 2) to++; });
        d.to = to;
        items.forEach(function (x, i) { x.classList.toggle('drop-before', i === to); });
        d.list.classList.toggle('drop-end', to === items.length);
    }
    function edgeSpeed(y) {
        var top = 90, bottom = window.innerHeight - 60;
        if (y < top) return -Math.ceil(Math.min(1, (top - y) / top) * 16);
        if (y > bottom) return Math.ceil(Math.min(1, (y - bottom) / 60) * 16);
        return 0;
    }
    function autoScroll() {
        if (!drag) return;
        var v = edgeSpeed(drag.y);
        if (!v) { drag.raf = 0; return; }
        // Straight away, not smoothly, so the row and the page move together.
        window.scrollBy({ top: v, behavior: 'instant' });
        dragAt();
        drag.raf = requestAnimationFrame(autoScroll);
    }
    root.addEventListener('pointerdown', function (e) {
        var g = e.target.closest('.or-grip');
        if (!g || e.button > 0 || drag) return;
        var li = g.closest('.or-item'), list = li.parentNode;
        e.preventDefault();
        var items = Array.prototype.slice.call(list.children);
        drag = { li: li, list: list, from: items.indexOf(li), to: items.indexOf(li), y0: e.clientY, y: e.clientY, s0: window.scrollY, id: e.pointerId, raf: 0 };
        try { g.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
        li.classList.add('dragging');
        document.body.classList.add('or-dragging');
    });
    root.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        drag.y = e.clientY;
        dragAt();
        if (!drag.raf && edgeSpeed(drag.y)) drag.raf = requestAnimationFrame(autoScroll);
    });
    function endDrag(e) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        var d = drag;
        drag = null;
        if (d.raf) cancelAnimationFrame(d.raf);
        document.body.classList.remove('or-dragging');
        if (e && e.type === 'pointercancel') { paint(); runLater(); return; }
        // By title, not by number: another tab may have changed the order during the drag.
        var l = cur(), id = d.li.dataset.id;
        var next = Array.prototype.filter.call(d.list.children, function (x) { return x !== d.li; })[d.to];
        var from = l ? l.ids.indexOf(id) : -1, to = d.to;
        if (from !== -1 && d.to !== d.from) {
            var rest = l.ids.filter(function (x) { return x !== id; });
            to = next ? rest.indexOf(next.dataset.id) : rest.length;
            if (to === -1) to = Math.min(d.to, rest.length);
        }
        if (from !== -1 && d.to !== d.from && to !== from) move(from, to, '.or-grip'); else paint();
        runLater();
    }
    window.addEventListener('scroll', function () { if (drag) dragAt(); }, { passive: true });
    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);

    root.addEventListener('keydown', function (e) {
        var g = e.target.closest && e.target.closest('.or-grip');
        if (g && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
            e.preventDefault();
            nudge(g.closest('.or-item'), e.key === 'ArrowUp' ? -1 : 1, '.or-grip');
            return;
        }
        if (e.target.id === 'or-name' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
        if (e.target.id === 'or-q' && e.key === 'Escape') { e.target.value = ''; addQ = ''; paintAdd(); }
    });
    root.addEventListener('input', function (e) {
        if (e.target.id === 'or-q') { addQ = e.target.value; addMore = false; paintAdd(); }
    });
    root.addEventListener('change', function (e) {
        if (e.target.id === 'or-name') {
            var l = cur(), v = e.target.value.trim().slice(0, 60);
            if (!l) return;
            if (!v) { e.target.value = l.name; return; }
            if (v === l.name) return;
            l.name = freeName(v, l);
            e.target.value = l.name;
            save();
            toast('Renamed to “' + l.name + '”');
        }
    });
    root.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var l = cur();
        if (b.dataset.open) { open(b.dataset.open); return; }
        if (b.dataset.add) {
            // The button can be behind (typing in the search box holds redrawing back): if another tab
            // has done what it says already, only show that.
            var inIt = !!l && l.ids.indexOf(b.dataset.add) !== -1;
            if (inIt === (b.getAttribute('aria-pressed') === 'true')) toggleAdd(b.dataset.add); else paint('[data-add="' + b.dataset.add + '"]');
            return;
        }
        if (b.dataset.kind) { addKind = b.dataset.kind; addMore = false; paint('[data-kind="' + addKind + '"]'); return; }
        if (b.dataset.next) {
            var nx = b.dataset.next;
            if (setWatched(nx, true)) toast('Marked ' + BY[nx].title + ' as watched');
            paint();
            // On to the next one's button; after the last, that title's own watched mark.
            var nb = root.querySelector('[data-next]') || root.querySelector('.or-item[data-id="' + nx + '"] .or-wt');
            if (nb) nb.focus({ preventScroll: true });
            return;
        }
        if (b.dataset.path) {
            var p = PATHS.filter(function (x) { return x.key === b.dataset.path; })[0];
            var nl = addList(p.label, p.ids.slice());
            if (!nl) return;
            open(nl.id);
            toast('Started “' + nl.name + '” with ' + nl.ids.length + ' titles. Rename it and change it as you like.');
            return;
        }
        if (b.dataset.mv) {
            nudge(b.closest('.or-item'), Number(b.dataset.mv), '[data-mv="' + b.dataset.mv + '"]');
            return;
        }
        if (b.classList.contains('or-wt')) {
            var id = b.closest('.or-item').dataset.id, on = b.getAttribute('aria-pressed') !== 'true';
            setWatched(id, on);
            paint('.or-item[data-id="' + id + '"] .or-wt');
            return;
        }
        if (b.classList.contains('or-rm')) {
            var rid = b.closest('.or-item').dataset.id, at = l.ids.indexOf(rid);
            if (at === -1) { paint('.or-back'); return; }   // already taken out in another tab
            var row = b.closest('.or-item'), old = row.getBoundingClientRect().top, after = row.nextElementSibling;
            if (!after && row.previousElementSibling) old = row.previousElementSibling.getBoundingClientRect().top;
            var full = whole(l);
            l.ids.splice(at, 1);
            undo = { id: rid, at: at, was: full, list: l.id };
            save();
            paint();
            // The rows stay where they were on the screen, so several can be taken out in a row; the
            // Undo above the list may be out of sight, so the message has one too.
            var near = root.querySelector('.or-item[data-id="' + (l.ids[at] || l.ids[at - 1]) + '"]');
            if (near) {
                window.scrollBy({ top: near.getBoundingClientRect().top - old, behavior: 'instant' });
                near.querySelector('.or-rm').focus({ preventScroll: true });
            } else root.querySelector('[data-or="undo"]').focus();
            toast('Took out ' + BY[rid].title, { action: 'Undo', run: function () { putBack(l.id, rid, at, full); } });
            return;
        }
        switch (b.dataset.or) {
            case 'new':
                var made = addList('My watch order', []);
                if (!made) break;
                open(made.id);
                var nm = root.querySelector('#or-name');
                if (nm) { nm.focus(); nm.select(); }
                break;
            case 'home': setCur(null); undo = null; paint('.or-card, [data-or="new"]'); break;
            case 'more':
                addMore = true; paintAdd();
                var first = root.querySelectorAll('.or-add-btn')[40];
                if (first) first.focus({ preventScroll: true });
                break;
            case 'jump':
                var q = root.querySelector('#or-q');
                if (q) { q.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); q.focus({ preventScroll: true }); }
                break;
            case 'add-all':
                var have = {};
                l.ids.forEach(function (x) { have[x] = true; });
                var adds = addList_().filter(function (t) { return !have[t.id]; });
                adds.forEach(function (t) { l.ids.push(t.id); });
                save(); paint();
                var kb = root.querySelector('[data-kind="' + addKind + '"]');
                if (kb) kb.focus({ preventScroll: true });
                toast('Added ' + adds.length + ' title' + (adds.length === 1 ? '' : 's'));
                break;
            case 'undo':
                var back = undo && undo.id;
                if (undo && l && undo.list === l.id) {
                    // Undoing a sort keeps what was added or taken out since.
                    if (undo.ids) l.ids = undo.ids.filter(function (x) { return l.ids.indexOf(x) !== -1; }).concat(l.ids.filter(function (x) { return undo.ids.indexOf(x) === -1; }));
                    else if (l.ids.indexOf(undo.id) === -1) insert(l, undo.id, undo.at, undo.was);
                    save();
                }
                undo = null;
                // In place of "Took out …", whose own Undo has nothing left to do.
                if (back) toast('Put back ' + BY[back].title);
                paint(back ? '.or-item[data-id="' + back + '"] .or-rm' : '.or-list .or-grip');
                break;
            case 'sort':
                var before = l.ids.slice();
                l.ids.sort(function (a, c) { return sortTime(BY[a]) - sortTime(BY[c]) || (BY[a].chrono || 0) - (BY[c].chrono || 0); });
                if (before.join() === l.ids.join()) {
                    // Nothing changed, so an Undo still on the screen stays with its message.
                    var same = 'Already in release order', waits = document.querySelector('.site-toast.show .toast-act');
                    if (waits && offer) MCU_SITE.toast(same + '. ' + said, offer); else toast(same);
                    break;
                }
                undo = { ids: before, list: l.id };
                save(); paint('[data-or="undo"]');
                break;
            case 'delete':
                // No "are you sure": the order can come straight back with Undo.
                var at2 = data.lists.indexOf(l);
                data.lists.splice(at2, 1);
                setCur(null);
                undo = null;
                gone = { list: l, at: at2 };
                save();
                paint('[data-or="undo-delete"]');
                toast('Deleted “' + l.name + '”. Your marks stay as they are.', { action: 'Undo', run: function () { undoDelete(l, at2); } });
                break;
            case 'undo-delete': if (gone) undoDelete(gone.list, gone.at); break;
            case 'share':
                var link = shareLink(l);
                copy(link).then(function () { toast('Share link copied. It opens “' + l.name + '” with its ' + (l.ids.length === 1 ? 'one title' : l.ids.length + ' titles') + '.'); },
                    function () { window.prompt('Copy the share link:', link); });
                break;
            case 'keep':
                var kept = addList(shared.name, shared.ids);
                if (!kept) break;
                shared = null;
                try { window.history.replaceState(null, '', window.location.pathname); } catch (err) { /* ignore */ }
                open(kept.id);
                toast((unsaved ? 'Opened a copy, “' : 'Saved as “') + kept.name + '”');
                break;
            case 'mine':
                shared = null;
                try { window.history.replaceState(null, '', window.location.pathname); } catch (err) { /* ignore */ }
                paint('.or-card, [data-or="new"]');
                break;
        }
    });
    function undoDelete(list, at) {
        if (!data.lists.some(function (x) { return x.id === list.id; })) {
            if (data.lists.length >= MAX_LISTS) { toast('You have ' + MAX_LISTS + ' watch orders, the most this page keeps. Delete one, then press Undo again.'); return; }
            list.name = freeName(list.name);   // its name may have gone to a new order since
            data.lists.splice(Math.min(at, data.lists.length), 0, list);
        }
        save();
        shared = null;
        open(list.id);
        toast('“' + list.name + '” is back');
    }
    // A share link opened here, or Back out of one.
    window.addEventListener('hashchange', function () { if (shared || /^#order=/.test(window.location.hash)) window.location.reload(); });
    /* Changes from another tab: orders and marks show up here, but never while you are typing
       in this page or dragging a row (that would lose your text or your drag); they wait until
       you're done. Focus stays on the same control. */
    var pending = false, down = false;
    // Nor between a press and its release: redrawing then would lose the click.
    window.addEventListener('pointerdown', function () { down = true; }, true);
    ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { down = false; setTimeout(runLater, 0); }, true); });
    function busy() {
        var a = document.activeElement;
        return !!drag || down || (a && root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    }
    function focusKey(a) {
        if (!a || !root.contains(a)) return null;
        var item = a.closest('.or-item'), pre = item ? '.or-item[data-id="' + item.dataset.id + '"] ' : '';
        var attrs = ['data-open', 'data-add', 'data-or', 'data-kind', 'data-mv', 'data-path', 'data-next'];
        for (var i = 0; i < attrs.length; i++) if (a.hasAttribute(attrs[i])) return pre + '[' + attrs[i] + '="' + a.getAttribute(attrs[i]) + '"]';
        var cls = ['or-grip', 'or-wt', 'or-rm'];
        for (var j = 0; j < cls.length; j++) if (a.classList.contains(cls[j])) return pre + '.' + cls[j];
        return null;
    }
    function runLater() {
        if (!pending || busy()) return;
        pending = false;
        var y = window.scrollY, key = focusKey(document.activeElement);
        paint(key || undefined);
        window.scrollTo(0, y);
    }
    root.addEventListener('focusout', function () { setTimeout(runLater, 0); });
    function refresh() { pending = true; runLater(); }
    function reread() {
        var had = cur();
        data = load();
        if (!had || cur() || shared) return;
        // The order open here was deleted in the other tab: back to all orders.
        if (drag) { if (drag.raf) cancelAnimationFrame(drag.raf); drag = null; document.body.classList.remove('or-dragging'); }
        undo = null;
        setCur(null);
        paint('.or-card, [data-or="new"]');
        toast('“' + had.name + '” was deleted in another tab');
    }
    window.addEventListener('storage', function (e) {
        if (e.key && e.key !== KEY && e.key.indexOf(PREFIX) !== 0) return;
        if (!e.key || e.key === KEY) reread();
        refresh();
    });
    // A page left open past midnight: what came out that day can be ticked now.
    var day = today().getTime();
    function newDay() { if (today().getTime() !== day) { day = today().getTime(); refresh(); } }
    document.addEventListener('visibilitychange', newDay);
    setInterval(newDay, 60000);
    // Marks made in the site search on this page, and changes made while this page waited behind
    // the Back button.
    window.addEventListener('mcu-watched', refresh);
    window.addEventListener('pageshow', function (e) { if (e.persisted) { reread(); refresh(); } });
    paint();
})();
