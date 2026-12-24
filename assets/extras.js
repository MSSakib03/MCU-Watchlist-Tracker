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
    function isDeep(t) { return ((UNIVERSES[t.universe] || {}).groups || []).some(function (g) { return g.key === t.group && g.deep; }); }

    /* ── Storage ── */
    var memory = null;
    // After one failed write, keep working on a copy of what was saved so far.
    function useMemory() {
        memory = {};
        try {
            for (var i = 0; i < window.localStorage.length; i++) {
                var k = window.localStorage.key(i);
                memory[k] = window.localStorage.getItem(k);
            }
        } catch (e) { /* storage unreadable: start empty */ }
    }
    function get(k) { if (!memory) { try { return window.localStorage.getItem(k); } catch (e) { useMemory(); } } return memory[k] || null; }
    function set(k, on) {
        if (!memory) { try { if (on) window.localStorage.setItem(k, 'true'); else window.localStorage.removeItem(k); return; } catch (e) { useMemory(); } }
        if (on) memory[k] = 'true'; else delete memory[k];
    }
    // A saved choice (a string), with the same fallback as the watched marks.
    function put(k, v) {
        if (!memory) { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); return; } catch (e) { useMemory(); } }
        if (v == null) delete memory[k]; else memory[k] = v;
    }
    function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function watched(id) { return get('mcu-global-' + id + '-wt') === 'true'; }
    // As on the Watchlist: a change clears episode ticks, and watching clears "skip".
    function setWatched(id, on) {
        set('mcu-global-' + id + '-wt', on);
        set('mcu-global-' + id + '-ep', false);
        if (on) set('mcu-global-' + id + '-sk', false);
        if (window.MCU_SITE && MCU_SITE.journal) MCU_SITE.journal.onWatch(id, on);
        // A line map on the same page follows along.
        try { window.dispatchEvent(new CustomEvent('mcu-watched', { detail: { id: id, on: on, from: 'extras' } })); } catch (e) { /* old browser */ }
    }

    /* ── Dates ── */
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function parts(t) { var p = String(t.date).split('-').map(Number); return { y: p[0], m: p[1] || null, d: p[2] || null }; }
    function released(t) {
        if (t.released === true) return true;
        var p = parts(t), now = new Date(); now = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (p.d) return new Date(p.y, p.m - 1, p.d) <= now;
        return (p.m ? new Date(p.y, p.m, 0) : new Date(p.y, 11, 31)) < now;
    }
    function fmt(t) { var p = parts(t); return p.d ? MONTHS[p.m - 1] + ' ' + p.d + ', ' + p.y : p.m ? MONTHS[p.m - 1] + ' ' + p.y : String(p.y); }
    // Same as the Watchlist: a partial date (YYYY-MM or YYYY) sorts at the end of its month or year.
    function sortTime(t) { var p = parts(t); return (p.d ? new Date(p.y, p.m - 1, p.d) : p.m ? new Date(p.y, p.m, 0) : new Date(p.y, 11, 31)).getTime(); }

    // True while spoiler-free mode hides what is said about this title.
    function hush(id) { return !!(window.MCU_SITE && MCU_SITE.hidden && MCU_SITE.hidden([id])); }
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
    // A page left open past midnight is loaded again, so what came out that day can be ticked;
    // not while someone is using it, nor when the marks are only kept in this tab.
    var day = new Date().toDateString(), used = 0;
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (n) { window.addEventListener(n, function () { used = Date.now(); }, { passive: true, capture: true }); });
    // It also waits for an open dialog or menu, and leaves a line map alone, which moves to the new
    // day by itself. What was picked and the sideways position are there again afterwards.
    var keepUi = null, kept = null, KEEP = 'mcu-ui-kept';
    try { kept = JSON.parse(window.sessionStorage.getItem(KEEP)); window.sessionStorage.removeItem(KEEP); } catch (e) { /* nothing kept */ }
    function newDay() {
        if (document.hidden || memory || new Date().toDateString() === day || Date.now() - used <= 30000) return;
        if (document.documentElement.classList.contains('sx-lock') || document.querySelector('.dl-menu:not([hidden]), .chart-line:not([hidden])')) return;
        try { if (keepUi) window.sessionStorage.setItem(KEEP, JSON.stringify(keepUi())); } catch (e) { /* start afresh */ }
        window.location.reload();
    }
    document.addEventListener('visibilitychange', newDay);
    setInterval(newDay, 60000);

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
        if (kept && kept.world) cosmos.select(kept.world);
        keepUi = function () { return { world: cosmos.picked() }; };

        /* Below the map: every world in one tidy index, grouped by how it meets the MCU.
         * One row per world: its name and Earth, how much is watched, the titles where it
         * meets the MCU (each with its own watched toggle) and a link to its full list. */
        var rows = [], meetTips = [];
        var index = el('section', 'mv-index');
        index.setAttribute('aria-labelledby', 'mv-index-h');
        var ih = el('header', 'mv-index-head');
        var h2 = text('h2', '', 'All the worlds');
        h2.id = 'mv-index-h';
        ih.appendChild(h2);
        ih.appendChild(text('p', '', 'Grouped by how they meet the MCU. Tap a name to find it on the map.'));
        index.appendChild(ih);
        var GROUP_HEAD = { crossover: 'Characters cross over', nod: 'Cameos and nods', branch: 'Branches of the MCU’s multiverse', apart: 'No link to the MCU' };
        ['crossover', 'nod', 'branch', 'apart'].forEach(function (kind) {
            var mine = worlds.filter(function (o) { return o.w.kind === kind; });
            if (!mine.length) return;
            var grp = el('div', 'mv-grp ' + kind);
            grp.appendChild(el('h3', 'mv-grp-h', '<i aria-hidden="true"></i>' + GROUP_HEAD[kind] + '<span>' + mine.length + (mine.length === 1 ? ' world' : ' worlds') + '</span>'));
            var list = el('div', 'mv-rows');
            mine.forEach(function (o) {
                var w = o.w;
                var row = el('article', 'mv-row' + (w.multi ? ' multi' : ''));
                row.id = 'w-' + w.key;
                row.style.setProperty('--u', w.color);
                var mark = el('span', 'mv-mark');
                mark.setAttribute('aria-hidden', 'true');
                if (w.multi) mark.innerHTML = '<i></i><i></i><i></i>';
                row.appendChild(mark);
                var who = el('div', 'mv-who');
                var nb = text('button', 'mv-name', w.name);
                nb.type = 'button';
                nb.title = 'Show it on the map';
                nb.addEventListener('click', function () {
                    cosmos.select(w.key);
                    cosmos.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
                who.appendChild(nb);
                who.appendChild(el('p', 'mv-earth', esc(w.earth) + (w.multi ? '<span class="mv-group-pill">Group of worlds</span>' : '')));
                row.appendChild(who);
                var prog = el('div', 'mv-prog');
                row.appendChild(prog);
                rows.push({ el: prog, pool: o.pool });
                var go = text('a', 'mv-go', 'Open the list →');
                go.href = w.page;
                row.appendChild(go);
                var meets = (w.meets || []).map(function (m) { return [BY_ID[m[0]], m[1]]; }).filter(function (m) { return m[0]; });
                if (meets.length) {
                    var ul = el('ul', 'mv-mlist');
                    ul.setAttribute('aria-label', 'Where ' + w.name + ' meets the MCU');
                    meets.forEach(function (m) {
                        var t = m[0];
                        var li = el('li', 'mv-m' + (released(t) ? '' : ' upcoming'));
                        li.dataset.holder = '';
                        meetTips.push({ el: li, id: t.id, text: m[1] });
                        li.appendChild(watchBtn(t));
                        var tx = el('span', 'mv-m-t');
                        tx.appendChild(text('b', '', t.title));
                        tx.appendChild(text('small', '', String(parts(t).y || '')));
                        li.appendChild(tx);
                        ul.appendChild(li);
                    });
                    row.appendChild(ul);
                } else {
                    row.appendChild(text('p', 'mv-none', 'Nothing in it meets the MCU.'));
                }
                list.appendChild(row);
            });
            grp.appendChild(list);
            index.appendChild(grp);
        });
        app.appendChild(index);
        document.addEventListener('mcu-spoilers', function () { onPaint(); });

        onPaint = function () {
            cosmos.paint();
            // What happens where two worlds meet stays out of the tooltip in spoiler-free mode.
            meetTips.forEach(function (x) { if (hush(x.id)) x.el.removeAttribute('title'); else x.el.title = x.text; });
            rows.forEach(function (x) {
                var s = stats(x.pool), f = s.total ? Math.round(s.done / s.total * 100) : 0;
                var left = hours(s.left, s.approx);
                x.el.innerHTML = '<div class="mv-prog-bar"><i style="width:' + f + '%"></i></div>' +
                    '<p><b>' + s.done + '</b> of ' + s.total + ' watched' +
                    (s.total && s.done === s.total ? '<span>All done</span>' : left ? '<span>' + left + ' left</span>' : '') +
                    (s.coming ? '<span>' + s.coming + ' coming</span>' : '') + '</p>';
            });
        };
    }

    /* ── Multiverse map: a small universe that turns ─────────────
     * The MCU sits in the middle. Round it runs a ring of years (ticks 2008 to 2028; the ring
     * itself runs on to the start of 2029, Y1, so titles late in 2028 have room), with a dot for
     * every MCU title on the date it came out. The other worlds circle on three orbits: the
     * nearest for worlds whose characters cross over, then cameos, nods and branches, then
     * worlds with no link. Each world sits by the years where it meets the MCU, and a thread
     * runs from it to each of those dates on the ring. The map holds still at its home turn;
     * drag to turn it (it stops when you let go), or switch slow spinning on. Tap a world for its details. */
    function buildCosmos(M, worlds, centerPool, stats, hours, KIND) {
        var NS = 'http://www.w3.org/2000/svg';
        // On a wide screen the outer orbits are gently flattened, so the map fits a wide panel
        // without losing its round shape. A phone keeps circles.
        // Each layout lists [radius, stretch across, squash down] from the ring outwards.
        var WIDE = { W: 1100, H: 850, k: [[194, 1, 1], [272, 1.06, 0.95], [352, 1.12, 0.9], [414, 1.17, 0.86]] },
            TALL = { W: 1000, H: 960, k: [[194, 1, 1], [414, 1, 1]] },
            // The worlds are spread out on wider ovals than the ones drawn, which keeps them well apart.
            SPREAD = { W: 1240, H: 760, k: [[194, 1, 1], [272, 1.12, 0.86], [352, 1.25, 0.76], [414, 1.34, 0.70]] };
        // The turn the map starts at and goes back to on Reset: the years run from the left
        // round the top, and the worlds are spread evenly round the MCU.
        var HOME = 263;
        var L = TALL, W = L.W, Hh = L.H, CX = W / 2, CY = Hh / 2;
        var R0 = 80, RY = 150, RM = 121, ORB = { crossover: 272, nod: 352, branch: 352, apart: 414 };
        var Y0 = 2008, Y1 = 2029;
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var motionKey = 'mcu-ui-mv-motion';
        // The map holds still unless spinning was switched on.
        var moving = !reduce && get(motionKey) === 'on';

        function yearOf(t) { var p = parts(t); return p.y + ((p.m || 6) - 1) / 12 + ((p.d || 15) - 1) / 365; }
        function angOfYear(y) { return -90 + 12 + Math.max(0, Math.min(1, (y - Y0) / (Y1 - Y0))) * 336; }
        function polar(r, deg) { var a = deg * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }
        // Like polar, but on the flattened orbits: circles near the ring, ovals out where the worlds are.
        function epolar(r, deg, lay) {
            lay = lay || L;
            var a = deg * Math.PI / 180, k = lay.k, sx = 1, sy = 1;
            if (r >= k[k.length - 1][0]) { sx = k[k.length - 1][1]; sy = k[k.length - 1][2]; }
            else for (var i = 1; i < k.length; i++) {
                if (r <= k[i][0]) {
                    var t = Math.max(0, (r - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
                    sx = k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t; sy = k[i - 1][2] + (k[i][2] - k[i - 1][2]) * t;
                    break;
                }
            }
            return [lay.W / 2 + r * sx * Math.cos(a), lay.H / 2 + r * sy * Math.sin(a)];
        }
        function f1(n) { return Math.round(n * 10) / 10; }
        function node(tag, attrs, parent) {
            var n = document.createElementNS(NS, tag);
            for (var k in attrs) n.setAttribute(k, attrs[k]);
            if (parent) parent.appendChild(n);
            return n;
        }

        /* Where each world sits: by the dates it meets the MCU, pushed apart on its orbit */
        var items = worlds.map(function (o) {
            var w = o.w, pts = [];
            (w.meets || []).forEach(function (m) {
                var t = BY_ID[m[0]];
                if (t) pts.push({ t: t, text: m[1], ang: angOfYear(yearOf(t)) });
            });
            var ang = pts.length ? pts.reduce(function (s, p) { return s + p.ang; }, 0) / pts.length : null;
            return { o: o, w: w, kind: w.kind, multi: !!w.multi, r: ORB[w.kind] || ORB.apart, want: ang, ang: ang, meets: pts, size: w.kind === 'crossover' ? 34 : 29 };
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
        // The orbits are ovals, so two worlds are checked wherever the turning map can take them.
        function closest(A, B) {
            var m = Infinity;
            for (var rr = 0; rr < 360; rr += 12) {
                var pa = epolar(A.r, A.ang + rr, SPREAD), pb = epolar(B.r, B.ang + rr, SPREAD);
                m = Math.min(m, Math.hypot(pa[0] - pb[0], pa[1] - pb[1]));
            }
            return m;
        }
        // Each world past the inner orbit looks for the nearest place where it keeps clear of
        // every world inside it and of its neighbours on its own orbit.
        function clearance(A, ang) {
            var keep = A.ang, worst = 0;
            A.ang = ang;
            items.forEach(function (B) {
                if (B === A || B.r > A.r) return;
                var need = A.size + B.size + (B.r === A.r ? 30 : 46), dd = need - closest(A, B);
                if (dd > 0) worst += dd * dd;
            });
            A.ang = keep;
            return worst;
        }
        for (var round = 0; round < 3; round++) {
            items.slice().sort(function (a, b) { return a.r - b.r; }).forEach(function (A) {
                if (A.r === ORB.crossover) return;
                var home = A.ang, best2 = home, bestC = Infinity;
                for (var dA = -90; dA <= 90; dA += 3) {
                    var c = clearance(A, home + dA) * 4 + dA * dA * 0.05;
                    if (c < bestC) { bestC = c; best2 = home + dA; }
                }
                A.ang = best2;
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
        // Kinds of link to show; none picked means all. Several can be picked at once.
        var filter = {};
        function pickedF(k) { var any = Object.keys(filter).length > 0; return k === 'all' ? !any : !!filter[k]; }
        [['all', 'All worlds'], ['crossover', 'Crossovers'], ['nod', 'Cameos & nods'], ['branch', 'MCU branches'], ['apart', 'No link']].forEach(function (f) {
            if (f[0] !== 'all' && !items.some(function (x) { return x.kind === f[0]; })) return;
            var b = el('button', 'mv-chip ' + f[0], '<i></i>' + f[1]);
            b.type = 'button';
            b.dataset.f = f[0];
            b.setAttribute('aria-pressed', String(pickedF(f[0])));
            b.addEventListener('click', function () {
                if (f[0] === 'all') filter = {};
                else if (filter[f[0]]) delete filter[f[0]];
                else filter[f[0]] = true;
                applyFilter();
            });
            chips.appendChild(b);
        });
        // On a phone the chips are one row that scrolls: the Tab key brings the whole chip into view.
        chips.addEventListener('focusin', function (e) {
            if (e.target.matches(':focus-visible')) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
        bar.appendChild(chips);
        var tools = el('div', 'mv-tools');
        var motionBtn = el('button', 'mv-tool');
        motionBtn.type = 'button';
        function paintMotionBtn() {
            // Off means fully still: no slow turn, no swing to a chosen world, no glide after a drag.
            motionBtn.innerHTML = moving ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Stop spinning' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4"/></svg>Spin';
            motionBtn.title = moving ? 'Hold the map still. You can still drag it round.' : 'Let the map turn slowly. Without it, the map stays put and only turns while you drag it.';
        }
        paintMotionBtn();
        motionBtn.addEventListener('click', function () {
            moving = !moving;
            put(motionKey, moving ? 'on' : 'off');
            if (!moving) { spin = 0; target = null; }
            paintMotionBtn(); kick();
        });
        if (reduce) motionBtn.hidden = true;
        var resetBtn = el('button', 'mv-tool', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/></svg>Reset');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', function () { target = HOME; spin = 0; kick(); });
        resetBtn.title = 'Put the map back where it starts';
        tools.appendChild(motionBtn);
        tools.appendChild(resetBtn);
        if (window.MCU_EXPORT) {
            tools.appendChild(window.MCU_EXPORT.button(function () {
                return { parts: [svg], bg: window.getComputedStyle(document.documentElement).getPropertyValue('--map-bg').trim() || null };
            }, { btnClass: 'mv-tool' }));
        }
        var tl = el('a', 'mv-tool link', 'Timeline view →');
        tl.href = 'multiverse-timeline.html';
        tools.appendChild(tl);
        bar.appendChild(tools);
        wrap.appendChild(bar);

        var body = el('div', 'mv-body');
        var stage = el('div', 'mv-stage');
        var svg = node('svg', { class: 'mv-svg', role: 'group', 'aria-label': 'Map of the Marvel multiverse: the MCU in the middle, ' + items.length + ' other worlds round it' });
        stage.appendChild(svg);
        var hint = text('p', 'mv-hint', 'Drag to turn · tap a world');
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
        for (var i = 0; i < 190; i++) {
            var sx = rnd() * 1120, sy = rnd() * 960, sr = 0.4 + rnd() * rnd() * 1.6;
            var st = node('circle', { cx: f1(sx), cy: f1(sy), r: f1(sr), class: 'mv-star' + (i % 6 === 0 ? ' tw' : '') }, sky);
            st.style.opacity = String(0.25 + rnd() * 0.6);
            if (i % 6 === 0) st.style.animationDelay = (-rnd() * 6).toFixed(2) + 's';
        }
        var neb = node('g', { class: 'mv-nebula', filter: 'url(#mvBlur)' }, svg);
        var nebs = [['var(--u-spider)', -0.29, 0.22, 150], ['var(--u-xmen)', 0.3, -0.24, 170], ['var(--hue-violet)', 0.32, 0.25, 130], ['var(--hue-teal)', -0.32, -0.29, 120]].map(function (n) {
            return { n: n, el: node('circle', { r: n[3], fill: n[0] }, neb) };
        });
        var glow = node('circle', { r: R0 + 90, fill: 'url(#mvCore)', class: 'mv-glow' }, svg);
        var orbits = node('g', { class: 'mv-orbits' }, svg);
        var orbEls = [ORB.crossover, ORB.nod, ORB.apart].map(function (r) { return { r: r, el: node('ellipse', { class: 'mv-orb' }, orbits) }; });
        var moonOrb = node('circle', { r: RM, class: 'mv-orb moons' }, orbits);
        // Puts the parts that don't turn where the current layout wants them.
        function layout(lay) {
            L = lay; W = lay.W; Hh = lay.H; CX = W / 2; CY = Hh / 2;
            svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
            sky.setAttribute('transform', 'translate(' + (W - 1120) / 2 + ' ' + (Hh - 960) / 2 + ')');
            nebs.forEach(function (x) { x.el.setAttribute('cx', f1(CX + x.n[1] * W)); x.el.setAttribute('cy', f1(CY + x.n[2] * Hh)); });
            [glow, moonOrb, gYearRing].forEach(function (c) { c.setAttribute('cx', CX); c.setAttribute('cy', CY); });
            orbEls.forEach(function (o) {
                var p = epolar(o.r, 0), q = epolar(o.r, 90);
                o.el.setAttribute('cx', CX); o.el.setAttribute('cy', CY);
                o.el.setAttribute('rx', f1(p[0] - CX)); o.el.setAttribute('ry', f1(q[1] - CY));
            });
            gCore.setAttribute('transform', 'translate(' + CX + ' ' + CY + ')');
            svg.style.setProperty('--ox', CX + 'px'); svg.style.setProperty('--oy', CY + 'px');
        }

        /* Moving layers, redrawn as the map turns */
        var gYear = node('g', { class: 'mv-years' }, svg);
        var gYearRing = node('circle', { r: RY, class: 'mv-yring' }, gYear);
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
        var moons = (M.center.visits || []).map(function (v) {
            var t = BY_ID[v[0]];
            if (!t) return null;
            var g = node('g', { class: 'mv-moon', tabindex: '0', role: 'button' }, gMoons);
            function moonTip() {
                return '<b>' + esc(v[2] || v[1]) + '</b><small>' + (hush(v[0]) ? '' : esc(v[1]) + '. ') + 'The MCU goes there in ' + esc(t.title) + '.</small>';
            }
            var line = node('line', { class: 'mv-moon-line' }, gMoons);
            gMoons.insertBefore(line, gMoons.firstChild);
            node('circle', { r: 12, class: 'mv-moon-hit' }, g);
            node('circle', { r: 6, class: 'mv-moon-disc' }, g);
            g.addEventListener('click', function () { if (!justDragged) select('mcu'); });
            g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select('mcu'); } });
            g.addEventListener('focus', function () { showTip(g, moonTip()); });
            g.addEventListener('blur', hideTip);
            g.addEventListener('pointerenter', function () { showTip(g, moonTip()); });
            g.addEventListener('pointerleave', hideTip);
            return { g: g, line: line, ang: angOfYear(yearOf(t)), r: RM, v: v, t: t };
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
            var g = node('g', { class: 'mv-world ' + it.kind + (it.multi ? ' multi' : ''), tabindex: '0', role: 'button', 'data-k': it.w.key }, gWorlds);
            g.style.setProperty('--c', it.w.color);
            g.setAttribute('aria-label', it.w.short + ' ' + (it.w.mini || it.w.earth) + ': ' + it.w.name + ', ' + (it.multi ? 'a group of several worlds, ' : '') + KIND[it.kind]);
            node('circle', { r: it.size + 16, class: 'halo' }, g);
            // A group of several worlds is drawn as a cluster: smaller worlds peeking out behind.
            if (it.multi) {
                [[-0.78, -0.66, 0.5], [0.86, -0.5, 0.42], [0.2, 0.98, 0.34]].forEach(function (b) {
                    node('circle', { cx: f1(b[0] * it.size), cy: f1(b[1] * it.size), r: f1(b[2] * it.size), class: 'bub' }, g);
                });
            }
            node('circle', { r: it.size, class: 'disc' }, g);
            node('circle', { r: it.size + 6, class: 'track' }, g);
            var arc = node('circle', { r: it.size + 6, class: 'arc', transform: 'rotate(-90)' }, g);
            var nm = node('text', { class: 'mv-wname', y: 4 }, g);
            nm.textContent = it.w.short + ' ';   // the space keeps the two lines apart when read as one
            var er = node('text', { class: 'mv-wearth', y: it.size + 24 }, g);
            er.textContent = it.w.mini || it.w.earth;
            it.g = g; it.arc = arc; it.len = 2 * Math.PI * (it.size + 6);
            bindWorld(g, it.w.key);
        });
        var gCore = node('g', { class: 'mv-world core', tabindex: '0', role: 'button', 'data-k': 'mcu', 'aria-label': 'The MCU, ' + M.center.earth }, svg);
        node('circle', { r: R0, class: 'disc' }, gCore);
        node('circle', { r: R0 + 8, class: 'track' }, gCore);
        var coreArc = node('circle', { r: R0 + 8, class: 'arc', transform: 'rotate(-90)' }, gCore);
        var coreLen = 2 * Math.PI * (R0 + 8);
        var cn = node('text', { class: 'mv-cname', y: -2 }, gCore); cn.textContent = 'MCU ';
        var ce = node('text', { class: 'mv-cearth', y: 20 }, gCore); ce.textContent = M.center.earth + ' ';
        var cc = node('text', { class: 'mv-ccount', y: 40 }, gCore);
        bindWorld(gCore, 'mcu');

        /* Turning */
        var rot = HOME, target = null, spin = 0, raf = null, hovering = false, dragging = null, last = 0, nodeScale = 1, textK = 1;
        function place() {
            ticks.forEach(function (t) {
                var a = angOfYear(t.y) + rot, p1 = polar(RY - 5, a), p2 = polar(RY + (t.label ? 9 : 5), a);
                t.line.setAttribute('x1', f1(p1[0])); t.line.setAttribute('y1', f1(p1[1]));
                t.line.setAttribute('x2', f1(p2[0])); t.line.setAttribute('y2', f1(p2[1]));
                if (t.label) { var pl = polar(RY + 24, a); t.label.setAttribute('x', f1(pl[0])); t.label.setAttribute('y', f1(pl[1] + 4)); }
            });
            // Larger type (a phone) sits further in, so its ends stay clear of the years.
            var pt = polar(RY - 22 - 28 * Math.min(1, (textK - 1) / 1.2), -90 + rot);
            yTitle.setAttribute('x', f1(pt[0])); yTitle.setAttribute('y', f1(pt[1] + 3.4 * textK));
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
                var p = epolar(it.r, it.ang + rot);
                it.x = p[0]; it.y = p[1];
                it.g.setAttribute('transform', 'translate(' + f1(p[0]) + ' ' + f1(p[1]) + ')' + (nodeScale !== 1 ? ' scale(' + nodeScale + ')' : ''));
            });
            // A year whose label would sit under a world (its circle or its name) is left unlabelled
            // while the world is there; a phone's larger worlds reach in close to the ring.
            ticks.forEach(function (t) {
                if (!t.label) return;
                var lx = +t.label.getAttribute('x'), ly = +t.label.getAttribute('y') - 4, hw = 14 * textK, hh = 8 * textK;
                var under = items.some(function (it) {
                    var rw = Math.max(it.size * nodeScale, (it.nameW || 0) / 2 * nodeScale) + 4, rh = it.size * nodeScale + 4;
                    return Math.abs(lx - it.x) < rw + hw && Math.abs(ly - it.y) < rh + hh;
                });
                if (under !== !!t.hid) { t.hid = under; t.label.style.opacity = under ? '0' : ''; }
            });
            threads.forEach(function (th) {
                // In from the world, round the ring on the world's own lane, then onto the date.
                var it = th.it, aw = it.ang + rot, ap = th.m.ang + rot, rl = it.lane;
                var delta = ((ap - aw) % 360 + 540) % 360 - 180, sg = delta < 0 ? -1 : 1, ad = Math.abs(delta);
                // Leave the world from the edge that faces the middle.
                var cx0 = it.x - CX, cy0 = it.y - CY, cl = Math.hypot(cx0, cy0) || 1, gap = it.size * nodeScale + 4;
                var P0 = [it.x - cx0 / cl * gap, it.y - cy0 / cl * gap], P3 = polar(RY + 3, ap), d;
                function pt(p) { return f1(p[0]) + ' ' + f1(p[1]); }
                if (ad < 7) {
                    d = 'M' + pt(P0) + 'C' + pt(epolar(it.r * 0.72, aw)) + ' ' + pt(polar(RY * 1.3, ap)) + ' ' + pt(P3);
                } else {
                    var e = Math.min(9, ad / 3), Q1 = polar(rl, aw + sg * e), Q2 = polar(rl, ap - sg * e);
                    d = 'M' + pt(P0) + 'C' + pt(epolar(rl + (it.r - it.size - rl) * 0.4, aw)) + ' ' + pt(polar(rl, aw + sg * e * 0.25)) + ' ' + pt(Q1) +
                        'A' + rl + ' ' + rl + ' 0 ' + (ad - 2 * e > 180 ? 1 : 0) + ' ' + (sg > 0 ? 1 : 0) + ' ' + pt(Q2) +
                        'C' + pt(polar(rl, ap - sg * e * 0.25)) + ' ' + pt(polar(RY + 3 + (rl - RY) * 0.45, ap)) + ' ' + pt(P3);
                }
                th.base.setAttribute('d', d); th.flow.setAttribute('d', d);
                th.end.setAttribute('cx', f1(P3[0])); th.end.setAttribute('cy', f1(P3[1]));
            });
        }
        function frame(now) {
            raf = null;
            var raw = last ? Math.min(1000, now - last) : 16, dt = Math.min(64, raw);
            last = now;
            var busy = false;
            if (dragging) busy = true;
            else if (target != null) {
                var d = ((target - rot) % 360 + 540) % 360 - 180;
                if (Math.abs(d) < 0.05) { rot = target; target = null; }
                // Eases in by elapsed time, so a slow or throttled screen still gets there.
                else { rot += d * (1 - Math.exp(-raw / 110)); busy = true; }
            } else if (Math.abs(spin) > 0.002) {
                rot += spin * dt; spin *= Math.pow(0.94, dt / 16); busy = true;
            } else if (moving && !hovering && !document.hidden && onScreen) {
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
            if (moved) { spin = moving ? Math.max(-0.6, Math.min(0.6, dragging.v)) : 0; svg.classList.remove('grabbing'); justDragged = true; setTimeout(function () { justDragged = false; }, 0); }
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
        // While the map is scrolled out of sight, its moving parts rest, so the rest of the page scrolls
        // smoothly. Nobody can see them then, and they carry on as soon as the map is back in view.
        var onScreen = true;
        if (window.IntersectionObserver) {
            new IntersectionObserver(function (es) {
                onScreen = es[es.length - 1].isIntersecting;
                stage.classList.toggle('mv-rest', !onScreen);
                if (onScreen) kick();
            }).observe(stage);
        }

        /* Hover, choose and filter */
        var selected = null;
        function bindWorld(g, key) {
            g.addEventListener('click', function () { if (!justDragged) select(key); });
            g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(key); } });
            g.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch' && !dragging) { lightUp(key); showTip(g, tipFor(key)); } });
            g.addEventListener('pointerleave', function () { lightUp(null); hideTip(); });
            // For the keyboard: a tap leaves the focus behind, and the map would stay dimmed.
            g.addEventListener('focus', function () { if (g.matches(':focus-visible')) lightUp(key); });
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
            chips.querySelectorAll('.mv-chip').forEach(function (b) { b.setAttribute('aria-pressed', String(pickedF(b.dataset.f))); });
            var any = Object.keys(filter).length > 0;
            items.forEach(function (it) {
                var off = any && !filter[it.kind];
                it.g.classList.toggle('off', off);
                it.threads.forEach(function (th) { th.g.classList.toggle('off', off); });
            });
        }

        function statLine(pool) {
            var s = stats(pool), left = hours(s.left, s.approx), f = s.total ? Math.round(s.done / s.total * 100) : 0;
            return '<div class="mv-s-prog"><i style="width:' + f + '%"></i></div>' +
                '<p class="mv-s-stats"><em><b>' + s.done + '</b> of ' + s.total + ' watched</em>' +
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
                if (!reduce && moving) { target = -it.ang; kick(); }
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
                    var why = text('p', '', m[1]);
                    why.dataset.spoil = m[0];
                    tx.appendChild(why);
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
            if (key !== 'mcu') { var a2 = text('a', 'mv-open quiet', 'In the list below ↓'); a2.href = '#w-' + key; links.appendChild(a2); }
            side.appendChild(links);
            paintToggles();
        }

        function paint() {
            var s0 = stats(centerPool), f0 = s0.total ? s0.done / s0.total : 0;
            coreArc.style.strokeDasharray = (f0 * coreLen) + ' ' + coreLen;
            coreArc.style.opacity = f0 ? 1 : 0;
            cc.textContent = s0.done + ' / ' + s0.total;
            gCore.setAttribute('aria-label', 'MCU ' + M.center.earth + ' ' + s0.done + ' / ' + s0.total + ' watched');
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
            moons.forEach(function (m) { m.g.setAttribute('aria-label', (m.v[2] || m.v[1]) + (hush(m.v[0]) ? '' : ': ' + m.v[1]) + ', in ' + m.t.title); });
            threads.forEach(function (th) { th.g.classList.toggle('w', released(th.m.t) && watched(th.m.t.id)); });
            if (selected) {
                var sw = side.querySelector('.mv-s-statwrap');
                if (sw) sw.innerHTML = statLine(selected === 'mcu' ? centerPool : items.filter(function (x) { return x.w.key === selected; })[0].o.pool);
            }
        }

        // Text stays readable when the map is drawn small on a phone.
        function scale() {
            var w = stage.clientWidth || W;
            var lay = w < 600 ? TALL : WIDE;
            if (lay !== L || !svg.getAttribute('viewBox')) layout(lay);
            var k = Math.max(1, Math.min(2.3, W / w * 0.8));
            nodeScale = w < 600 ? 1.35 : 1;
            textK = k;
            svg.style.setProperty('--k', String(k));
            svg.style.setProperty('--kn', String(k / nodeScale));
            // The MCU's own three lines spread out as their type grows, so they don't run together.
            var grow = Math.min(1, (k - 1) / 1.3);
            yTitle.style.letterSpacing = k > 1.3 ? '.04em' : '';
            cn.setAttribute('y', f1(-2 - 14 * grow)); ce.setAttribute('y', f1(20 - 2 * grow)); cc.setAttribute('y', f1(40 + 7 * grow));
            // The width of each world's name, for keeping the year labels clear of it.
            items.forEach(function (it) { try { it.nameW = it.g.querySelector('.mv-wname').getBBox().width; } catch (e) { it.nameW = 0; } });
            place();
        }
        if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(scale); }).observe(stage); else window.addEventListener('resize', scale);
        scale();
        place();
        select('mcu');
        target = null; rot = HOME;
        place();
        kick();
        return { el: wrap, paint: paint, select: select, picked: function () { return selected; } };
    }

    /* ── MCU Connections page ─────────────────────────────── */
    function renderLinks() {
        // Universes to show; none picked means all. Several can be picked at once.
        var filter = (kept && kept.universes) || {};
        keepUi = function () { return { universes: filter }; };
        function pickedU(k) { var any = Object.keys(filter).length > 0; return k === 'all' ? !any : !!filter[k]; }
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
            b.setAttribute('aria-pressed', String(pickedU(c.k)));
            b.addEventListener('click', function () {
                if (c.k === 'all') filter = {};
                else if (filter[c.k]) delete filter[c.k];
                else filter[c.k] = true;
                bar.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', String(pickedU(x.dataset.k))); });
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
            // The rarer "deep" titles (see data-extended.js) stay off this page.
            var pool = EXT.filter(function (t) { return !isDeep(t) && (pickedU('all') || filter[t.universe]); });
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
            sec1.appendChild(text('h2', 'links-h', 'What to watch with each MCU title'));
            sec1.appendChild(text('p', 'links-lead', 'Each MCU title below brings back a character or story from another universe. “Needed” means you will miss who someone is without it; “Linked” is a nod or a shared setting. “Watch after” marks the ones that follow on from the MCU title instead.'));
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
                // A title that came out later picks up from this one, so it goes last and says so.
                var after = function (t) { return sortTime(t) > sortTime(m); };
                targets[id].sort(function (a, b) { return after(a) - after(b) || (a.link === b.link ? 0 : a.link === 'needed' ? -1 : 1) || (sortTime(a) - sortTime(b)); })
                    .forEach(function (t) { list.appendChild(item(t, false, after(t))); });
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

        function item(t, plain, after) {
            var li = el('li', 'link-item');
            li.setAttribute('data-holder', '');
            var main = el('div', 'link-main');
            var top = el('div', 'link-top');
            if (!plain) top.appendChild(text('span', 'badge ' + (t.link === 'needed' ? 'key' : 'link'), t.link === 'needed' ? 'Needed' : 'Linked'));
            if (after) top.appendChild(text('span', 'badge opt', 'Watch after'));
            var ub = text('span', 'badge universe', UNIVERSES[t.universe].label);
            ub.style.setProperty('--u', UNIVERSES[t.universe].color);
            top.appendChild(ub);
            top.appendChild(text('span', 'link-title', t.title));
            top.appendChild(text('span', 'link-year', String(parts(t).y)));
            main.appendChild(top);
            if (t.why) { var wy = text('p', 'link-why', t.why); wy.dataset.spoil = (t.to && t.to.length ? t.to : [t.id]).join(' '); main.appendChild(wy); }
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
            // The chart style sits beside the page title, so the line map below keeps one toolbar.
            var hero = app.querySelector('.hero');
            var top = el('div', 'chart-top');
            if (hero) { seg.classList.add('hero-seg'); hero.appendChild(seg); }
            else top.appendChild(seg);
            top.appendChild(prog);
            app.appendChild(top);
            if (lineWrap) app.appendChild(lineWrap);
            if (simple) app.appendChild(simple.el);
        } else {
            app.appendChild(prog);
        }
        app.appendChild(full);
        full.appendChild(legend);
        // Saves the chart or the steps as they look now (the line map has its own button).
        var dlChart = null;
        if (window.MCU_EXPORT) {
            dlChart = window.MCU_EXPORT.button(function () {
                return mode === 'simple' && simple ? { parts: [simple.el], suffix: 'steps' } : { parts: [legend, grid], suffix: 'chart' };
            });
            if (modes.length > 1) app.querySelector('.chart-top').appendChild(dlChart);
            else app.insertBefore(dlChart, full);
        }
        full.appendChild(text('p', 'chart-hint', 'Scroll sideways to see all ' + C.lanes.length + ' columns.'));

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
            h.style.margin = '0 var(--gr' + i + ') 0 var(--gl' + i + ')';
            h.style.setProperty('--u', l.color);
            h.appendChild(text('b', '', l.label));
            if (l.sub) h.appendChild(text('small', '', l.sub));
            grid.appendChild(h);
        });
        // A chart by phase marks each row with the phases of the MCU titles in it, taken from the
        // titles themselves: a year can end one phase and start the next.
        var PH = window.MCU_PHASES || {};
        // What comes after Secret Wars has no phase number yet; the data names it instead.
        function phName(p) { var l = (PH[p] || {}).label; return l && !/^Phase/.test(l) ? l : 'Phase ' + p; }
        var prevPh = [];
        C.rows.forEach(function (r, i) {
            var lab = text('div', 'row-label', r.label);
            var phs = [];
            if (C.phases) {
                C.nodes.forEach(function (n) {
                    var t = BY_ID[n.id];
                    if (n.row === r.key && t && !t.universe && t.phase && phs.indexOf(t.phase) === -1) phs.push(t.phase);
                });
                phs.sort(function (a, b) { return a - b; });
            }
            var isNew = phs.some(function (p) { return prevPh.indexOf(p) === -1; });
            var sub = [];
            if (isNew) sub.push(phs.length === 1 ? phName(phs[0]) : 'Phase ' + phs.join(' / '));
            // "Announced" goes once everything in the row is out.
            var waiting = C.nodes.some(function (n) { var t = BY_ID[n.id]; return n.row === r.key && t && !released(t); });
            if (r.sub && (!r.soon || waiting)) sub.push(r.sub);
            if (sub.length) lab.appendChild(text('small', '', sub.join(' · ')));
            if (phs.length) {
                lab.classList.add('ph');
                lab.style.setProperty('--pc', 'var(--ph-' + phs[phs.length - 1] + ')');
                if (phs.length > 1) { lab.classList.add('ph2'); lab.style.setProperty('--pc0', 'var(--ph-' + phs[0] + ')'); }
                prevPh = phs;
            }
            lab.style.gridRow = String(i + 2);
            grid.appendChild(lab);
        });

        var cells = {};
        var nodeEl = {};
        var shown = [];
        // The arrows are a picture only, so each card also says in words where it leads and what leads to it.
        var nameOf = {};
        C.nodes.forEach(function (n) { var t = BY_ID[n.id]; if (t) nameOf[n.key || n.id] = n.label || t.title; });
        var EDGE_OUT = { story: 'Continues in', cross: 'Leads into', cameo: 'Nod in', jump: 'Time travel to' };
        var EDGE_IN = { story: 'Follows', cross: 'Comes from', cameo: 'Nod from', jump: 'Time travel from' };
        function linksText(k) {
            var by = {};
            C.edges.forEach(function (e) {
                var w = e[0] === k ? EDGE_OUT[e[2]] + ' ' + nameOf[e[1]] : e[1] === k ? EDGE_IN[e[2]] + ' ' + nameOf[e[0]] : null;
                if (w && nameOf[e[0]] && nameOf[e[1]]) (by[w] = true);
            });
            return Object.keys(by).join('. ');
        }
        C.nodes.forEach(function (n) {
            var t = BY_ID[n.id];
            if (!t) return;
            var ck = n.lane + '|' + n.row;
            var cell = cells[ck];
            if (!cell) {
                cell = cells[ck] = el('div', 'chart-cell');
                cell.style.gridColumn = String(laneIx[n.lane] + 2);
                cell.style.gridRow = String(rowIx[n.row] + 2);
                cell.style.margin = '0 var(--gr' + laneIx[n.lane] + ') 0 var(--gl' + laneIx[n.lane] + ')';
                grid.appendChild(cell);
            }
            var lane = C.lanes[laneIx[n.lane]];
            var essential = t.link === 'needed' || (t.universe === undefined && t.main);
            var card = el('div', 'cnode' + (essential ? ' key' : '') + (released(t) ? '' : ' upcoming'));
            card.setAttribute('data-holder', '');
            if (essential) card.title = t.link === 'needed' ? 'Needed for the MCU' : 'Essential';
            card.style.setProperty('--u', lane.color);
            var tx = el('div', 'cnode-text');
            tx.appendChild(text('b', '', n.label || t.title));
            var kind = (TYPES[t.type] || {}).label;
            var sm = text('small', '', C.dense ? (released(t) ? kind : kind + ' · ' + fmt(t)) : kind + ' · ' + (released(t) ? String(parts(t).y) : fmt(t)));
            // On a chart by phase, each card carries its own phase's colour.
            if (C.phases && !t.universe && t.phase) {
                var pd = el('i', 'ph-dot');
                pd.style.setProperty('--pc', 'var(--ph-' + t.phase + ')');
                pd.title = phName(t.phase);
                sm.insertBefore(pd, sm.firstChild);
                sm.appendChild(text('span', 'sr-only', ', ' + phName(t.phase)));
            }
            tx.appendChild(sm);
            if (n.sub) { var ns = text('span', 'cnode-sub', n.sub); ns.dataset.spoil = n.id; tx.appendChild(ns); }
            if (essential) tx.appendChild(text('span', 'sr-only', t.link === 'needed' ? 'Needed for the MCU.' : 'Essential.'));
            var lt = linksText(n.key || n.id);
            // role: it can't be seen, so while hidden it only goes quiet and is no stop for the Tab key.
            if (lt) { var ls = text('span', 'sr-only', lt + '.'); ls.dataset.spoil = n.id; ls.setAttribute('role', 'note'); tx.appendChild(ls); }
            card.appendChild(tx);
            card.appendChild(watchBtn(t));
            // Room for the arrow between two cards of one cell.
            var above = cell.lastChild && cell.lastChild.dataset.k;
            if (above && C.edges.some(function (e) { return e[0] === above && e[1] === (n.key || n.id); })) card.style.marginTop = '12px';
            card.dataset.k = n.key || n.id;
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
            m.setAttribute('refX', '6'); m.setAttribute('refY', '5');
            m.setAttribute('markerUnits', 'userSpaceOnUse');
            m.setAttribute('markerWidth', '10'); m.setAttribute('markerHeight', '10');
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

        // The links run in the gaps between the columns, like tracks: every upright stretch has a
        // track of its own, a gap is as wide as the tracks in it need, and every link has its own
        // point on a card's side. A link further away crosses the columns between at a height that
        // is free of cards. Same-column links with nothing in between go straight down.
        var nodeCol = {}, linkKeys = C.edges.filter(function (e) { return nodeEl[e[0]] && nodeEl[e[1]]; });
        C.nodes.forEach(function (n) { nodeCol[n.key || n.id] = laneIx[n.lane]; });
        var N = C.lanes.length, BASE = C.dense ? 14 : 16, drawn = '';
        var ARROW = 15, PLAIN = 9;      // room between a card and the first track, with and without arrowheads
        function setGaps(gaps) {
            var sum = 0, cols = '', st = window.getComputedStyle(scroller);
            gaps.forEach(function (w) { sum += w; });
            // Narrower cards, with the button under the title, if that saves the chart from scrolling.
            var room = scroller.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) - sum;
            grid.classList.remove('snug');
            var gs = window.getComputedStyle(grid), each = (room - parseFloat(gs.getPropertyValue('--lab'))) / N;
            grid.classList.toggle('snug', !!C.dense && each >= 103 && each < parseFloat(gs.getPropertyValue('--card-min')));
            for (var i = 0; i < N; i++) {
                var l = i ? gaps[i] / 2 : gaps[0], r = i < N - 1 ? gaps[i + 1] / 2 : gaps[N];
                grid.style.setProperty('--gl' + i, l + 'px');
                grid.style.setProperty('--gr' + i, r + 'px');
                cols += ' calc(max(var(--card-min), (100% - var(--lab) - ' + sum + 'px) / ' + N + ') + ' + (l + r) + 'px)';
            }
            grid.style.gridTemplateColumns = 'var(--lab)' + cols;
            grid.style.minWidth = 'calc(var(--lab) + ' + sum + 'px + ' + N + ' * var(--card-min))';
        }
        function measure() {
            var boxes = {};
            Object.keys(nodeEl).forEach(function (k) {
                var c = nodeEl[k], p = c.parentNode;
                boxes[k] = { x: p.offsetLeft + c.offsetLeft, y: p.offsetTop + c.offsetTop, w: c.offsetWidth, h: c.offsetHeight, col: nodeCol[k] };
            });
            return boxes;
        }
        function signature(boxes) {
            return grid.offsetWidth + '|' + scroller.clientWidth + '|' + Object.keys(boxes).map(function (k) { var b = boxes[k]; return b.x + ',' + b.y + ',' + b.w + ',' + b.h; }).join(';');
        }
        function draw() {
            if (!scroller.clientWidth) return;
            var boxes = measure();
            if (signature(boxes) === drawn) return;
            // Wider gaps make narrower cards, and those can grow taller, so the links are laid out
            // again until every gap has the room its tracks need.
            var pitch = scroller.clientWidth >= 1500 || !C.dense ? 8 : 6, gaps = [], plan;
            for (var i = 0; i <= N; i++) gaps.push(i && i < N ? BASE : BASE / 2);
            for (var pass = 0; pass < 5; pass++) {
                setGaps(gaps);
                boxes = measure();
                plan = route(boxes, pitch);
                var grew = false;
                plan.need.forEach(function (w, g) { if (w > gaps[g]) { gaps[g] = w; grew = true; } });
                if (!grew) break;
            }
            svgEl.setAttribute('width', String(grid.offsetWidth));
            svgEl.setAttribute('height', String(grid.offsetHeight));
            edgeLayer.innerHTML = '';
            var left = [], first = cellAt(boxes);
            for (i = 0; i <= N; i++) left.push(i ? first[i - 1].x + first[i - 1].w : first[0].x - gaps[0]);
            plan.links.forEach(function (l) { addPath(square(l.points(function (s) {
                var p = plan.pads[s.g], k = plan.count[s.g];
                return Math.round(left[s.g] + p[0] + (gaps[s.g] - p[0] - p[1] - (k - 1) * pitch) / 2) + s.track * pitch;
            }), 5), l.e, nodeEl[l.e[0]]); });
            full.classList.toggle('scrolls', scroller.scrollWidth > scroller.clientWidth + 1);
            // On paper the chart keeps this size, so the links still meet their cards.
            grid.style.setProperty('--print-w', grid.offsetWidth + 'px');
            full.style.setProperty('--print-h', grid.offsetHeight + 'px');
            grid.style.setProperty('--print-cols', window.getComputedStyle(grid).gridTemplateColumns);
            drawn = signature(boxes);
            drawnSize = size();
            aim();
        }
        // The sideways place someone scrolled to, as a column and how far into it, so it is the same
        // place after the phone is turned. Until then the chart opens where its first titles are.
        // Loading the page again, or coming Back to it, opens the chart where it was too.
        var spot = (kept && kept.spot) || null, rest = -9, drawnSize = '';
        var PLACE = 'mcu-ui-place' + window.location.pathname + '#full';
        try {
            var nav = window.performance.getEntriesByType('navigation')[0];
            if (!spot && nav && nav.type !== 'navigate') spot = JSON.parse(window.sessionStorage.getItem(PLACE));
        } catch (e) { spot = null; }
        if (!Array.isArray(spot) || !(spot[0] >= 0 && spot[0] <= N) || !isFinite(spot[1])) spot = null;
        window.addEventListener('pagehide', function () {
            try {
                if (spot) window.sessionStorage.setItem(PLACE, JSON.stringify(spot));
                else window.sessionStorage.removeItem(PLACE);
            } catch (e) { /* it opens at its start */ }
        });
        function size() { return scroller.clientWidth + '|' + grid.offsetWidth; }
        function columnEdges() {
            var x = [0];
            grid.querySelectorAll('.lane-head').forEach(function (h) { x.push(h.offsetLeft); });
            x.push(grid.offsetWidth);
            return x;
        }
        function aim() {
            var x = columnEdges(), to = 0;
            if (spot) to = x[spot[0]] + spot[1] * (x[spot[0] + 1] - x[spot[0]]);
            else {
                var first = C.nodes.filter(function (n) { return n.row === C.rows[0].key && nodeEl[n.key || n.id]; }).map(function (n) { return nodeEl[n.key || n.id].parentNode; });
                if (first.length && !first.some(function (c) { return c.offsetLeft + c.offsetWidth <= scroller.clientWidth; })) to = first[0].offsetLeft - (scroller.clientWidth - first[0].offsetWidth) / 2;
            }
            if (Math.abs(scroller.scrollLeft - to) > 1) scroller.scrollLeft = to;
            rest = scroller.scrollLeft;
        }
        scroller.addEventListener('scroll', function () {
            var at = scroller.scrollLeft;
            // Not when the chart moved by itself, here or because a wider frame pushed it to its end.
            if (!scroller.clientWidth || Math.abs(at - rest) <= 1 || (size() !== drawnSize && at >= scroller.scrollWidth - scroller.clientWidth - 1)) return;
            rest = -9;
            var x = columnEdges(), i = 0;
            while (i < x.length - 2 && x[i + 1] <= at) i++;
            spot = [i, Math.max(0, at - x[i]) / (x[i + 1] - x[i])];
        }, { passive: true });
        // Any one card of each column: they share their left edge and their width.
        function cellAt(boxes) {
            var out = [];
            Object.keys(boxes).forEach(function (k) { out[boxes[k].col] = boxes[k]; });
            for (var i = 0; i < N; i++) if (!out[i]) { var h = grid.querySelectorAll('.lane-head')[i]; out[i] = { x: h.offsetLeft, w: h.offsetWidth }; }
            return out;
        }

        function route(boxes, pitch) {
            var cols = [], g, links = [], sides = {}, segs = [], level = [];
            for (g = 0; g < N; g++) cols.push([]);
            for (g = 0; g <= N; g++) segs.push([]);
            Object.keys(boxes).forEach(function (k) { var c = boxes[k]; cols[c.col].push({ k: k, y1: c.y, y2: c.y + c.h, no: [c.y - 3, c.y + c.h + 3] }); });
            var top = Math.min.apply(null, Object.keys(boxes).map(function (k) { return boxes[k].y; })) - 6;
            function mid(c) { return c.y + c.h / 2; }
            function under(a, b, col) { return cols[col].some(function (c) { return c.y1 < b && a < c.y2; }); }
            linkKeys.forEach(function (e) {
                var a = boxes[e[0]], b = boxes[e[1]];
                var l = { e: e, a: a, b: b, segs: [], y: null };
                if (a.col === b.col) {
                    if (b.y > a.y && !under(a.y + a.h, b.y, a.col)) {
                        l.points = function () { var x = a.x + a.w / 2; return [[x, a.y + a.h - 2], [x, b.y - 4]]; };
                        // No other link may run across this arrowhead.
                        cols[a.col].push({ y1: b.y, y2: b.y, no: [b.y - 14, b.y] });
                    } else l.same = true;
                } else {
                    l.dir = b.col > a.col ? 1 : -1;
                    l.ga = l.dir > 0 ? a.col + 1 : a.col;
                    l.gb = l.dir > 0 ? b.col : b.col + 1;
                    l.drop = e[3] === 'v' && mid(b) > a.y + a.h + 8 && !under(a.y + a.h, mid(b) + 8, a.col);
                }
                links.push(l);
            });
            var free = links.filter(function (l) { return !l.points; });

            // How many upright stretches a new one would run beside, at most.
            function depth(gap, y1, y2, own) {
                var lo = Math.min(y1, y2) - 4, hi = Math.max(y1, y2) + 4, near = [], most = 0;
                segs[gap].forEach(function (s) { if (s.l !== own && s.lo < hi && s.hi > lo) near.push(s); });
                near.forEach(function (s) {
                    var at = Math.max(s.lo, lo), n = 0;
                    near.forEach(function (t) { if (t.lo <= at && t.hi >= at) n++; });
                    if (n > most) most = n;
                });
                return most;
            }
            function clearSegs(l) { l.segs.forEach(function (s) { segs[s.g].splice(segs[s.g].indexOf(s), 1); }); l.segs = []; }
            // An upright stretch, with the side of the gap each of its two ends comes from.
            function addSeg(l, gap, y1, s1, y2, s2) {
                var s = { l: l, g: gap, lo: Math.min(y1, y2), hi: Math.max(y1, y2), ends: [[y1, s1], [y2, s2]], track: 0 };
                l.segs.push(s);
                segs[gap].push(s);
            }

            // A link that goes round cards of its own column takes the emptier side.
            var round = free.filter(function (l) { return l.same; });
            round.sort(function (p, q) { return Math.abs(mid(p.b) - mid(p.a)) - Math.abs(mid(q.b) - mid(q.a)); });
            [0, 1].forEach(function () {
                free.forEach(function (l) { if (!l.same && !l.drop && Math.abs(l.a.col - l.b.col) === 1 && !l.segs.length) addSeg(l, l.ga, mid(l.a), 0, mid(l.b), 0); });
                round.forEach(function (l) {
                    clearSegs(l);
                    var y1 = mid(l.a), y2 = mid(l.b), c = l.a.col;
                    l.side = depth(c, y1, y2, l) + (c ? 0 : -0.5) <= depth(c + 1, y1, y2, l) + (c < N - 1 ? 0 : -0.5) ? 'L' : 'R';
                    addSeg(l, l.side === 'L' ? c : c + 1, y1, 0, y2, 0);
                });
            });
            free.forEach(function (l) {
                l.sa = l.same ? l.side : l.dir > 0 ? 'R' : 'L';
                l.sb = l.same ? l.side : l.dir > 0 ? 'L' : 'R';
                if (!l.drop) (sides[l.e[0] + l.sa] = sides[l.e[0] + l.sa] || []).push({ l: l, end: 'a' });
                (sides[l.e[1] + l.sb] = sides[l.e[1] + l.sb] || []).push({ l: l, end: 'b' });
            });

            // Where on a card's side each link starts or ends. Links that go up sit above those
            // that go down, in the order that keeps them from crossing right beside the card.
            function rank(p, c) {
                var l = p.l, other = p.end === 'a' ? l.b : l.a, ty = l.y == null ? mid(other) : l.y, d;
                if (l.y != null && Math.abs(ty - (p.end === 'a' ? l.ya : l.yb)) < 1) ty = mid(c);
                d = ty - mid(c);
                if (Math.abs(d) < 7) return [2, d];
                if (d < 0) return l.same ? [0, -ty] : [1, ty];
                return l.same ? [4, -ty] : [3, ty];
            }
            function ports() {
                Object.keys(sides).forEach(function (k) {
                    var list = sides[k], c = boxes[k.slice(0, -1)], n = list.length;
                    list.forEach(function (p) { p.r = rank(p, c); });
                    list.sort(function (p, q) { return p.r[0] - q.r[0] || p.r[1] - q.r[1]; });
                    var step = n > 1 ? Math.min(12, (c.h - 16) / (n - 1)) : 0;
                    list.forEach(function (p, i) { p.y = Math.round(mid(c) + (i - (n - 1) / 2) * step); });
                    list.fixed = false;
                });
                // Two cards nearly level: move one side's points, so the link runs straight across.
                free.forEach(function (l) {
                    if (l.same || l.drop) return;
                    var A = sides[l.e[0] + l.sa], B = sides[l.e[1] + l.sb], ya = at(A, l), yb = at(B, l);
                    if (Math.abs(l.a.col - l.b.col) > 1 && !open(l, ya) && !open(l, yb)) return;
                    if (!shift(A, l.a, yb - ya, ya === yb) && !shift(B, l.b, ya - yb, ya === yb)) return;
                    A.fixed = B.fixed = true;
                });
                free.forEach(function (l) { l.ya = l.drop ? null : at(sides[l.e[0] + l.sa], l); l.yb = at(sides[l.e[1] + l.sb], l); });
            }
            function at(list, l) { return list.filter(function (p) { return p.l === l; })[0].y; }
            function shift(list, c, by, done) {
                if (done) return true;
                if (list.fixed || (list.length > 1 && Math.abs(by) > 12)) return false;
                if (list.some(function (p) { return p.y + by < c.y + 8 || p.y + by > c.y + c.h - 8; })) return false;
                list.forEach(function (p) { p.y += by; });
                return true;
            }
            // Is this height free of cards in all the columns between the two?
            function open(l, y, more) {
                more = more || 0;
                for (var c = Math.min(l.ga, l.gb); c < Math.max(l.ga, l.gb); c++) {
                    if (cols[c].some(function (r) { return y > r.no[0] - more && y < r.no[1] + more; })) return false;
                }
                return true;
            }
            function taken(l, y, lo, hi) {
                return level.some(function (h) { return h.l !== l && Math.abs(h.y - y) < 6 && Math.max(h.lo, lo) < Math.min(h.hi, hi); });
            }
            function place(l) {
                clearSegs(l);
                level = level.filter(function (h) { return h.l !== l; });
                var ya = l.ya, yb = l.yb, R = l.dir > 0;
                if (l.same) { addSeg(l, l.side === 'L' ? l.a.col : l.a.col + 1, ya, l.side === 'L' ? 1 : 0, yb, l.side === 'L' ? 1 : 0); return; }
                var lo = Math.min(l.ga, l.gb), hi = Math.max(l.ga, l.gb);
                if (l.drop) { level.push({ l: l, y: yb, lo: Math.min(lo, l.a.col + 0.5), hi: Math.max(hi, l.a.col + 0.5) }); return; }
                if (lo === hi) { if (ya !== yb) addSeg(l, l.ga, ya, R ? 0 : 1, yb, R ? 1 : 0); return; }
                var ys = [ya, yb], best = null, low = Infinity;
                for (var c = lo; c < hi; c++) cols[c].forEach(function (r) { [0, 6, 13, 20].forEach(function (m) { ys.push(r.no[0] - m, r.no[1] + m); }); });
                level.forEach(function (h) { ys.push(h.y - 7, h.y + 7); });
                ys.forEach(function (y) {
                    if (y < top || !open(l, y)) return;
                    var da = Math.abs(y - ya), db = Math.abs(y - yb), cost = (da + db) * 0.05;
                    if (cost >= low) return;
                    if (taken(l, y, lo, hi)) cost += 1000;
                    if (!open(l, y, 5)) cost += 14;
                    if (da) cost += 8 + depth(l.ga, ya, y, l) * 9 + (da < 10 ? 60 : 0);
                    if (db) cost += 8 + depth(l.gb, y, yb, l) * 9 + (db < 10 ? 60 : 0);
                    if (cost < low) { low = cost; best = y; }
                });
                l.y = best == null ? ya : best;
                level.push({ l: l, y: l.y, lo: lo, hi: hi });
                if (l.y !== ya) addSeg(l, l.ga, ya, R ? 0 : 1, l.y, R ? 1 : 0);
                if (l.y !== yb) addSeg(l, l.gb, l.y, R ? 0 : 1, yb, R ? 1 : 0);
            }
            free.sort(function (p, q) { return (p.drop ? 0 : 1) - (q.drop ? 0 : 1) || Math.abs(p.a.col - p.b.col) - Math.abs(q.a.col - q.b.col); });
            ports();
            for (var t = 0; t < 3; t++) { if (t === 2) ports(); free.forEach(place); }
            free.forEach(place);

            // The tracks of a gap, left to right, in the order with the fewest crossings.
            var need = [], pads = [], count = [];
            segs.forEach(function (list, gap) {
                var pad = [PLAIN, PLAIN];
                free.forEach(function (l) { if (l.sb === 'R' && l.b.col === gap - 1) pad[0] = ARROW; if (l.sb === 'L' && l.b.col === gap) pad[1] = ARROW; });
                if (!gap) pad[0] = 7;
                if (gap === N) pad[1] = 7;
                count[gap] = order(list);
                pads[gap] = pad;
                need[gap] = Math.max(gap && gap < N ? BASE : BASE / 2, count[gap] ? pad[0] + pad[1] + (count[gap] - 1) * pitch : pad[0] + pad[1] > 2 * PLAIN ? 22 : 0);
            });
            free.forEach(function (l) {
                var a = l.a, b = l.b, ex = l.sb === 'L' ? b.x - 4 : b.x + b.w + 4, sx = l.sa === 'L' ? a.x + 2 : a.x + a.w - 2;
                l.points = function (xOf) {
                    if (l.drop) return [[a.x + a.w / 2, a.y + a.h - 2], [a.x + a.w / 2, l.yb], [ex, l.yb]];
                    var pts = [[sx, l.ya]];
                    l.segs.forEach(function (s) { var x = xOf(s); pts.push([x, s.ends[0][0]], [x, s.ends[1][0]]); });
                    pts.push([ex, l.yb]);
                    return pts;
                };
            });
            return { links: links, need: need, pads: pads, count: count };
        }
        // Puts the upright stretches of one gap on tracks and returns how many tracks it took.
        function order(list) {
            var n = list.length, i, j, W = [], near = [], ord = [];
            if (!n) return 0;
            // What it costs to have s left of t: every crossing, and far more if two would lie on one line.
            function cost(s, t) {
                var c = 0;
                t.ends.forEach(function (e) { if (!e[1] && e[0] > s.lo - 4 && e[0] < s.hi + 4) c++; });
                s.ends.forEach(function (e) {
                    if (e[1] && e[0] > t.lo - 4 && e[0] < t.hi + 4) c++;
                    t.ends.forEach(function (f) { if (e[1] && !f[1] && Math.abs(e[0] - f[0]) < 5) c += 50; });
                });
                return c;
            }
            list.sort(function (p, q) { return p.ends[0][1] + p.ends[1][1] - q.ends[0][1] - q.ends[1][1] || (p.hi - p.lo) - (q.hi - q.lo); });
            for (i = 0; i < n; i++) {
                W.push([]); near.push([]); ord.push(i);
                for (j = 0; j < n; j++) { W[i].push(i === j ? 0 : cost(list[i], list[j])); near[i].push(i !== j && list[i].lo < list[j].hi + 7 && list[j].lo < list[i].hi + 7); }
            }
            var tr = [];
            function total() {
                var c = 0, most = 0;
                for (var p = 0; p < n; p++) {
                    var s = ord[p], k = 0;
                    for (var q = 0; q < p; q++) { var o = ord[q]; c += W[o][s]; if (near[o][s] && tr[o] >= k) k = tr[o] + 1; }
                    tr[s] = k;
                    if (k > most) most = k;
                }
                return c + most * 2;
            }
            var low = total(), better = true;
            for (var round = 0; round < 6 && better; round++) {
                better = false;
                for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
                    if (i === j) continue;
                    var m = ord.splice(i, 1)[0];
                    ord.splice(j, 0, m);
                    var now = total();
                    if (now < low) { low = now; better = true; } else { ord.splice(j, 1); ord.splice(i, 0, m); }
                }
            }
            total();
            var last = Math.max.apply(null, tr);
            // One that only serves the right-hand cards moves over to them where there is room.
            for (i = n - 1; i >= 0; i--) {
                var s = ord[i], max = last;
                for (j = i + 1; j < n; j++) if (near[s][ord[j]]) max = Math.min(max, tr[ord[j]] - 1);
                if (list[s].ends[0][1] && list[s].ends[1][1]) tr[s] = max;
            }
            list.forEach(function (x, k) { x.track = tr[k]; });
            return last + 1;
        }
        // Straight pieces joined with rounded corners.
        function square(pts, r) {
            pts = pts.filter(function (p, i) { return !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]; });
            var d = 'M' + pts[0][0] + ' ' + pts[0][1];
            for (var i = 1; i < pts.length - 1; i++) {
                var p = pts[i - 1], c = pts[i], q = pts[i + 1];
                var l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]), k = Math.min(r, l1 / 2, l2 / 2);
                d += ' L' + (c[0] + (p[0] - c[0]) * k / l1) + ' ' + (c[1] + (p[1] - c[1]) * k / l1) +
                    ' Q' + c[0] + ' ' + c[1] + ' ' + (c[0] + (q[0] - c[0]) * k / l2) + ' ' + (c[1] + (q[1] - c[1]) * k / l2);
            }
            var z = pts[pts.length - 1];
            return d + ' L' + z[0] + ' ' + z[1];
        }
        function addPath(d, e, from) {
            var p = document.createElementNS(NS, 'path');
            p.setAttribute('d', d);
            p.setAttribute('class', 'edge ' + e[2]);
            p.setAttribute('marker-end', 'url(#arrow-' + e[2] + ')');
            if (e[2] === 'story') p.style.setProperty('--u', from.style.getPropertyValue('--u'));
            edgeLayer.appendChild(p);
            return p;
        }
        var raf;
        function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
        keepUi = function () { return { spot: spot }; };
        // A sheet of paper has no sideways scrolling: a very wide chart is drawn narrower for it.
        window.addEventListener('beforeprint', function () {
            if (!C.dense || grid.offsetWidth <= 1360) return;
            scroller.style.cssText = 'width:1366px;margin:0;padding:0 20px';
            draw();
        });
        window.addEventListener('afterprint', function () { scroller.style.cssText = ''; draw(); if (scroller.clientWidth) aim(); });
        window.addEventListener('resize', schedule);
        window.addEventListener('load', schedule);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        // The cards too: one can change height without its row or the chart changing size.
        if (window.ResizeObserver) {
            var watch = new ResizeObserver(schedule);
            watch.observe(scroller);
            Object.keys(nodeEl).forEach(function (k) { watch.observe(nodeEl[k]); });
        }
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
            if (save) put(modeKey, m);
            if (simple) simple.el.hidden = m !== 'simple';
            if (lineWrap) {
                lineWrap.hidden = m !== 'line';
                // The line map is drawn the first time it shows, once it has a width to fit.
                if (m === 'line' && !lineApi) lineApi = window.MCULines.mount(lineWrap, lineSpec, { key: LINE_OF[name] });
            }
            full.hidden = m !== 'full';
            prog.hidden = m === 'line';
            if (dlChart) dlChart.hidden = m === 'line';
            app.querySelectorAll('.seg[aria-label="Chart style"] [data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
            if (m === 'full') { schedule(); if (drawnSize && drawnSize === size()) aim(); }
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
                var sm = text('small', '', (released(t) ? String(parts(t).y) : fmt(t)) + (st.sub ? ' · ' : ''));
                if (st.sub) { var ss = text('span', '', st.sub); ss.dataset.spoil = st.id; sm.appendChild(ss); }
                tx.appendChild(sm);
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
