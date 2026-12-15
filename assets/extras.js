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
    function setWatched(id, on) {
        set('mcu-global-' + id + '-wt', on);
        // A line map on the same page follows along.
        try { window.dispatchEvent(new CustomEvent('mcu-watched', { detail: { id: id, on: on, from: 'extras' } })); } catch (e) { /* old browser */ }
    }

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
    window.addEventListener('mcu-watched', function (e) { if (!e.detail || e.detail.from !== 'extras') paintToggles(); });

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

        /* The map: the MCU at the centre with its years round it, the other worlds on orbits */
        var cosmos = buildCosmos(M, worlds, centerPool, stats, hours, KIND);
        app.appendChild(cosmos.el);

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
        app.appendChild(text('h2', 'mv-grid-h', 'Every world, one card each'));
        app.appendChild(grid);

        onPaint = function () {
            cosmos.paint();
            cards.forEach(function (x) {
                var s = stats(x.pool);
                var left = hours(s.left, s.approx);
                x.el.innerHTML = '<b>' + s.done + '</b> of ' + s.total + ' watched' +
                    (left ? '<span>' + (s.done === s.total ? 'All done' : left + ' left') + '</span>' : s.total && s.done === s.total ? '<span>All done</span>' : '') +
                    (s.coming ? '<span>' + s.coming + ' coming</span>' : '');
            });
        };
    }

    /* ── Multiverse map: a small universe that turns ─────────────
     * The MCU sits in the middle. Round it runs a ring of years (2008 to 2028), with a dot for
     * every MCU title on the date it came out. The other worlds circle on three orbits: the
     * nearest for worlds whose characters cross over, then cameos, nods and branches, then
     * worlds with no link. Each world sits by the years where it meets the MCU, and a thread
     * runs from it to each of those dates on the ring. The map turns slowly; drag to spin it,
     * tap a world for its details. */
    function buildCosmos(M, worlds, centerPool, stats, hours, KIND) {
        var NS = 'http://www.w3.org/2000/svg';
        var W = 1000, Hh = 960, CX = 500, CY = 480;
        var R0 = 80, RY = 150, RM = 121, ORB = { crossover: 272, nod: 352, branch: 352, apart: 414 };
        var Y0 = 2008, Y1 = 2029;
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var motionKey = 'mcu-ui-mv-motion';
        var moving = !reduce && get(motionKey) !== 'off';

        function yearOf(t) { var p = parts(t); return p.y + ((p.m || 6) - 1) / 12 + ((p.d || 15) - 1) / 365; }
        function angOfYear(y) { return -90 + 12 + Math.max(0, Math.min(1, (y - Y0) / (Y1 - Y0))) * 336; }
        function polar(r, deg) { var a = deg * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }
        function f1(n) { return Math.round(n * 10) / 10; }
        function node(tag, attrs, parent) {
            var n = document.createElementNS(NS, tag);
            for (var k in attrs) n.setAttribute(k, attrs[k]);
            if (parent) parent.appendChild(n);
            return n;
        }
        function isMCU(t) { return t && !t.universe; }

        /* Where each world sits: by the dates it meets the MCU, pushed apart on its orbit */
        var items = worlds.map(function (o) {
            var w = o.w, pts = [];
            (w.meets || []).forEach(function (m) {
                var t = BY_ID[m[0]];
                if (t) pts.push({ t: t, text: m[1], ang: angOfYear(yearOf(t)) });
            });
            var ang = pts.length ? pts.reduce(function (s, p) { return s + p.ang; }, 0) / pts.length : null;
            return { o: o, w: w, kind: w.kind, r: ORB[w.kind] || ORB.apart, want: ang, ang: ang, meets: pts, size: w.kind === 'crossover' ? 34 : 29 };
        });
        // Each orbit's worlds are spread evenly round it, in the order of the years they meet
        // the MCU, and the whole set is turned to sit as close as it can to those years. The
        // threads then run round to the right dates on the ring. A world with no link to the
        // MCU takes its place after the others.
        var offsetOf = {};
        var RL0 = RY + 16, RL1 = RY + 44;
        [ORB.crossover, ORB.nod, ORB.apart].forEach(function (r, ri) {
            var mine = items.filter(function (x) { return x.r === r; });
            if (!mine.length) return;
            mine.sort(function (a, b) { return (a.want == null) - (b.want == null) || (a.want || 0) - (b.want || 0); });
            var step = 360 / mine.length, best = 0, bestCost = Infinity;
            for (var off = 0; off < 360; off += 1) {
                var cost = 0;
                mine.forEach(function (x, i) {
                    if (x.want == null) return;
                    var d = Math.abs((((off + i * step) - x.want) % 360 + 540) % 360 - 180);
                    cost += d * d;
                });
                // Keep neighbouring orbits from lining up.
                var near = offsetOf[ri - 1];
                if (near != null && mine.length > 1) {
                    var dd = Math.abs(((off - near.off) % near.step + near.step) % near.step - near.step / 2);
                    cost += dd * dd * 0.6;
                }
                if (cost < bestCost) { bestCost = cost; best = off; }
            }
            offsetOf[ri] = { off: best, step: step };
            mine.forEach(function (x, i) { x.ang = best + i * step; });
        });
        // Worlds on neighbouring orbits that would touch move apart; the inner orbit stays put.
        for (var pass2 = 0; pass2 < 80; pass2++) {
            items.forEach(function (A) {
                items.forEach(function (B) {
                    if (A === B || A.r <= B.r) return;
                    var pa = polar(A.r, A.ang), pb = polar(B.r, B.ang);
                    var dist = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]), need = A.size + B.size + 58;
                    if (dist < need) {
                        var dd = ((A.ang - B.ang) % 360 + 540) % 360 - 180;
                        A.ang += (dd >= 0 ? 1 : -1) * 1.5;
                    }
                });
            });
        }
        // Each world's threads run round the ring on a lane of their own.
        items.slice().sort(function (a, b) { return a.ang - b.ang; }).forEach(function (x, i, arr) {
            x.lane = RL0 + (arr.length > 1 ? (i % 4) / 3 : 0) * (RL1 - RL0);
        });

        /* The page parts: tools on top, the map and a side panel */
        var wrap = el('section', 'mv-cosmos');
        var bar = el('div', 'mv-bar');
        var chips = el('div', 'mv-filter');
        chips.setAttribute('role', 'group');
        chips.setAttribute('aria-label', 'Show worlds');
        var filter = 'all';
        [['all', 'All worlds'], ['crossover', 'Crossovers'], ['nod', 'Cameos & nods'], ['branch', 'MCU branches'], ['apart', 'No link']].forEach(function (f) {
            if (f[0] !== 'all' && !items.some(function (x) { return x.kind === f[0]; })) return;
            var b = el('button', 'mv-chip ' + f[0], '<i></i>' + f[1]);
            b.type = 'button';
            b.dataset.f = f[0];
            b.setAttribute('aria-pressed', String(f[0] === filter));
            b.addEventListener('click', function () { filter = f[0]; applyFilter(); });
            chips.appendChild(b);
        });
        bar.appendChild(chips);
        var tools = el('div', 'mv-tools');
        var motionBtn = el('button', 'mv-tool');
        motionBtn.type = 'button';
        function paintMotionBtn() {
            motionBtn.innerHTML = moving ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>Pause' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>Turn';
            motionBtn.setAttribute('aria-label', moving ? 'Stop the map turning' : 'Let the map turn');
        }
        paintMotionBtn();
        motionBtn.addEventListener('click', function () {
            moving = !moving;
            try { window.localStorage.setItem(motionKey, moving ? 'on' : 'off'); } catch (e) { /* not kept */ }
            paintMotionBtn(); kick();
        });
        if (reduce) motionBtn.hidden = true;
        var resetBtn = el('button', 'mv-tool', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/></svg>Reset');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', function () { target = 0; spin = 0; kick(); });
        tools.appendChild(motionBtn);
        tools.appendChild(resetBtn);
        var tl = el('a', 'mv-tool link', 'Timeline view →');
        tl.href = 'multiverse-timeline.html';
        tools.appendChild(tl);
        bar.appendChild(tools);
        wrap.appendChild(bar);

        var body = el('div', 'mv-body');
        var stage = el('div', 'mv-stage');
        var svg = node('svg', { viewBox: '0 0 ' + W + ' ' + Hh, class: 'mv-svg', role: 'group', 'aria-label': 'Map of the Marvel multiverse: the MCU in the middle, ' + items.length + ' other worlds round it' });
        stage.appendChild(svg);
        var hint = text('p', 'mv-hint', 'Drag to spin · tap a world');
        stage.appendChild(hint);
        var tip = el('div', 'mv-tip');
        tip.hidden = true;
        stage.appendChild(tip);
        body.appendChild(stage);
        var side = el('aside', 'mv-side');
        side.setAttribute('aria-live', 'polite');
        body.appendChild(side);
        wrap.appendChild(body);

        /* Static layers: sky, nebulae and orbits */
        var defs = node('defs', {}, svg);
        var core = node('radialGradient', { id: 'mvCore' }, defs);
        node('stop', { offset: '0', 'stop-color': 'var(--gold)', 'stop-opacity': '0.55' }, core);
        node('stop', { offset: '0.55', 'stop-color': 'var(--gold)', 'stop-opacity': '0.10' }, core);
        node('stop', { offset: '1', 'stop-color': 'var(--gold)', 'stop-opacity': '0' }, core);
        var blur = node('filter', { id: 'mvBlur', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
        node('feGaussianBlur', { stdDeviation: '46' }, blur);
        var sky = node('g', { class: 'mv-sky' }, svg);
        var seed = 7;
        function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
        for (var i = 0; i < 170; i++) {
            var sx = rnd() * W, sy = rnd() * Hh, sr = 0.4 + rnd() * rnd() * 1.6;
            var st = node('circle', { cx: f1(sx), cy: f1(sy), r: f1(sr), class: 'mv-star' + (i % 6 === 0 ? ' tw' : '') }, sky);
            st.style.opacity = String(0.25 + rnd() * 0.6);
            if (i % 6 === 0) st.style.animationDelay = (-rnd() * 6).toFixed(2) + 's';
        }
        var neb = node('g', { class: 'mv-nebula', filter: 'url(#mvBlur)' }, svg);
        [['var(--u-spider)', 210, 690, 150], ['var(--u-xmen)', 800, 250, 170], ['var(--hue-violet)', 820, 720, 130], ['var(--hue-teal)', 180, 200, 120]].forEach(function (n) {
            node('circle', { cx: n[1], cy: n[2], r: n[3], fill: n[0] }, neb);
        });
        node('circle', { cx: CX, cy: CY, r: R0 + 90, fill: 'url(#mvCore)', class: 'mv-glow' }, svg);
        var orbits = node('g', { class: 'mv-orbits' }, svg);
        [ORB.crossover, ORB.nod, ORB.apart].forEach(function (r) { node('circle', { cx: CX, cy: CY, r: r, class: 'mv-orb' }, orbits); });
        node('circle', { cx: CX, cy: CY, r: RM, class: 'mv-orb moons' }, orbits);

        /* Moving layers, redrawn as the map turns */
        var gYear = node('g', { class: 'mv-years' }, svg);
        node('circle', { cx: CX, cy: CY, r: RY, class: 'mv-yring' }, gYear);
        var ticks = [];
        for (var y = Y0; y <= 2028; y++) {
            var big = (y - Y0) % 4 === 0;
            ticks.push({ y: y, line: node('line', { class: 'mv-ytick' + (big ? ' big' : '') }, gYear),
                label: big || y === 2028 ? node('text', { class: 'mv-ylab' }, gYear) : null });
            if (ticks[ticks.length - 1].label) ticks[ticks.length - 1].label.textContent = String(y);
        }
        var yTitle = node('text', { class: 'mv-ytitle' }, gYear);
        yTitle.textContent = 'Sacred Timeline';
        var gThreads = node('g', { class: 'mv-threads' }, svg);
        var gDots = node('g', { class: 'mv-dots' }, svg);
        var dots = centerPool.slice().sort(function (a, b) { return sortTime(a) - sortTime(b); }).map(function (t) {
            var c = node('circle', { r: 3.2, class: 'mv-dot', tabindex: '-1' }, gDots);
            var tt = node('title', {}, c); tt.textContent = t.title + ' · ' + fmt(t);
            return { t: t, el: c, ang: angOfYear(yearOf(t)) };
        });
        // Places the MCU itself visits: small moons between the years and the worlds.
        var gMoons = node('g', { class: 'mv-moons' }, svg);
        var moons = (M.center.visits || []).map(function (v, i) {
            var t = BY_ID[v[0]];
            if (!t) return null;
            var g = node('g', { class: 'mv-moon', tabindex: '0', role: 'button', 'aria-label': (v[2] || v[1]) + ': ' + v[1] + ', in ' + t.title }, gMoons);
            var line = node('line', { class: 'mv-moon-line' }, gMoons);
            gMoons.insertBefore(line, gMoons.firstChild);
            node('circle', { r: 12, class: 'mv-moon-hit' }, g);
            node('circle', { r: 6, class: 'mv-moon-disc' }, g);
            g.addEventListener('click', function () { select('mcu'); });
            g.addEventListener('pointerenter', function () { showTip(g, '<b>' + esc(v[2] || v[1]) + '</b><small>' + esc(v[1]) + '. The MCU goes there in ' + esc(t.title) + '.</small>'); });
            g.addEventListener('pointerleave', hideTip);
            return { g: g, line: line, ang: angOfYear(yearOf(t)), r: RM };
        }).filter(Boolean);

        var threads = [];
        items.forEach(function (it) {
            it.threads = it.meets.map(function (m) {
                var g = node('g', { class: 'mv-thread ' + it.kind }, gThreads);
                g.style.setProperty('--c', it.w.color);
                var base = node('path', { class: 'base' }, g);
                var flow = node('path', { class: 'flow' }, g);
                var end = node('circle', { r: 4.2, class: 'end' }, g);
                var th = { it: it, m: m, g: g, base: base, flow: flow, end: end };
                threads.push(th);
                return th;
            });
        });

        var gWorlds = node('g', { class: 'mv-worlds' }, svg);
        items.forEach(function (it) {
            var g = node('g', { class: 'mv-world ' + it.kind, tabindex: '0', role: 'button', 'data-k': it.w.key }, gWorlds);
            g.style.setProperty('--c', it.w.color);
            g.setAttribute('aria-label', it.w.name + ', ' + KIND[it.kind]);
            node('circle', { r: it.size + 16, class: 'halo' }, g);
            node('circle', { r: it.size, class: 'disc' }, g);
            node('circle', { r: it.size + 6, class: 'track' }, g);
            var arc = node('circle', { r: it.size + 6, class: 'arc', transform: 'rotate(-90)' }, g);
            var nm = node('text', { class: 'mv-wname', y: 4 }, g);
            nm.textContent = it.w.short;
            var er = node('text', { class: 'mv-wearth', y: it.size + 24 }, g);
            er.textContent = it.w.mini || it.w.earth;
            it.g = g; it.arc = arc; it.len = 2 * Math.PI * (it.size + 6);
            bindWorld(g, it.w.key);
        });
        var gCore = node('g', { class: 'mv-world core', tabindex: '0', role: 'button', 'data-k': 'mcu', 'aria-label': 'The MCU, ' + M.center.earth }, svg);
        gCore.setAttribute('transform', 'translate(' + CX + ' ' + CY + ')');
        node('circle', { r: R0, class: 'disc' }, gCore);
        node('circle', { r: R0 + 8, class: 'track' }, gCore);
        var coreArc = node('circle', { r: R0 + 8, class: 'arc', transform: 'rotate(-90)' }, gCore);
        var coreLen = 2 * Math.PI * (R0 + 8);
        var cn = node('text', { class: 'mv-cname', y: -2 }, gCore); cn.textContent = 'MCU';
        var ce = node('text', { class: 'mv-cearth', y: 20 }, gCore); ce.textContent = M.center.earth;
        var cc = node('text', { class: 'mv-ccount', y: 40 }, gCore);
        bindWorld(gCore, 'mcu');

        /* Turning */
        var rot = 0, target = null, spin = 0, raf = null, hovering = false, dragging = null, last = 0, nodeScale = 1;
        function place() {
            ticks.forEach(function (t) {
                var a = angOfYear(t.y) + rot, p1 = polar(RY - 5, a), p2 = polar(RY + (t.label ? 9 : 5), a);
                t.line.setAttribute('x1', f1(p1[0])); t.line.setAttribute('y1', f1(p1[1]));
                t.line.setAttribute('x2', f1(p2[0])); t.line.setAttribute('y2', f1(p2[1]));
                if (t.label) { var pl = polar(RY + 24, a); t.label.setAttribute('x', f1(pl[0])); t.label.setAttribute('y', f1(pl[1] + 4)); }
            });
            var pt = polar(RY - 22, -90 + rot);
            yTitle.setAttribute('x', f1(pt[0])); yTitle.setAttribute('y', f1(pt[1] + 4));
            var tr0 = rot > 90 && rot < 270 ? rot - 180 : rot;
            yTitle.setAttribute('transform', 'rotate(' + f1(tr0) + ' ' + f1(pt[0]) + ' ' + f1(pt[1]) + ')');
            dots.forEach(function (d) { var p = polar(RY, d.ang + rot); d.el.setAttribute('cx', f1(p[0])); d.el.setAttribute('cy', f1(p[1])); });
            moons.forEach(function (m) {
                var p = polar(m.r, m.ang + rot), q = polar(RY - 4, m.ang + rot);
                m.g.setAttribute('transform', 'translate(' + f1(p[0]) + ' ' + f1(p[1]) + ')');
                m.line.setAttribute('x1', f1(q[0])); m.line.setAttribute('y1', f1(q[1]));
                m.line.setAttribute('x2', f1(p[0])); m.line.setAttribute('y2', f1(p[1]));
            });
            items.forEach(function (it) {
                var p = polar(it.r, it.ang + rot);
                it.x = p[0]; it.y = p[1];
                it.g.setAttribute('transform', 'translate(' + f1(p[0]) + ' ' + f1(p[1]) + ')' + (nodeScale !== 1 ? ' scale(' + nodeScale + ')' : ''));
            });
            threads.forEach(function (th) {
                // In from the world, round the ring on the world's own lane, then onto the date.
                var it = th.it, aw = it.ang + rot, ap = th.m.ang + rot, rl = it.lane;
                var delta = ((ap - aw) % 360 + 540) % 360 - 180, sg = delta < 0 ? -1 : 1, ad = Math.abs(delta);
                var P0 = polar(it.r - it.size * nodeScale - 4, aw), P3 = polar(RY + 3, ap), d;
                function pt(p) { return f1(p[0]) + ' ' + f1(p[1]); }
                if (ad < 7) {
                    d = 'M' + pt(P0) + 'C' + pt(polar(it.r * 0.72, aw)) + ' ' + pt(polar(RY * 1.3, ap)) + ' ' + pt(P3);
                } else {
                    var e = Math.min(9, ad / 3), Q1 = polar(rl, aw + sg * e), Q2 = polar(rl, ap - sg * e);
                    d = 'M' + pt(P0) + 'C' + pt(polar(rl + (it.r - it.size - rl) * 0.4, aw)) + ' ' + pt(polar(rl, aw + sg * e * 0.25)) + ' ' + pt(Q1) +
                        'A' + rl + ' ' + rl + ' 0 ' + (ad - 2 * e > 180 ? 1 : 0) + ' ' + (sg > 0 ? 1 : 0) + ' ' + pt(Q2) +
                        'C' + pt(polar(rl, ap - sg * e * 0.25)) + ' ' + pt(polar(RY + 3 + (rl - RY) * 0.45, ap)) + ' ' + pt(P3);
                }
                th.base.setAttribute('d', d); th.flow.setAttribute('d', d);
                th.end.setAttribute('cx', f1(P3[0])); th.end.setAttribute('cy', f1(P3[1]));
            });
        }
        function frame(now) {
            raf = null;
            var dt = last ? Math.min(64, now - last) : 16;
            last = now;
            var busy = false;
            if (dragging) busy = true;
            else if (target != null) {
                var d = ((target - rot) % 360 + 540) % 360 - 180;
                if (Math.abs(d) < 0.05) { rot = target; target = null; }
                else { rot += d * Math.min(1, dt / 160); busy = true; }
            } else if (Math.abs(spin) > 0.002) {
                rot += spin * dt; spin *= Math.pow(0.94, dt / 16); busy = true;
            } else if (moving && !hovering && !document.hidden) {
                rot += 0.0035 * dt; busy = true;
            }
            rot = ((rot % 360) + 360) % 360;
            place();
            if (busy) raf = requestAnimationFrame(frame); else last = 0;
        }
        function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

        function svgPoint(e) {
            var r = svg.getBoundingClientRect();
            return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * Hh];
        }
        function angAt(p) { return Math.atan2(p[1] - CY, p[0] - CX) * 180 / Math.PI; }
        svg.addEventListener('pointerdown', function (e) {
            if (e.button !== 0) return;
            var p = svgPoint(e);
            dragging = { id: e.pointerId, a: angAt(p), x: e.clientX, y: e.clientY, moved: false, t: performance.now(), v: 0 };
            target = null; spin = 0;
        });
        svg.addEventListener('pointermove', function (e) {
            if (!dragging || e.pointerId !== dragging.id) return;
            if (!dragging.moved && Math.hypot(e.clientX - dragging.x, e.clientY - dragging.y) < 5) return;
            if (!dragging.moved) { dragging.moved = true; try { svg.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } svg.classList.add('grabbing'); hideTip(); }
            var a = angAt(svgPoint(e)), d = ((a - dragging.a) % 360 + 540) % 360 - 180;
            var now = performance.now(), dt = Math.max(1, now - dragging.t);
            rot += d; dragging.a = a;
            dragging.v = dragging.v * 0.6 + (d / dt) * 0.4; dragging.t = now;
            place();
            e.preventDefault();
        });
        function endDrag(e) {
            if (!dragging || (e && e.pointerId !== dragging.id)) return;
            var moved = dragging.moved;
            if (moved) { spin = Math.max(-0.6, Math.min(0.6, dragging.v)); svg.classList.remove('grabbing'); justDragged = true; setTimeout(function () { justDragged = false; }, 0); }
            dragging = null;
            kick();
        }
        var justDragged = false;
        svg.addEventListener('pointerup', endDrag);
        svg.addEventListener('pointercancel', endDrag);
        stage.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
        stage.addEventListener('pointerleave', function () { hovering = false; kick(); });
        svg.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { target = rot + (e.key === 'ArrowLeft' ? -15 : 15); kick(); e.preventDefault(); }
        });
        document.addEventListener('visibilitychange', kick);

        /* Hover, choose and filter */
        var selected = null;
        function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
        function bindWorld(g, key) {
            g.addEventListener('click', function () { if (!justDragged) select(key); });
            g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(key); } });
            g.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch' && !dragging) { lightUp(key); showTip(g, tipFor(key)); } });
            g.addEventListener('pointerleave', function () { lightUp(null); hideTip(); });
            g.addEventListener('focus', function () { lightUp(key); });
            g.addEventListener('blur', function () { lightUp(null); });
        }
        function tipFor(key) {
            if (key === 'mcu') { var s0 = stats(centerPool); return '<b>The MCU</b><small>' + s0.done + ' of ' + s0.total + ' watched</small>'; }
            var it = items.filter(function (x) { return x.w.key === key; })[0], s = stats(it.o.pool);
            return '<b>' + esc(it.w.name) + '</b><small>' + esc(KIND[it.kind]) + ' · ' + s.done + ' of ' + s.total + ' watched</small>';
        }
        function showTip(g, html) {
            tip.innerHTML = html;
            tip.hidden = false;
            var r = g.getBoundingClientRect(), sr = stage.getBoundingClientRect();
            var x = r.left + r.width / 2 - sr.left, y = r.top - sr.top;
            tip.style.left = Math.max(6, Math.min(sr.width - tip.offsetWidth - 6, x - tip.offsetWidth / 2)) + 'px';
            tip.style.top = Math.max(4, y - tip.offsetHeight - 8) + 'px';
        }
        function hideTip() { tip.hidden = true; }
        function lightUp(key) {
            svg.classList.toggle('lit', !!key);
            items.forEach(function (it) {
                var on = key === it.w.key || (key === 'mcu' && it.kind !== 'apart');
                it.g.classList.toggle('on', on);
                it.threads.forEach(function (th) { th.g.classList.toggle('on', on); });
            });
            gCore.classList.toggle('on', !!key && key !== null);
            dots.forEach(function (d) { d.el.classList.remove('on'); });
            if (key && key !== 'mcu') {
                var it2 = items.filter(function (x) { return x.w.key === key; })[0];
                it2.meets.forEach(function (m) { dots.forEach(function (d) { if (d.t === m.t) d.el.classList.add('on'); }); });
            }
        }
        function applyFilter() {
            chips.querySelectorAll('.mv-chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === filter)); });
            items.forEach(function (it) {
                var off = filter !== 'all' && it.kind !== filter;
                it.g.classList.toggle('off', off);
                it.threads.forEach(function (th) { th.g.classList.toggle('off', off); });
            });
        }

        function statLine(pool) {
            var s = stats(pool), left = hours(s.left, s.approx), f = s.total ? Math.round(s.done / s.total * 100) : 0;
            return '<div class="mv-s-prog"><i style="width:' + f + '%"></i></div>' +
                '<p class="mv-s-stats"><b>' + s.done + '</b> of ' + s.total + ' watched' +
                (left && s.done < s.total ? '<span>' + left + ' left</span>' : s.total && s.done === s.total ? '<span>All done</span>' : '') +
                (s.coming ? '<span>' + s.coming + ' coming</span>' : '') + '</p>';
        }
        function select(key) {
            selected = key;
            svg.querySelectorAll('.mv-world').forEach(function (g) { g.classList.toggle('sel', g.getAttribute('data-k') === key); });
            toggles = toggles.filter(function (b) { return document.body.contains(b) && !side.contains(b); });
            side.innerHTML = '';
            side.style.setProperty('--u', key === 'mcu' ? 'var(--u-mcu)' : items.filter(function (x) { return x.w.key === key; })[0].w.color);
            var list, head, about, page, pool, kindLine = '', linkLabel;
            if (key === 'mcu') {
                head = M.center.name; about = M.center.about; page = M.center.page; pool = centerPool;
                list = (M.center.visits || []).map(function (v) { return [v[0], v[1]]; });
                linkLabel = 'Open the Watchlist';
            } else {
                var it = items.filter(function (x) { return x.w.key === key; })[0];
                head = it.w.name; about = it.w.about; page = it.w.page; pool = it.o.pool;
                kindLine = KIND[it.kind];
                list = it.w.meets || [];
                linkLabel = 'Open the list';
                // Turn the map so the chosen world comes round to the right-hand side.
                if (!reduce) { target = -it.ang; kick(); }
            }
            var h = el('header', 'mv-s-head', '<i class="dot"></i><h2>' + esc(head) + '</h2>');
            side.appendChild(h);
            side.appendChild(text('p', 'mv-s-earth', key === 'mcu' ? M.center.earth : items.filter(function (x) { return x.w.key === key; })[0].w.earth));
            if (kindLine) side.appendChild(text('p', 'mv-s-kind', kindLine));
            side.appendChild(el('div', 'mv-s-statwrap', statLine(pool)));
            side.appendChild(text('p', 'mv-s-about', about));
            if (list.length) {
                side.appendChild(text('h3', 'mv-sub', key === 'mcu' ? 'Other worlds the MCU visits' : 'Where it meets the MCU'));
                var ol = el('ol', 'mv-meets');
                list.forEach(function (m) {
                    var t = BY_ID[m[0]];
                    if (!t) return;
                    var li = el('li', 'mv-meet' + (released(t) ? '' : ' upcoming'));
                    li.dataset.holder = '';
                    var tx = el('div', 'mv-meet-text');
                    tx.appendChild(text('b', '', t.title));
                    tx.appendChild(text('small', '', fmt(t)));
                    tx.appendChild(text('p', '', m[1]));
                    li.appendChild(tx);
                    li.appendChild(watchBtn(t));
                    ol.appendChild(li);
                });
                side.appendChild(ol);
            } else if (key !== 'mcu') {
                side.appendChild(text('p', 'mv-s-none', 'Nothing in it meets the MCU. Watch it for its own sake.'));
            }
            var links = el('div', 'mv-s-links');
            var a1 = text('a', 'mv-open', linkLabel + ' →'); a1.href = page; links.appendChild(a1);
            var a2 = text('a', 'mv-open quiet', 'See the card ↓'); a2.href = '#w-' + key; links.appendChild(a2);
            side.appendChild(links);
            paintToggles();
        }

        function paint() {
            var s0 = stats(centerPool), f0 = s0.total ? s0.done / s0.total : 0;
            coreArc.style.strokeDasharray = (f0 * coreLen) + ' ' + coreLen;
            coreArc.style.opacity = f0 ? 1 : 0;
            cc.textContent = s0.done + ' / ' + s0.total;
            items.forEach(function (it) {
                var s = stats(it.o.pool), f = s.total ? s.done / s.total : 0;
                it.arc.style.strokeDasharray = (f * it.len) + ' ' + it.len;
                it.arc.style.opacity = f ? 1 : 0;
                it.g.classList.toggle('done', !!s.total && s.done === s.total);
            });
            dots.forEach(function (d) {
                var out = released(d.t);
                d.el.classList.toggle('w', out && watched(d.t.id));
                d.el.classList.toggle('soon', !out);
            });
            threads.forEach(function (th) { th.g.classList.toggle('w', released(th.m.t) && watched(th.m.t.id)); });
            if (selected) {
                var sw = side.querySelector('.mv-s-statwrap');
                if (sw) sw.innerHTML = statLine(selected === 'mcu' ? centerPool : items.filter(function (x) { return x.w.key === selected; })[0].o.pool);
            }
        }

        // Text stays readable when the map is drawn small on a phone.
        function scale() {
            var w = stage.clientWidth || W;
            var k = Math.max(1, Math.min(2.3, W / w * 0.8));
            nodeScale = w < 600 ? 1.35 : 1;
            svg.style.setProperty('--k', String(k));
            svg.style.setProperty('--kn', String(k / nodeScale));
            place();
        }
        if (window.ResizeObserver) new ResizeObserver(scale).observe(stage); else window.addEventListener('resize', scale);
        scale();
        place();
        select('mcu');
        target = null; rot = 0;
        place();
        kick();
        return { el: wrap, paint: paint };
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
        // A chart can be read three ways: as a line map (one line per universe or story, with
        // branches, crossovers and time jumps), as a few simple steps, or as the full chart.
        // The choice is kept; before anyone picks, the line map shows first.
        var simple = C.simple ? buildSimple(C.simple) : null;
        var LINE_OF = { mcu: 'mcuFlow', xmen: 'xmen', spider: 'spider' };
        var lineSpec = window.MCULines && window.MCU_LINES && window.MCU_LINES[LINE_OF[name]];
        var lineWrap = lineSpec ? el('div', 'chart-line') : null, lineApi = null;
        var full = el('div', 'chart-full');
        var modeKey = 'mcu-ui-chart-' + name + '-mode2';
        var modes = [];
        if (lineSpec) modes.push(['line', 'Line']);
        if (simple) modes.push(['simple', 'Steps']);
        modes.push(['full', 'Full chart']);
        var mode = get(modeKey);
        if (!modes.some(function (m) { return m[0] === mode; })) mode = modes[0][0];
        if (modes.length > 1) {
            var seg = el('div', 'seg');
            seg.setAttribute('role', 'group');
            seg.setAttribute('aria-label', 'Chart style');
            modes.forEach(function (m) {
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
            if (lineWrap) app.appendChild(lineWrap);
            if (simple) app.appendChild(simple.el);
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
            if (mode === 'line') return;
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
            if (simple) simple.el.hidden = m !== 'simple';
            if (lineWrap) {
                lineWrap.hidden = m !== 'line';
                // The line map is drawn the first time it shows, once it has a width to fit.
                if (m === 'line' && !lineApi) lineApi = window.MCULines.mount(lineWrap, lineSpec, { key: LINE_OF[name] });
            }
            full.hidden = m !== 'full';
            prog.hidden = m === 'line';
            app.querySelectorAll('.chart-top .seg [data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
            if (m === 'full') schedule();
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
