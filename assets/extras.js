/*
 * MCU Watchlist Tracker — the MCU Connections page and the lane charts (X-Men timeline,
 * Spider-Man flowchart). A page declares <main id="app" data-view="links"> or
 * <main id="app" data-view="chart" data-chart="xmen|spider">.
 * Watched marks use the same localStorage keys as the trackers (`mcu-global-<id>-wt`).
 */
(function () {
    'use strict';
    var app = document.getElementById('app');
    if (!app) return;

    var MCU = window.MCU_TITLES || [];
    var EXT = window.MCU_EXTENDED || [];
    var UNIVERSES = window.MCU_UNIVERSES || {};
    var TYPES = window.MCU_TYPES || {};
    var BY_ID = {};
    MCU.forEach(function (t) { BY_ID[t.id] = t; });
    EXT.forEach(function (t) { BY_ID[t.id] = t; });

    /* ── Storage ── */
    var memory = null;
    function get(k) { if (!memory) { try { return window.localStorage.getItem(k); } catch (e) { memory = {}; } } return memory[k] || null; }
    function set(k, on) {
        if (!memory) { try { if (on) window.localStorage.setItem(k, 'true'); else window.localStorage.removeItem(k); return; } catch (e) { memory = {}; } }
        if (on) memory[k] = 'true'; else delete memory[k];
    }
    function watched(id) { return get('mcu-global-' + id + '-wt') === 'true'; }
    function setWatched(id, on) { set('mcu-global-' + id + '-wt', on); }

    /* ── Dates ── */
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function parts(t) { var p = String(t.date).split('-').map(Number); return { y: p[0], m: p[1] || null, d: p[2] || null }; }
    function released(t) {
        var p = parts(t), now = new Date(); now = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (p.d) return new Date(p.y, p.m - 1, p.d) <= now;
        return (p.m ? new Date(p.y, p.m, 0) : new Date(p.y, 11, 31)) < now;
    }
    function fmt(t) { var p = parts(t); return p.d ? MONTHS[p.m - 1] + ' ' + p.d + ', ' + p.y : p.m ? MONTHS[p.m - 1] + ' ' + p.y : String(p.y); }
    function sortTime(t) { var p = parts(t); return new Date(p.y, (p.m || 12) - 1, p.d || 28).getTime(); }

    function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
    function text(tag, cls, s) { var e = el(tag, cls); e.textContent = s; return e; }
    var EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

    // A small "watched" toggle; every toggle for the same title stays in step.
    var toggles = [];
    function watchBtn(t) {
        var b = el('button', 'watch-btn', EYE);
        b.type = 'button';
        b.dataset.id = t.id;
        if (!released(t)) { b.disabled = true; b.title = 'Not released yet'; b.setAttribute('aria-label', t.title + ': not released yet'); }
        else b.addEventListener('click', function (e) { e.stopPropagation(); setWatched(t.id, !watched(t.id)); paintToggles(); });
        toggles.push(b);
        return b;
    }
    function paintToggles() {
        toggles.forEach(function (b) {
            var t = BY_ID[b.dataset.id], on = released(t) && watched(t.id);
            b.setAttribute('aria-pressed', String(on));
            if (released(t)) {
                b.setAttribute('aria-label', (on ? 'Watched: ' : 'Mark as watched: ') + t.title);
                b.title = on ? 'Watched (click to undo)' : 'Mark as watched';
            }
            var holder = b.closest('[data-holder]');
            if (holder) holder.classList.toggle('is-watched', on);
        });
        if (onPaint) onPaint();
    }
    var onPaint = null;
    window.addEventListener('storage', function (e) { if (!e.key || e.key.indexOf('mcu-global-') === 0) paintToggles(); });

    var view = app.dataset.view;
    if (view === 'links') renderLinks();
    else if (view === 'chart') renderChart(app.dataset.chart);
    paintToggles();

    /* ── MCU Connections page ─────────────────────────────── */
    function renderLinks() {
        var filter = 'all';
        var bar = el('div', 'links-filter');
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', 'Show universe');
        var chips = [{ k: 'all', label: 'All universes' }].concat(Object.keys(UNIVERSES).filter(function (u) { return u !== 'mcu'; })
            .map(function (u) { return { k: u, label: UNIVERSES[u].label, color: UNIVERSES[u].color }; }));
        chips.forEach(function (c) {
            var b = text('button', 'chip', c.label);
            b.type = 'button';
            b.dataset.k = c.k;
            if (c.color) b.style.setProperty('--u', c.color);
            b.setAttribute('aria-pressed', String(c.k === filter));
            b.addEventListener('click', function () {
                filter = c.k;
                bar.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.k === filter)); });
                draw();
            });
            bar.appendChild(b);
        });

        var summary = el('div', 'links-summary');
        var body = el('div', 'links-body');
        [bar, summary, body].forEach(function (n) { app.appendChild(n); });

        function draw() {
            body.innerHTML = '';
            toggles = [];
            var pool = EXT.filter(function (t) { return filter === 'all' || t.universe === filter; });
            var needed = pool.filter(function (t) { return t.link === 'needed'; });
            var linked = pool.filter(function (t) { return t.link === 'linked'; });
            var skip = pool.filter(function (t) { return !t.link; });
            summary.innerHTML = '';
            [[needed.length, 'Needed for the MCU', 'key'], [linked.length, 'Linked, not needed', 'link'], [skip.length, 'Safe to skip', 'opt']].forEach(function (c) {
                var d = el('div', 'sum-card ' + c[2]);
                d.appendChild(text('strong', '', String(c[0])));
                d.appendChild(text('span', '', c[1]));
                summary.appendChild(d);
            });

            // By MCU title: everything from other universes that leads into it.
            var targets = {};
            pool.forEach(function (t) {
                (t.to || []).forEach(function (id) { (targets[id] = targets[id] || []).push(t); });
            });
            var ids = Object.keys(targets).filter(function (id) { return BY_ID[id]; })
                .sort(function (a, b) { return sortTime(BY_ID[a]) - sortTime(BY_ID[b]); });
            var sec1 = el('section', 'links-section');
            sec1.appendChild(text('h2', 'links-h', 'Watch these before…'));
            sec1.appendChild(text('p', 'links-lead', 'Each MCU title below brings back a character or story from another universe. “Needed” means you will miss who someone is without it; “Linked” is a nod or a shared setting.'));
            ids.forEach(function (id) {
                var m = BY_ID[id];
                var card = el('article', 'link-card');
                var head = el('div', 'link-head');
                head.setAttribute('data-holder', '');
                var ht = el('div', 'link-target');
                ht.appendChild(text('span', 'link-kicker', 'MCU · ' + ((TYPES[m.type] || {}).label || m.type) + ' · ' + fmt(m)));
                ht.appendChild(text('h3', '', m.title));
                head.appendChild(ht);
                head.appendChild(watchBtn(m));
                card.appendChild(head);
                var list = el('ul', 'link-list');
                targets[id].sort(function (a, b) { return (a.link === b.link ? 0 : a.link === 'needed' ? -1 : 1) || (sortTime(a) - sortTime(b)); })
                    .forEach(function (t) { list.appendChild(item(t)); });
                card.appendChild(list);
                sec1.appendChild(card);
            });
            if (!ids.length) sec1.appendChild(text('p', 'links-lead', 'Nothing from this universe leads into the MCU yet.'));
            body.appendChild(sec1);

            // Safe to skip, by universe.
            var sec2 = el('section', 'links-section');
            sec2.appendChild(text('h2', 'links-h', 'Safe to skip'));
            sec2.appendChild(text('p', 'links-lead', 'Nothing in the MCU depends on or refers to these. Watch them only if you want that universe for its own sake.'));
            Object.keys(UNIVERSES).forEach(function (u) {
                var mine = skip.filter(function (t) { return t.universe === u; }).sort(function (a, b) { return sortTime(a) - sortTime(b); });
                if (!mine.length) return;
                var card = el('article', 'link-card skip');
                card.style.setProperty('--u', UNIVERSES[u].color);
                var head = el('div', 'link-head');
                var ht = el('div', 'link-target');
                ht.appendChild(text('span', 'link-kicker', mine.length + ' title' + (mine.length === 1 ? '' : 's')));
                var h = text('h3', '', UNIVERSES[u].label);
                ht.appendChild(h);
                head.appendChild(ht);
                var a = text('a', 'link-page', 'Open tracker →');
                a.href = UNIVERSES[u].page;
                head.appendChild(a);
                card.appendChild(head);
                var list = el('ul', 'link-list');
                mine.forEach(function (t) { list.appendChild(item(t, true)); });
                card.appendChild(list);
                sec2.appendChild(card);
            });
            body.appendChild(sec2);
            paintToggles();
        }

        function item(t, plain) {
            var li = el('li', 'link-item');
            li.setAttribute('data-holder', '');
            var main = el('div', 'link-main');
            var top = el('div', 'link-top');
            if (!plain) top.appendChild(text('span', 'badge ' + (t.link === 'needed' ? 'key' : 'link'), t.link === 'needed' ? 'Needed' : 'Linked'));
            var ub = text('span', 'badge universe', UNIVERSES[t.universe].label);
            ub.style.setProperty('--u', UNIVERSES[t.universe].color);
            top.appendChild(ub);
            top.appendChild(text('span', 'link-title', t.title));
            top.appendChild(text('span', 'link-year', String(parts(t).y)));
            main.appendChild(top);
            if (t.why) main.appendChild(text('p', 'link-why', t.why));
            li.appendChild(main);
            li.appendChild(watchBtn(t));
            return li;
        }
        draw();
    }

    /* ── Lane chart (timeline / flowchart) ────────────────── */
    function renderChart(name) {
        var C = (window.MCU_CHARTS || {})[name];
        if (!C) return;
        var laneIx = {}, rowIx = {};
        C.lanes.forEach(function (l, i) { laneIx[l.key] = i; });
        C.rows.forEach(function (r, i) { rowIx[r.key] = i; });

        var legend = el('div', 'chart-legend');
        [['story', 'Same story continues'], ['cross', 'Crosses into another universe'], ['cameo', 'Cameo or nod'], ['jump', 'Time travel']].forEach(function (k) {
            if (!C.edges.some(function (e) { return e[2] === k[0]; })) return;
            var s = el('span', 'lg-item', '<svg viewBox="0 0 34 10" aria-hidden="true"><path class="edge ' + k[0] + '" d="M2 5H32"/></svg>');
            s.appendChild(document.createTextNode(k[1]));
            legend.appendChild(s);
        });
        var prog = el('div', 'chart-progress');
        app.appendChild(legend);
        app.appendChild(prog);

        var scroller = el('div', 'chart-scroll');
        var grid = el('div', 'chart-grid');
        grid.style.setProperty('--lanes', String(C.lanes.length));
        grid.style.gridTemplateRows = 'auto repeat(' + C.rows.length + ', auto)';
        scroller.appendChild(grid);
        app.appendChild(scroller);

        C.lanes.forEach(function (l, i) {
            var bg = el('div', 'lane-bg');
            bg.style.gridColumn = String(i + 2);
            bg.style.gridRow = '1 / ' + (C.rows.length + 2);
            bg.style.setProperty('--u', l.color);
            grid.appendChild(bg);
            var h = el('div', 'lane-head');
            h.style.gridColumn = String(i + 2);
            h.style.gridRow = '1';
            h.style.setProperty('--u', l.color);
            h.appendChild(text('b', '', l.label));
            if (l.sub) h.appendChild(text('small', '', l.sub));
            grid.appendChild(h);
        });
        C.rows.forEach(function (r, i) {
            var lab = text('div', 'row-label', r.label);
            lab.style.gridRow = String(i + 2);
            grid.appendChild(lab);
        });

        var cells = {};
        var nodeEl = {};
        var shown = [];
        C.nodes.forEach(function (n) {
            var t = BY_ID[n.id];
            if (!t) return;
            var ck = n.lane + '|' + n.row;
            var cell = cells[ck];
            if (!cell) {
                cell = cells[ck] = el('div', 'chart-cell');
                cell.style.gridColumn = String(laneIx[n.lane] + 2);
                cell.style.gridRow = String(rowIx[n.row] + 2);
                grid.appendChild(cell);
            }
            var lane = C.lanes[laneIx[n.lane]];
            var card = el('div', 'cnode' + (t.link === 'needed' || (t.universe === undefined && t.main) ? ' key' : '') + (released(t) ? '' : ' upcoming'));
            card.setAttribute('data-holder', '');
            card.style.setProperty('--u', lane.color);
            var tx = el('div', 'cnode-text');
            tx.appendChild(text('b', '', n.label || t.title));
            tx.appendChild(text('small', '', (TYPES[t.type] || {}).label + ' · ' + (released(t) ? String(parts(t).y) : fmt(t))));
            if (n.sub) tx.appendChild(text('span', 'cnode-sub', n.sub));
            card.appendChild(tx);
            card.appendChild(watchBtn(t));
            cell.appendChild(card);
            nodeEl[n.key || n.id] = card;
            if (shown.indexOf(t) === -1) shown.push(t);
        });

        var NS = 'http://www.w3.org/2000/svg';
        var svgEl = document.createElementNS(NS, 'svg');
        svgEl.setAttribute('class', 'chart-edges');
        svgEl.setAttribute('aria-hidden', 'true');
        var defs = document.createElementNS(NS, 'defs');
        ['story', 'cross', 'cameo', 'jump'].forEach(function (k) {
            var m = document.createElementNS(NS, 'marker');
            m.setAttribute('id', 'arrow-' + k);
            m.setAttribute('viewBox', '0 0 10 10');
            m.setAttribute('refX', '8'); m.setAttribute('refY', '5');
            m.setAttribute('markerWidth', '7'); m.setAttribute('markerHeight', '7');
            m.setAttribute('orient', 'auto-start-reverse');
            var p = document.createElementNS(NS, 'path');
            p.setAttribute('d', 'M0 0L10 5L0 10z');
            p.setAttribute('class', 'arrow ' + k);
            m.appendChild(p);
            defs.appendChild(m);
        });
        svgEl.appendChild(defs);
        var edgeLayer = document.createElementNS(NS, 'g');
        svgEl.appendChild(edgeLayer);
        grid.appendChild(svgEl);

        function draw() {
            var g = grid.getBoundingClientRect();
            svgEl.setAttribute('width', String(grid.scrollWidth));
            svgEl.setAttribute('height', String(grid.scrollHeight));
            edgeLayer.innerHTML = '';
            C.edges.forEach(function (e) {
                var a = nodeEl[e[0]], b = nodeEl[e[1]];
                if (!a || !b) return;
                var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
                var ax = ra.left - g.left, ay = ra.top - g.top, bx = rb.left - g.left, by = rb.top - g.top;
                var d, acx = ax + ra.width / 2, bcx = bx + rb.width / 2;
                if (Math.abs(acx - bcx) < 12 && by > ay) {
                    // Same lane, later row: straight down.
                    var y1 = ay + ra.height, y2 = by - 3;
                    d = 'M' + acx + ' ' + y1 + ' L' + bcx + ' ' + y2;
                } else {
                    // Another lane: leave from the side facing the target and come in from its side.
                    var right = bcx > acx;
                    var sx = right ? ax + ra.width : ax, sy = ay + ra.height / 2;
                    var ex = right ? bx - 3 : bx + rb.width + 3, ey = by + rb.height / 2;
                    var k = Math.max(34, Math.abs(ex - sx) / 2) * (right ? 1 : -1);
                    d = 'M' + sx + ' ' + sy + ' C' + (sx + k) + ' ' + sy + ' ' + (ex - k) + ' ' + ey + ' ' + ex + ' ' + ey;
                }
                var p = document.createElementNS(NS, 'path');
                p.setAttribute('d', d);
                p.setAttribute('class', 'edge ' + e[2]);
                p.setAttribute('marker-end', 'url(#arrow-' + e[2] + ')');
                if (e[2] === 'story') p.style.setProperty('--u', a.style.getPropertyValue('--u'));
                edgeLayer.appendChild(p);
            });
        }
        var raf;
        function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
        window.addEventListener('resize', schedule);
        window.addEventListener('load', schedule);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        if (window.ResizeObserver) new ResizeObserver(schedule).observe(grid);
        schedule();

        onPaint = function () {
            var rel = shown.filter(released), w = rel.filter(function (t) { return watched(t.id); }).length;
            prog.innerHTML = '';
            prog.appendChild(el('span', 'cp-bar', '<i style="width:' + (rel.length ? Math.round(w / rel.length * 100) : 0) + '%"></i>'));
            prog.appendChild(text('span', 'cp-text', w + ' of ' + rel.length + ' released titles on this chart watched · click the eye on a card to mark it'));
        };

        if (C.notes && C.notes.length) {
            var notes = el('div', 'chart-notes');
            C.notes.forEach(function (n) { notes.appendChild(text('p', '', n)); });
            app.appendChild(notes);
        }
    }
})();
