/*
 * MCU Watchlist Tracker — the MCU Connections page and the lane charts (MCU flowchart,
 * X-Men timeline, Spider-Man flowchart). A page declares <main id="app" data-view="links"> or
 * <main id="app" data-view="chart" data-chart="mcu|xmen|spider">, or the multiverse map with
 * <main id="app" data-view="multiverse"> (data in MCU_MULTIVERSE, data-charts.js).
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
    else if (view === 'multiverse') renderMultiverse();
    paintToggles();

    /* ── Multiverse map ─────────────────────────────────────── */
    function renderMultiverse() {
        var M = window.MCU_MULTIVERSE;
        if (!M) return;
        var RT = window.MCU_RUNTIME || {};
        var SVGNS = 'http://www.w3.org/2000/svg';
        function inSrc(t, src) {
            return src.some(function (k) {
                if (k === 'mcu:alt') return !t.universe && t.era === 'alt';
                var p = k.split(':');
                return t.universe === p[0] && t.group === p[1];
            });
        }
        var centerPool = MCU.filter(function (t) { return t.era !== 'alt'; });
        var worlds = M.worlds.map(function (w) {
            return { w: w, pool: MCU.concat(EXT).filter(function (t) { return inSrc(t, w.src); }) };
        });
        function stats(pool) {
            var r = { total: 0, done: 0, left: 0, approx: false, coming: 0 };
            pool.forEach(function (t) {
                if (!released(t)) { r.coming++; return; }
                r.total++;
                var v = RT[t.id], min = v == null ? 0 : Number(String(v).replace('~', '')) || 0;
                if (v != null && String(v).charAt(0) === '~') r.approx = true;
                if (watched(t.id)) r.done++; else r.left += min;
            });
            return r;
        }
        function hours(min, approx) {
            if (!min) return '';
            var h = Math.round(min / 60);
            return (approx ? '~' : '') + (min < 60 ? Math.round(min) + 'm' : h + 'h');
        }
        var KIND = { crossover: 'Characters cross over', nod: 'Cameos and nods', branch: 'A branch of the MCU’s own multiverse', apart: 'No link to the MCU' };

        /* The map */
        var mapWrap = el('div', 'mv-map');
        var S = 470, C = S / 2, R = 176, NR = 40, CR = 60;
        var svg = document.createElementNS(SVGNS, 'svg');
        svg.setAttribute('viewBox', '0 0 ' + S + ' ' + S);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Map of the Marvel multiverse: the MCU in the middle and ' + worlds.length + ' other worlds around it');
        function node(tag, attrs, parent) {
            var n = document.createElementNS(SVGNS, tag);
            Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
            (parent || svg).appendChild(n);
            return n;
        }
        node('circle', { cx: C, cy: C, r: R, class: 'mv-orbit' });
        var rings = [];
        function ring(g, x, y, r, color) {
            node('circle', { cx: x, cy: y, r: r + 5, class: 'mv-track' }, g);
            var arc = node('circle', { cx: x, cy: y, r: r + 5, class: 'mv-arc', transform: 'rotate(-90 ' + x + ' ' + y + ')' }, g);
            arc.style.stroke = color;
            var len = 2 * Math.PI * (r + 5);
            arc.style.strokeDasharray = '0 ' + len;
            return { arc: arc, len: len };
        }
        worlds.forEach(function (o, i) {
            var a = (-90 + i * 360 / worlds.length) * Math.PI / 180;
            o.x = C + R * Math.cos(a); o.y = C + R * Math.sin(a);
            if (o.w.kind !== 'apart') {
                var ln = node('line', { x1: C, y1: C, x2: o.x, y2: o.y, class: 'mv-line ' + o.w.kind });
                ln.style.stroke = o.w.color;
            }
        });
        var cg = node('a', { href: '#w-mcu', class: 'mv-node center' });
        node('circle', { cx: C, cy: C, r: CR, class: 'mv-disc' }, cg).style.stroke = 'var(--u-mcu)';
        rings.push({ r: ring(cg, C, C, CR, 'var(--u-mcu)'), pool: centerPool });
        node('text', { x: C, y: C - 2, class: 'mv-name big' }, cg).textContent = 'MCU';
        node('text', { x: C, y: C + 17, class: 'mv-earth' }, cg).textContent = M.center.earth;
        worlds.forEach(function (o) {
            var g = node('a', { href: '#w-' + o.w.key, class: 'mv-node ' + o.w.kind });
            var title = node('title', {}, g); title.textContent = o.w.name + ' · ' + KIND[o.w.kind];
            node('circle', { cx: o.x, cy: o.y, r: NR, class: 'mv-disc' }, g).style.stroke = o.w.color;
            rings.push({ r: ring(g, o.x, o.y, NR, o.w.color), pool: o.pool });
            node('text', { x: o.x, y: o.y - 1, class: 'mv-name' }, g).textContent = o.w.short;
            node('text', { x: o.x, y: o.y + 13, class: 'mv-earth' }, g).textContent = o.w.mini || o.w.earth.replace(/^Earth-/, '');
        });
        mapWrap.appendChild(svg);

        var legend = el('div', 'mv-legend');
        [['crossover', 'Characters cross over'], ['nod', 'Cameos and nods'], ['branch', 'Branch of the MCU']].forEach(function (k) {
            legend.appendChild(el('span', 'k ' + k[0], '<i></i>' + k[1]));
        });
        legend.appendChild(el('span', 'k ring', '<i></i>Ring: how much you’ve watched'));
        mapWrap.appendChild(legend);
        app.appendChild(mapWrap);

        /* The worlds, one card each */
        var grid = el('div', 'mv-grid');
        var cards = [];
        function card(id, name, earth, color, page, about, pool, kind) {
            var c = el('section', 'mv-card' + (kind ? ' ' + kind : ' center'));
            c.id = id;
            c.style.setProperty('--u', color);
            var head = el('header', 'mv-head');
            head.appendChild(el('i', 'dot'));
            head.appendChild(text('h2', '', name));
            head.appendChild(text('span', 'mv-tag', earth));
            c.appendChild(head);
            var st = el('div', 'mv-stats');
            c.appendChild(st);
            cards.push({ el: st, pool: pool });
            c.appendChild(text('p', 'mv-about', about));
            if (kind) c.appendChild(text('div', 'mv-kind', KIND[kind]));
            grid.appendChild(c);
            return c;
        }
        function meetList(c, label, list) {
            if (!list.length) return;
            c.appendChild(text('h3', 'mv-sub', label));
            var ol = el('ol', 'mv-meets');
            list.forEach(function (m) {
                var t = BY_ID[m[0]];
                if (!t) return;
                var li = el('li', 'mv-meet' + (released(t) ? '' : ' upcoming'));
                li.dataset.holder = '';
                var tx = el('div', 'mv-meet-text');
                var b = text('b', '', t.title);
                tx.appendChild(b);
                tx.appendChild(text('small', '', fmt(t)));
                tx.appendChild(text('p', '', m[1]));
                li.appendChild(tx);
                li.appendChild(watchBtn(t));
                ol.appendChild(li);
            });
            c.appendChild(ol);
        }
        function openLink(c, href, label) {
            var a = text('a', 'mv-open', label + ' →');
            a.href = href;
            c.appendChild(a);
        }
        var cc = card('w-mcu', M.center.name, M.center.earth, 'var(--u-mcu)', M.center.page, M.center.about, centerPool, null);
        meetList(cc, 'Other worlds the MCU visits', M.center.visits);
        openLink(cc, M.center.page, 'Open the Watchlist');
        worlds.forEach(function (o) {
            var c = card('w-' + o.w.key, o.w.name, o.w.earth, o.w.color, o.w.page, o.w.about, o.pool, o.w.kind);
            meetList(c, 'Where it meets the MCU', o.w.meets);
            openLink(c, o.w.page, 'Open the list');
        });
        app.appendChild(grid);

        onPaint = function () {
            rings.forEach(function (x) {
                var s = stats(x.pool), f = s.total ? s.done / s.total : 0;
                x.r.arc.style.strokeDasharray = (f * x.r.len) + ' ' + x.r.len;
                x.r.arc.style.opacity = f ? 1 : 0;
            });
            cards.forEach(function (x) {
                var s = stats(x.pool);
                var left = hours(s.left, s.approx);
                x.el.innerHTML = '<b>' + s.done + '</b> of ' + s.total + ' watched' +
                    (left ? '<span>' + (s.done === s.total ? 'All done' : left + ' left') + '</span>' : s.total && s.done === s.total ? '<span>All done</span>' : '') +
                    (s.coming ? '<span>' + s.coming + ' coming</span>' : '');
            });
        };
    }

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
        var names = C.legend || {};
        [['story', 'Same story continues'], ['cross', 'Crosses into another universe'], ['cameo', 'Cameo or nod'], ['jump', 'Time travel']].forEach(function (k) {
            if (!C.edges.some(function (e) { return e[2] === k[0]; })) return;
            var s = el('span', 'lg-item', '<svg viewBox="0 0 34 10" aria-hidden="true"><path class="edge ' + k[0] + '" d="M2 5H32"/></svg>');
            s.appendChild(document.createTextNode(names[k[0]] || k[1]));
            legend.appendChild(s);
        });
        var prog = el('div', 'chart-progress');
        // A chart with a simple version gets a switch between the two. The choice is kept;
        // before anyone picks, phones start on the simple one.
        var simple = C.simple ? buildSimple(C.simple) : null;
        var full = el('div', 'chart-full');
        var modeKey = 'mcu-ui-chart-' + name + '-mode';
        var mode = 'full';
        if (simple) {
            mode = get(modeKey);
            if (mode !== 'simple' && mode !== 'full') mode = (window.matchMedia && window.matchMedia('(max-width: 760px)').matches ? 'simple' : 'full');
            var seg = el('div', 'seg');
            seg.setAttribute('role', 'group');
            seg.setAttribute('aria-label', 'Chart style');
            [['simple', 'Simple'], ['full', 'Full chart']].forEach(function (m) {
                var b = text('button', '', m[1]);
                b.type = 'button';
                b.dataset.mode = m[0];
                b.addEventListener('click', function () { setMode(m[0], true); });
                seg.appendChild(b);
            });
            var top = el('div', 'chart-top');
            top.appendChild(seg);
            top.appendChild(prog);
            app.appendChild(top);
            app.appendChild(simple.el);
        } else {
            app.appendChild(prog);
        }
        app.appendChild(full);
        full.appendChild(legend);
        full.appendChild(text('p', 'chart-hint', 'Swipe sideways to see all ' + C.lanes.length + ' columns.'));

        var scroller = el('div', 'chart-scroll');
        var grid = el('div', 'chart-grid' + (C.dense ? ' dense' : ''));
        grid.style.setProperty('--lanes', String(C.lanes.length));
        grid.style.gridTemplateRows = 'auto repeat(' + C.rows.length + ', auto)';
        scroller.appendChild(grid);
        full.appendChild(scroller);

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
        // Rows of a chart by phase take that phase's colour until the next phase starts.
        var rowPhase = null;
        C.rows.forEach(function (r, i) {
            var lab = text('div', 'row-label', r.label);
            if (r.sub) lab.appendChild(text('small', '', r.sub));
            var ph = /Phase (\d)/.exec(r.sub || '');
            if (ph) rowPhase = ph[1];
            else if (r.phase) rowPhase = String(r.phase);
            if (rowPhase) { lab.classList.add('ph'); lab.style.setProperty('--pc', 'var(--ph-' + rowPhase + ')'); }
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
            var kind = (TYPES[t.type] || {}).label;
            tx.appendChild(text('small', '', C.dense ? (released(t) ? kind : kind + ' · ' + fmt(t)) : kind + ' · ' + (released(t) ? String(parts(t).y) : fmt(t))));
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

        // A same-column edge that would run through another card goes round it instead, along
        // the column's left or right edge. Each side of a column keeps track of the stretches
        // already used, so routes that overlap sit side by side.
        function draw() {
            var g = grid.getBoundingClientRect();
            svgEl.setAttribute('width', String(grid.scrollWidth));
            svgEl.setAttribute('height', String(grid.scrollHeight));
            edgeLayer.innerHTML = '';
            var boxes = {};
            Object.keys(nodeEl).forEach(function (k) {
                var r = nodeEl[k].getBoundingClientRect();
                boxes[k] = { x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height };
            });
            var lanesUsed = {};
            function slot(key, y1, y2) {
                var used = lanesUsed[key] || (lanesUsed[key] = []);
                for (var k = 0; ; k++) {
                    var clash = used.some(function (u) { return u.k === k && u.y1 < y2 + 6 && y1 < u.y2 + 6; });
                    if (!clash) return k;
                }
            }
            function blocked(ka, kb, a, b) {
                var x = a.x + a.w / 2, top = a.y + a.h, bottom = b.y;
                return Object.keys(boxes).some(function (k) {
                    if (k === ka || k === kb) return false;
                    var c = boxes[k];
                    return c.x < x && x < c.x + c.w && c.y < bottom && top < c.y + c.h;
                });
            }
            var sideRoutes = [];
            C.edges.forEach(function (e) {
                var a = boxes[e[0]], b = boxes[e[1]];
                if (!a || !b) return;
                var d, acx = a.x + a.w / 2, bcx = b.x + b.w / 2;
                if (Math.abs(acx - bcx) < 12 && b.y > a.y) {
                    if (!blocked(e[0], e[1], a, b)) {
                        // Same column, nothing in the way: straight down.
                        d = 'M' + acx + ' ' + (a.y + a.h) + ' L' + bcx + ' ' + (b.y - 3);
                    } else {
                        sideRoutes.push(e);
                        return;
                    }
                } else if (e[3] === 'v' || e[3] === 'h') {
                    // Another column, drawn with right angles so it stays clear of other cards.
                    var toRight = bcx > acx, r = 6, dx = toRight ? 1 : -1;
                    var tx = toRight ? b.x - 3 : b.x + b.w + 3, ty = b.y + b.h / 2;
                    if (e[3] === 'v') {
                        // Down from the card, then sideways into the target.
                        var vy = a.y + a.h;
                        d = 'M' + acx + ' ' + vy + ' L' + acx + ' ' + (ty - r) + ' Q' + acx + ' ' + ty + ' ' + (acx + dx * r) + ' ' + ty + ' L' + tx + ' ' + ty;
                    } else {
                        // Sideways from the card, then down beside the target.
                        var hx = toRight ? a.x + a.w : a.x, hy = a.y + a.h / 2;
                        var gx = toRight ? b.x - 10 : b.x + b.w + 10;
                        d = 'M' + hx + ' ' + hy + ' L' + (gx - dx * r) + ' ' + hy + ' Q' + gx + ' ' + hy + ' ' + gx + ' ' + (hy + r) +
                            ' L' + gx + ' ' + (ty - r) + ' Q' + gx + ' ' + ty + ' ' + (gx + dx * r) + ' ' + ty + ' L' + tx + ' ' + ty;
                    }
                } else {
                    // Another column: leave from the side facing the target and come in from its side.
                    var right = bcx > acx;
                    var sx = right ? a.x + a.w : a.x, sy = a.y + a.h / 2;
                    var ex = right ? b.x - 3 : b.x + b.w + 3, ey = b.y + b.h / 2;
                    var k = Math.max(34, Math.abs(ex - sx) / 2) * (right ? 1 : -1);
                    d = 'M' + sx + ' ' + sy + ' C' + (sx + k) + ' ' + sy + ' ' + (ex - k) + ' ' + ey + ' ' + ex + ' ' + ey;
                }
                addPath(d, e, nodeEl[e[0]]);
            });
            // Longer routes first, so they take the outer slots and the short ones stay close.
            sideRoutes.sort(function (p, q) { return (boxes[q[1]].y - boxes[q[0]].y) - (boxes[p[1]].y - boxes[p[0]].y); });
            sideRoutes.forEach(function (e) {
                var a = boxes[e[0]], b = boxes[e[1]];
                var lane = Math.round(a.x);
                var y1 = a.y + a.h / 2, y2 = b.y + b.h / 2;
                var kl = slot(lane + 'L', y1, y2), kr = slot(lane + 'R', y1, y2);
                var left = kl <= kr;
                var k = left ? kl : kr;
                lanesUsed[lane + (left ? 'L' : 'R')].push({ k: k, y1: y1, y2: y2 });
                var off = 4 + k * 4, r = 4;
                var sx = left ? a.x : a.x + a.w, ex = left ? b.x - 3 : b.x + b.w + 3;
                var gx = left ? Math.min(a.x, b.x) - off : Math.max(a.x + a.w, b.x + b.w) + off;
                var dir = left ? -1 : 1;
                var d = 'M' + sx + ' ' + y1 + ' L' + (gx - dir * r) + ' ' + y1 + ' Q' + gx + ' ' + y1 + ' ' + gx + ' ' + (y1 + r) +
                    ' L' + gx + ' ' + (y2 - r) + ' Q' + gx + ' ' + y2 + ' ' + (gx - dir * r) + ' ' + y2 + ' L' + ex + ' ' + y2;
                addPath(d, e, nodeEl[e[0]]);
            });
        }
        function addPath(d, e, from) {
            var p = document.createElementNS(NS, 'path');
            p.setAttribute('d', d);
            p.setAttribute('class', 'edge ' + e[2]);
            p.setAttribute('marker-end', 'url(#arrow-' + e[2] + ')');
            if (e[2] === 'story') p.style.setProperty('--u', from.style.getPropertyValue('--u'));
            edgeLayer.appendChild(p);
        }
        var raf;
        function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
        window.addEventListener('resize', schedule);
        window.addEventListener('load', schedule);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        if (window.ResizeObserver) new ResizeObserver(schedule).observe(grid);
        schedule();

        onPaint = function () {
            var list = mode === 'simple' ? simple.shown : shown;
            var rel = list.filter(released), w = rel.filter(function (t) { return watched(t.id); }).length;
            prog.innerHTML = '';
            prog.appendChild(el('span', 'cp-bar', '<i style="width:' + (rel.length ? Math.round(w / rel.length * 100) : 0) + '%"></i>'));
            prog.appendChild(text('span', 'cp-text', w + ' of ' + rel.length + ' released titles here watched · click the eye to mark one'));
        };

        if (C.notes && C.notes.length) {
            var notes = el('div', 'chart-notes');
            C.notes.forEach(function (n) { notes.appendChild(text('p', '', n)); });
            full.appendChild(notes);
        }

        function setMode(m, save) {
            mode = m;
            if (save) { try { window.localStorage.setItem(modeKey, m); } catch (e) { /* not kept */ } }
            if (simple) {
                simple.el.hidden = m !== 'simple';
                full.hidden = m === 'simple';
                app.querySelectorAll('.seg [data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
            }
            if (m !== 'simple') schedule();
            if (onPaint) onPaint();
        }
        setMode(mode, false);
    }

    /* ── Simple chart: a few columns of stops, read top to bottom ── */
    // spec = { intro, cols: [{ label, sub, color, stops: [{ id, label?, sub? }] }], note? }
    // or { essential: true, intro, note? }: the MCU's essential titles, one column per phase.
    function buildSimple(spec) {
        var cols = spec.cols;
        if (spec.essential) {
            var PH = window.MCU_PHASES || {}, byPh = {};
            MCU.filter(function (t) { return t.main; })
                .sort(function (a, b) { return sortTime(a) - sortTime(b); })
                .forEach(function (t) { (byPh[t.phase] = byPh[t.phase] || []).push({ id: t.id }); });
            cols = Object.keys(byPh).sort(function (a, b) { return a - b; }).map(function (p) {
                return { label: (PH[p] || {}).label || 'Phase ' + p, sub: (PH[p] || {}).title, color: 'var(--ph-' + p + ')', stops: byPh[p] };
            });
        }
        var box = el('div', 'simple');
        var shownS = [];
        if (spec.intro) box.appendChild(text('p', 'simple-intro', spec.intro.replace('{n}', String(cols.reduce(function (n, c) { return n + c.stops.length; }, 0)))));
        var grid = el('div', 'simple-grid');
        grid.style.setProperty('--cols', String(cols.length));
        cols.forEach(function (c, ci) {
            var col = el('section', 'simple-col');
            col.style.setProperty('--pc', c.color);
            var h = el('header', 'simple-head');
            h.appendChild(text('span', 'simple-step', String(ci + 1)));
            var ht = el('div', '');
            ht.appendChild(text('b', '', c.label));
            if (c.sub) ht.appendChild(text('small', '', c.sub));
            h.appendChild(ht);
            col.appendChild(h);
            var ol = el('ol', 'simple-stops');
            var stops = c.stops.filter(function (st) { return BY_ID[st.id]; });
            stops.forEach(function (st, si) {
                var t = BY_ID[st.id];
                var li = el('li', 'stop' + (released(t) ? '' : ' upcoming'));
                li.setAttribute('data-holder', '');
                if (si > 0) li.appendChild(el('i', 'r-up'));
                if (si < stops.length - 1) li.appendChild(el('i', 'r-dn'));
                var tx = el('div', 'stop-text');
                tx.appendChild(text('b', '', st.label || t.title));
                tx.appendChild(text('small', '', released(t) ? String(parts(t).y) + (st.sub ? ' · ' + st.sub : '') : fmt(t) + (st.sub ? ' · ' + st.sub : '')));
                li.appendChild(tx);
                li.appendChild(watchBtn(t));
                ol.appendChild(li);
                if (shownS.indexOf(t) === -1) shownS.push(t);
            });
            col.appendChild(ol);
            grid.appendChild(col);
        });
        box.appendChild(grid);
        if (spec.note) box.appendChild(text('p', 'simple-note', spec.note));
        return { el: box, shown: shownS };
    }
})();
