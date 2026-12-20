/* My Orders (my-orders.html): watch orders of your own. Each one is a name and a list of titles
 * in the order you want them. Drag a title by its handle (or focus the handle and use the arrow
 * keys) to move it; ticks are the same watched marks every page uses.
 * Saved as `mcu-orders` = { v: 1, cur: <id>, lists: [{ id, name, ids: [...] }] }, so backups
 * carry them. A share link ends in #order=<name>.<id~id~...>: it shows that order read-only,
 * with "Save a copy" to keep it. */
(function () {
    'use strict';
    var app = document.getElementById('app');
    if (!app) return;
    var KEY = 'mcu-orders', PREFIX = 'mcu-global-';
    var TITLES = (window.MCU_TITLES || []).concat(window.MCU_EXTENDED || []);
    var U = window.MCU_UNIVERSES || {}, TYPES = window.MCU_TYPES || {}, PATHS = window.MCU_PATHS || [];
    var BY = {};
    TITLES.forEach(function (t) { BY[t.id] = t; });
    function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function toast(m) { if (window.MCU_SITE) MCU_SITE.toast(m); }
    function watched(id) { return get(PREFIX + id + '-wt') === 'true'; }
    function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function released(t) {
        if (t.released === true) return true;
        var p = String(t.date).split('-').map(Number);
        if (p[2]) return new Date(p[0], p[1] - 1, p[2]) <= today();
        return (p[1] ? new Date(p[0], p[1], 0) : new Date(p[0], 11, 31)) < today();
    }
    function setWatched(id, on) {
        put(PREFIX + id + '-wt', on ? 'true' : null);
        put(PREFIX + id + '-ep', null);
        if (on) put(PREFIX + id + '-sk', null);
        if (window.MCU_SITE && MCU_SITE.journal) MCU_SITE.journal.onWatch(id, on);
    }
    function minutes(t) { var v = (window.MCU_RUNTIME || {})[t.id]; return v == null ? 0 : parseInt(String(v).replace('~', ''), 10) || 0; }
    function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
    var I = {
        grip: '<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>'
    };
    function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }

    /* ── Saved orders ── */
    function load() {
        var d = null;
        try { d = JSON.parse(get(KEY) || 'null'); } catch (e) { d = null; }
        if (!d || !Array.isArray(d.lists)) d = { v: 1, lists: [] };
        d.lists = d.lists.filter(function (l) { return l && typeof l.name === 'string' && Array.isArray(l.ids); }).map(function (l) {
            return { id: String(l.id || ('o' + Math.random().toString(36).slice(2, 8))), name: l.name.slice(0, 60), ids: l.ids.filter(function (id) { return BY[id]; }) };
        });
        if (!d.lists.some(function (l) { return l.id === d.cur; })) d.cur = d.lists.length ? d.lists[0].id : null;
        return d;
    }
    var data = load();
    function save() { if (!put(KEY, JSON.stringify(data))) toast('This browser is not saving your orders.'); }
    function cur() { return data.lists.filter(function (l) { return l.id === data.cur; })[0] || null; }
    function newId() { return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
    function freeName(name) {
        var base = name.trim() || 'My order', n = base, i = 2;
        var names = data.lists.map(function (l) { return l.name.toLowerCase(); });
        while (names.indexOf(n.toLowerCase()) !== -1) n = base + ' ' + (i++);
        return n;
    }
    function addList(name, ids) {
        var l = { id: newId(), name: freeName(name), ids: (ids || []).filter(function (id) { return BY[id]; }) };
        data.lists.push(l);
        data.cur = l.id;
        save();
        return l;
    }

    /* ── A shared order in the link ── */
    var shared = null;
    (function () {
        var m = /^#order=([^.]*)\.([a-z0-9_~]*)$/.exec(window.location.hash);
        if (!m) return;
        var name = '';
        try { name = decodeURIComponent(m[1]).slice(0, 60); } catch (e) { name = ''; }
        var ids = m[2].split('~').filter(function (id) { return BY[id]; });
        if (ids.length) shared = { name: name || 'Shared order', ids: ids };
    })();
    function shareLink(l) {
        var u = new URL('my-orders.html', window.location.href);
        u.search = '';
        u.hash = 'order=' + encodeURIComponent(l.name) + '.' + l.ids.join('~');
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

    /* ── Drawing ── */
    function metaOf(t) {
        var bits = [String(t.date).slice(0, 4), (TYPES[t.type] || {}).label || t.type];
        if ((t.universe || 'mcu') !== 'mcu') bits.push((U[t.universe] || {}).label || t.universe);
        return bits.join(' · ');
    }
    function itemHtml(t, i, readOnly) {
        var w = released(t) && watched(t.id);
        return '<li class="or-item' + (w ? ' done' : '') + '" data-id="' + t.id + '">' +
            (readOnly ? '' : '<button type="button" class="or-grip" aria-label="Move ' + esc(t.title) + ': drag, or press the up and down arrow keys">' + svg(I.grip) + '</button>') +
            '<span class="or-n">' + (i + 1) + '</span>' +
            '<span class="or-tt"><b>' + esc(t.title) + '</b><small>' + esc(metaOf(t)) + '</small></span>' +
            (released(t) ? '<button type="button" class="or-wt" aria-pressed="' + w + '" aria-label="Watched: ' + esc(t.title) + '">' + svg(I.check) + '</button>'
                : '<span class="or-soon">Not out yet</span>') +
            (readOnly ? '' : '<button type="button" class="or-rm" aria-label="Take ' + esc(t.title) + ' out of this order">' + svg(I.x) + '</button>') +
            '</li>';
    }
    function sumHtml(ids) {
        var ts = ids.map(function (id) { return BY[id]; }), out = ts.filter(released);
        var w = out.filter(function (t) { return watched(t.id); });
        var left = out.filter(function (t) { return !watched(t.id); }).reduce(function (n, t) { return n + minutes(t); }, 0);
        return ts.length + ' title' + (ts.length === 1 ? '' : 's') + ' · ' + w.length + ' of ' + out.length + ' watched' + (left ? ' · about ' + Math.round(left / 60) + 'h left' : '');
    }
    function startHtml(first) {
        return '<section class="or-start">' +
            '<h2>' + (first ? 'Make your first watch order' : 'New watch order') + '</h2>' +
            '<form class="or-new"><label class="sr-only" for="or-name">Name</label>' +
            '<input id="or-name" type="text" maxlength="60" placeholder="Name it, for example: Spider-Man arc" autocomplete="off">' +
            '<button type="submit" class="mini-btn primary">Start empty</button>' +
            (first ? '' : '<button type="button" class="mini-btn" data-or="cancel">Cancel</button>') + '</form>' +
            (PATHS.length ? '<p class="or-k">Or start from a ready-made path, then change it as you like:</p><div class="or-paths">' +
                PATHS.map(function (p) { return '<button type="button" class="chip" data-path="' + p.key + '" title="' + esc(p.tip) + '">' + esc(p.label) + '</button>'; }).join('') + '</div>' : '') +
        '</section>';
    }
    var making = false;
    function paint() {
        var html = '';
        if (shared) {
            html += '<section class="share-bar or-shared"><div class="sb-txt"><b>' + esc(shared.name) + '</b><span>A watch order someone shared with you. ' + esc(sumHtml(shared.ids)) + '.</span></div>' +
                '<div class="sb-acts"><button class="mini-btn primary" type="button" data-or="keep">Save a copy</button><button class="mini-btn" type="button" data-or="mine">Back to mine</button></div></section>' +
                '<ol class="or-list ro">' + shared.ids.map(function (id, i) { return itemHtml(BY[id], i, true); }).join('') + '</ol>';
            root.innerHTML = html;
            return;
        }
        var l = cur();
        if (!l || making) { root.innerHTML = startHtml(!l); var nm = root.querySelector('#or-name'); if (making) nm.focus(); return; }
        html += '<div class="or-bar">' +
            '<label class="or-pick"><span class="sr-only">Your orders</span><select id="or-sel">' +
                data.lists.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === l.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') +
            '</select></label>' +
            '<button type="button" class="mini-btn" data-or="new">' + svg(I.plus) + 'New</button>' +
            '<button type="button" class="mini-btn" data-or="rename">Rename</button>' +
            '<button type="button" class="mini-btn" data-or="share" ' + (l.ids.length ? '' : 'disabled') + '>' + svg(I.link) + 'Copy share link</button>' +
            '<button type="button" class="mini-btn danger" data-or="delete">Delete</button>' +
        '</div>' +
        '<p class="or-sum" aria-live="polite">' + esc(sumHtml(l.ids)) + '</p>' +
        (l.ids.length ? '<ol class="or-list">' + l.ids.map(function (id, i) { return itemHtml(BY[id], i, false); }).join('') + '</ol>'
            : '<p class="me-empty">This order is empty. Add titles below; they go to the end, and you can drag them into place.</p>') +
        '<div class="or-add"><label class="search">' + svg(I.search) + '<span class="sr-only">Add a title</span>' +
            '<input id="or-q" type="search" placeholder="Add a title…" autocomplete="off" aria-controls="or-res" aria-expanded="false"></label>' +
            '<ul class="or-res" id="or-res" role="listbox" aria-label="Titles to add" hidden></ul></div>';
        root.innerHTML = html;
    }

    /* ── Adding titles ── */
    function results(q) {
        var n = norm(q), l = cur();
        if (!n || !l) return [];
        return TITLES.filter(function (t) { return l.ids.indexOf(t.id) === -1 && norm(t.title).indexOf(n) !== -1; })
            .sort(function (a, b) { return (norm(a.title).indexOf(n) - norm(b.title).indexOf(n)) || String(a.date).localeCompare(String(b.date)); })
            .slice(0, 8);
    }
    function paintResults() {
        var q = root.querySelector('#or-q'), box = root.querySelector('#or-res');
        if (!q || !box) return;
        var rs = results(q.value);
        box.innerHTML = rs.map(function (t, i) {
            return '<li role="option" id="or-r' + i + '" aria-selected="' + (i === 0) + '"><button type="button" data-add="' + t.id + '" tabindex="-1"><b>' + esc(t.title) + '</b><small>' + esc(metaOf(t)) + '</small></button></li>';
        }).join('') || (q.value.trim() ? '<li class="or-none">No title matches</li>' : '');
        box.hidden = !q.value.trim();
        q.setAttribute('aria-expanded', String(!box.hidden));
    }
    function add(id) {
        var l = cur();
        if (!l || !BY[id] || l.ids.indexOf(id) !== -1) return;
        l.ids.push(id);
        save();
        paint();
        var q = root.querySelector('#or-q');
        if (q) q.focus();
        toast('Added ' + BY[id].title);
    }

    /* ── Moving titles: drag by the handle, or arrow keys on it ── */
    function move(from, to, focus) {
        var l = cur();
        if (!l || to < 0 || to >= l.ids.length || from === to) return;
        var id = l.ids.splice(from, 1)[0];
        l.ids.splice(to, 0, id);
        save();
        paint();
        if (focus) { var g = root.querySelector('.or-item[data-id="' + id + '"] .or-grip'); if (g) g.focus(); }
    }
    var drag = null;
    root.addEventListener('pointerdown', function (e) {
        var g = e.target.closest('.or-grip');
        if (!g || e.button > 0) return;
        var li = g.closest('.or-item'), list = li.parentNode;
        e.preventDefault();
        var items = Array.prototype.slice.call(list.children);
        drag = { li: li, list: list, from: items.indexOf(li), to: items.indexOf(li), y0: e.clientY, id: e.pointerId };
        try { g.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
        li.classList.add('dragging');
        document.body.classList.add('or-dragging');
    });
    root.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dy = e.clientY - drag.y0;
        drag.li.style.transform = 'translateY(' + dy + 'px)';
        // Where it would land: count the other rows whose middle it has passed.
        var items = Array.prototype.slice.call(drag.list.children).filter(function (x) { return x !== drag.li; });
        var y = e.clientY, to = 0;
        items.forEach(function (x) { var r = x.getBoundingClientRect(); if (y > r.top + r.height / 2) to++; });
        drag.to = to;
        items.forEach(function (x, i) { x.classList.toggle('drop-before', i === to); });
        drag.list.classList.toggle('drop-end', to === items.length);
        // Near the window's edge, the page scrolls along.
        if (e.clientY < 90) window.scrollBy(0, -12); else if (e.clientY > window.innerHeight - 50) window.scrollBy(0, 12);
    });
    function endDrag(e) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        var d = drag;
        drag = null;
        document.body.classList.remove('or-dragging');
        if (e && e.type === 'pointercancel') { paint(); return; }
        if (d.to !== d.from) move(d.from, d.to, true); else paint();
    }
    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);
    root.addEventListener('keydown', function (e) {
        var g = e.target.closest && e.target.closest('.or-grip');
        if (g && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
            e.preventDefault();
            var li = g.closest('.or-item'), i = Array.prototype.indexOf.call(li.parentNode.children, li);
            move(i, i + (e.key === 'ArrowUp' ? -1 : 1), true);
            return;
        }
        if (e.target.id === 'or-q') {
            var box = root.querySelector('#or-res'), opts = box ? Array.prototype.slice.call(box.querySelectorAll('[role="option"]')) : [];
            var at = opts.findIndex(function (o) { return o.getAttribute('aria-selected') === 'true'; });
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                if (!opts.length) return;
                e.preventDefault();
                at = Math.max(0, Math.min(opts.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)));
                opts.forEach(function (o, i) { o.setAttribute('aria-selected', String(i === at)); });
                e.target.setAttribute('aria-activedescendant', opts[at].id);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (opts[at]) add(opts[at].querySelector('[data-add]').dataset.add);
            } else if (e.key === 'Escape') { e.target.value = ''; paintResults(); }
        }
    });
    root.addEventListener('input', function (e) { if (e.target.id === 'or-q') paintResults(); });
    root.addEventListener('change', function (e) {
        if (e.target.id === 'or-sel') { data.cur = e.target.value; save(); paint(); }
    });
    root.addEventListener('submit', function (e) {
        if (!e.target.classList.contains('or-new')) return;
        e.preventDefault();
        var name = root.querySelector('#or-name').value;
        making = false;
        var l = addList(name || 'My order', []);
        paint();
        toast('Started “' + l.name + '”. Add titles below.');
        var q = root.querySelector('#or-q');
        if (q) q.focus();
    });
    root.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var l = cur();
        if (b.dataset.add) { add(b.dataset.add); return; }
        if (b.dataset.path) {
            var p = PATHS.filter(function (x) { return x.key === b.dataset.path; })[0];
            var typed = (root.querySelector('#or-name') || {}).value;
            making = false;
            var nl = addList(typed && typed.trim() ? typed : p.label, p.ids.slice());
            paint();
            toast('Started “' + nl.name + '” with ' + nl.ids.length + ' titles. Drag them into any order.');
            return;
        }
        if (b.classList.contains('or-wt')) {
            var id = b.closest('.or-item').dataset.id, on = b.getAttribute('aria-pressed') !== 'true';
            setWatched(id, on);
            paint();
            var again = root.querySelector('.or-item[data-id="' + id + '"] .or-wt');
            if (again) again.focus();
            return;
        }
        if (b.classList.contains('or-rm')) {
            var rid = b.closest('.or-item').dataset.id, at = l.ids.indexOf(rid);
            l.ids.splice(at, 1);
            save();
            paint();
            toast('Took out ' + BY[rid].title);
            return;
        }
        switch (b.dataset.or) {
            case 'new': making = true; paint(); break;
            case 'cancel': making = false; paint(); break;
            case 'rename':
                var nm = window.prompt('A new name for this order:', l.name);
                if (nm == null || !nm.trim() || nm.trim() === l.name) return;
                l.name = '';
                l.name = freeName(nm.trim().slice(0, 60));
                save(); paint();
                break;
            case 'delete':
                if (!window.confirm('Delete “' + l.name + '”? Your watched marks stay as they are.')) return;
                data.lists = data.lists.filter(function (x) { return x !== l; });
                data.cur = data.lists.length ? data.lists[0].id : null;
                save(); paint();
                toast('Deleted “' + l.name + '”');
                break;
            case 'share':
                var s = shareLink(l);
                copy(s).then(function () { toast('Share link copied. It opens “' + l.name + '” with its ' + l.ids.length + ' titles.'); },
                    function () { window.prompt('Copy the share link:', s); });
                break;
            case 'keep':
                var kept = addList(shared.name, shared.ids);
                shared = null;
                try { window.history.replaceState(null, '', window.location.pathname); } catch (err) { /* ignore */ }
                paint();
                toast('Saved as “' + kept.name + '”');
                break;
            case 'mine':
                shared = null;
                try { window.history.replaceState(null, '', window.location.pathname); } catch (err) { /* ignore */ }
                paint();
                break;
        }
    });
    document.addEventListener('click', function (e) {
        var box = root.querySelector('#or-res');
        if (box && !box.hidden && !e.target.closest('.or-add')) box.hidden = true;
    });
    window.addEventListener('hashchange', function () { if (/^#order=/.test(window.location.hash)) window.location.reload(); });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { data = load(); paint(); } else if (!e.key || e.key.indexOf(PREFIX) === 0) paint(); });
    paint();
})();
