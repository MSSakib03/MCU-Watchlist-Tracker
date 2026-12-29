/*
 * MCU Watchlist Tracker — line maps: a timeline drawn as a main line with branches, jumps,
 * crossovers and parallel lines, like a transit map. Data: MCU_LINES in data-lines.js.
 *
 * A page can declare <main id="app" data-view="lines" data-lines="multiverse">, and this
 * file draws that map into it. extras.js also calls MCULines.mount() for the Line view of the
 * chart pages.
 *
 *   MCULines.mount(container, spec, { key })  draws spec into container and returns
 *   { shown(): titles on the map now }. key names the saved choices (localStorage
 *   `mcu-ui-lines-<key>-<name>`).
 *
 * The map is laid out on two axes: along the time axis every stop gets its own slot, in order
 * (release date or story order), with a little extra room where the year or era changes; across
 * it, each line gets a lane: the main line in the middle, the others above and below it in the
 * order the data gives. "Map" runs time left to right with the names on slants; "List" runs
 * time down the page with the names in a column, which suits phones. In List, lines that never
 * overlap in time share a lane.
 * Changing what is shown moves every stop to its new place in a short animation.
 * Watched marks use the trackers' keys (`mcu-global-<id>-wt`); a change is announced with a
 * `mcu-watched` event on window so other parts of the page can follow.
 */
(function () {
    'use strict';
    var MCU = window.MCU_TITLES || [];
    var EXT = window.MCU_EXTENDED || [];
    var ERAS = window.MCU_ERAS || {};
    var PHASES = window.MCU_PHASES || {};
    var TYPES = window.MCU_TYPES || {};
    var RT = window.MCU_RUNTIME || {};
    var BY_ID = {};
    MCU.forEach(function (t) { BY_ID[t.id] = t; });
    EXT.forEach(function (t) { BY_ID[t.id] = t; });
    var NS = 'http://www.w3.org/2000/svg';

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
    function get(k) { if (!memory) { try { return window.localStorage.getItem(k); } catch (e) { useMemory(); } } return memory[k] == null ? null : memory[k]; }
    function put(k, v) {
        if (!memory) { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); return; } catch (e) { useMemory(); } }
        if (v == null) delete memory[k]; else memory[k] = v;
    }
    function watched(id) { return get('mcu-global-' + id + '-wt') === 'true'; }
    // As on the Watchlist: a change clears episode ticks, and watching clears "skip".
    function setWatched(id, on) {
        put('mcu-global-' + id + '-wt', on ? 'true' : null);
        put('mcu-global-' + id + '-ep', null);
        if (on) put('mcu-global-' + id + '-sk', null);
        if (window.MCU_SITE && MCU_SITE.journal) MCU_SITE.journal.onWatch(id, on);
        try { window.dispatchEvent(new CustomEvent('mcu-watched', { detail: { id: id, on: on } })); } catch (e) { /* old browser */ }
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
    function runtime(t) {
        var v = RT[t.id]; if (v == null) return '';
        var approx = String(v).charAt(0) === '~', min = Number(String(v).replace('~', '')) || 0;
        if (!min) return '';
        var h = Math.floor(min / 60), m = min % 60;
        var s = min >= 1200 ? Math.round(min / 60) + 'h' : (h ? h + 'h' + (m ? ' ' + m + 'm' : '') : m + 'm');
        return (approx ? '~' : '') + s;
    }

    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
    var LIST_TEXT_W = 560;   // the most room the List view gives a row's text and button
    function f1(n) { return Math.round(n * 10) / 10; }
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Text width, for fitting names. Measured once per font with a canvas.
    // Results are kept, since the same names are measured again on every layout and paint.
    var ctx = null, widths = {}, nWidths = 0;
    function textW(s, font) {
        var k = font + '|' + s, w = widths[k];
        if (w != null) return w;
        if (!ctx) { try { ctx = document.createElement('canvas').getContext('2d'); } catch (e) { ctx = null; } }
        if (!ctx) return s.length * 6.4;
        ctx.font = font;
        w = ctx.measureText(s).width;
        if (++nWidths > 20000) { widths = {}; nWidths = 0; }
        widths[k] = w;
        return w;
    }
    // A font that loads later measures differently, so the kept widths start again then.
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { widths = {}; nWidths = 0; });
    // ls: letter spacing in px per character, for text that CSS spaces out.
    function fit(s, max, font, ls) {
        ls = ls || 0;
        function w(x) { return textW(x, font) + ls * x.length; }
        if (w(s) <= max) return s;
        var lo = 0, hi = s.length;
        while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (w(s.slice(0, mid) + '…') <= max) lo = mid; else hi = mid - 1; }
        return lo ? s.slice(0, lo).replace(/[\s,:·–-]+$/, '') + '…' : '';
    }

    // Text on up to n lines, broken between words; only the last line is ever cut.
    function wrapN(s, max, font, n, ls) {
        ls = ls || 0;
        function w(x) { return textW(x, font) + ls * x.length; }
        var lines = [], rest = s;
        while (rest && lines.length < n - 1 && w(rest) > max) {
            var words = rest.split(' '), line = '';
            for (var i = 0; i < words.length; i++) {
                var next = line ? line + ' ' + words[i] : words[i];
                if (w(next) > max) break;
                line = next;
            }
            if (!line) break;
            lines.push(line);
            rest = rest.slice(line.length).replace(/^\s+/, '');
        }
        if (rest) lines.push(fit(rest, max, font, ls));
        return lines;
    }

    /* ── Reading a spec ─────────────────────────────────────── */
    function titlesFor(src) {
        var out = [];
        src.forEach(function (k) {
            if (k === 'mcu') out = out.concat(MCU.filter(function (t) { return t.era !== 'alt' && t.type !== 'defenders'; }));
            else if (k === 'mcu:alt') out = out.concat(MCU.filter(function (t) { return t.era === 'alt'; }));
            else if (k === 'mcu:defenders') out = out.concat(MCU.filter(function (t) { return t.type === 'defenders'; }));
            else if (k === 'mcu:main') out = out.concat(MCU.filter(function (t) { return t.main; }));
            else {
                var p = k.split(':');
                out = out.concat(EXT.filter(function (t) { return t.universe === p[0] && t.group === p[1]; }));
            }
        });
        return out;
    }

    function readSpec(spec) {
        var byKey = {}, lines = [];
        spec.lines.forEach(function (def, li) {
            var not = def.not || [];
            var list = titlesFor(def.src || []).filter(function (t) { return not.indexOf(t.id) === -1; })
                .map(function (t) { return { id: t.id }; });
            (def.ids || []).forEach(function (s) { list.push(typeof s === 'string' ? { id: s } : s); });
            var stops = [];
            list.forEach(function (s) {
                var t = BY_ID[s.id];
                if (!t) return;
                var key = s.key || s.id;
                if (byKey[key]) key = key + '@' + def.key;
                if (byKey[key]) return;
                var at = s.at != null ? s.at : spec.axis === 'release' ? sortTime(t) : (t.chrono || 0);
                var st = { key: key, id: s.id, t: t, line: null, at: at, label: s.label || t.title, tick: s.tick || null };
                byKey[key] = st;
                stops.push(st);
            });
            stops.sort(function (a, b) { return a.at - b.at || sortTime(a.t) - sortTime(b.t); });
            var line = { def: def, key: def.key, ix: li, side: def.side || 0, stops: stops };
            stops.forEach(function (s) { s.line = line; });
            lines.push(line);
        });
        var groupOf = {};
        (spec.groups || []).forEach(function (g) { g.lines.forEach(function (k) { groupOf[k] = g.key; }); });
        return { spec: spec, lines: lines, byKey: byKey, groupOf: groupOf };
    }

    // What is on the map for the chooser and the Essential switch.
    function visible(model, on, essential) {
        var spec = model.spec;
        var lines = model.lines.filter(function (l) { var g = model.groupOf[l.key]; return !g || on[g]; });
        var lineOn = {};
        lines.forEach(function (l) { lineOn[l.key] = true; });
        function there(k) { var s = model.byKey[k]; return s && lineOn[s.line.key]; }
        var anchors = {};
        (spec.events || []).forEach(function (e) { if (there(e[0]) && there(e[1])) { anchors[e[0]] = anchors[e[1]] = true; } });
        lines.forEach(function (l) {
            var d = l.def;
            if (d.fork && d.fork.from && d.fork.from !== 'auto' && there(d.fork.from)) anchors[d.fork.from] = true;
            if (d.end && d.end.merge && there(d.end.merge)) anchors[d.end.merge] = true;
        });
        var keep = {};
        var vis = lines.map(function (l) {
            var stops = l.stops.filter(function (s) {
                return !(l.def.filter && essential) || s.t.main || anchors[s.key];
            });
            stops.forEach(function (s) { keep[s.key] = true; });
            return { line: l, def: l.def, key: l.key, side: l.side, ix: l.ix, stops: stops };
        }).filter(function (v) { return v.stops.length; });
        var main = vis.filter(function (v) { return v.side === 0; })[0] || vis[0];
        var byLine = {};
        vis.forEach(function (v) { byLine[v.key] = v; });
        // Forks and merges, settled against what is shown.
        vis.forEach(function (v) {
            var d = v.def, first = v.stops[0], last = v.stops[v.stops.length - 1];
            v.fork = null; v.merge = null; v.stop = null; v.origin = null;
            if (d.fork) {
                var from = d.fork.from !== 'auto' && keep[d.fork.from] ? model.byKey[d.fork.from] : null;
                if (!from && main && main !== v) {
                    var cand = main.stops.filter(function (s) { return s.at <= first.at; });
                    from = cand.length ? cand[cand.length - 1] : null;
                }
                if (from) v.fork = { from: from, label: d.fork.label, auto: d.fork.from === 'auto' };
                else v.origin = d.fork.label || d.name;
            } else if (d.origin) v.origin = d.origin;
            if (d.end && d.end.merge) {
                if (keep[d.end.merge]) v.merge = { to: model.byKey[d.end.merge], label: d.end.label };
                else v.stop = d.end.label;
            } else if (d.end && d.end.stop) v.stop = d.end.stop;
            v.open = !v.merge && !v.stop;
            v.last = last;
        });
        var events = (spec.events || []).filter(function (e) { return keep[e[0]] && keep[e[1]]; })
            .map(function (e) { return { from: model.byKey[e[0]], to: model.byKey[e[1]], kind: e[2], label: e[3] }; });
        return { lines: vis, byLine: byLine, main: main, events: events, keep: keep };
    }

    /* ── Layout ─────────────────────────────────────────────── */
    function tickOf(spec, s) {
        if (s.tick) return s.tick;
        if (spec.axis === 'release') return String(parts(s.t).y);
        if (spec.tick === 'era') { var e = ERAS[s.t.era]; return e ? e.title : ''; }
        return String(Math.floor(s.at));
    }

    function layout(spec, vis, o) {
        var all = [];
        vis.lines.forEach(function (v) { all = all.concat(v.stops); });
        all.sort(function (a, b) { return a.at - b.at || a.line.ix - b.line.ix || sortTime(a.t) - sortTime(b.t); });
        var rank = {}, a = {}, ticks = [], cur = null, pos = o.padA, need = 0;
        all.forEach(function (s, i) {
            var tk = tickOf(spec, s);
            // Extra room around a stop whose name had nowhere to go on the last try.
            var gr = (o.grow && o.grow[s.key]) || 0;
            var pre = o.h ? gr * o.sp * 0.5 : (gr.pre || 0), post = o.h ? gr * o.sp * 0.5 : (gr.post || 0);
            if (i || !o.h) pos += pre;
            if (tk !== cur) {
                // A worded label ("Near future") gets a column wide enough to be read whole.
                if (i && need > 0) {
                    var t0 = ticks[ticks.length - 1], room0 = pos - o.sp * 0.5 - t0.a + o.tickGap - 17;
                    if (room0 < need) pos += need - room0;
                }
                if (i) pos += o.tickGap;
                // In the List the room a taller first row needs goes between the heading and the row.
                ticks.push({ label: tk, a: pos - o.sp * 0.5 - (o.h ? 0 : pre - ((gr.head || 1) - 1) * 13), i: i });
                need = o.h && tk && !/^\d+$/.test(tk) ? Math.ceil(textW(tk, '700 11px "DM Sans", system-ui') + 0.44 * tk.length) + 4 : 0;
                cur = tk;
            }
            rank[s.key] = i;
            a[s.key] = pos;
            pos += o.sp + post;
        });
        var endA = pos - o.sp * 0.5;
        ticks.forEach(function (t, i) { t.end = i + 1 < ticks.length ? ticks[i + 1].a - o.tickGap : endA; });

        // Lanes. Each side fills outwards from the main line in the data's order.
        var track = {};
        var used = { '-1': [], '1': [] };
        function span(v) {
            var lo = rank[v.stops[0].key], hi = rank[v.last.key];
            if (v.fork) lo = Math.min(lo, rank[v.fork.from.key]);
            if (v.merge) hi = Math.max(hi, rank[v.merge.to.key]);
            if (v.origin) lo -= 3;
            return [lo - 1, hi + (v.open ? 2 : 1)];
        }
        vis.lines.forEach(function (v) {
            if (v.side === 0) { track[v.key] = 0; return; }
            var side = String(v.side), sp = span(v), k = 1;
            if (o.pack) {
                for (; ; k++) {
                    var clash = used[side].some(function (u) { return u.k === k && u.lo <= sp[1] && sp[0] <= u.hi; });
                    if (!clash) break;
                }
            } else {
                k = used[side].reduce(function (m, u) { return Math.max(m, u.k); }, 0) + 1;
            }
            used[side].push({ k: k, lo: sp[0], hi: sp[1] });
            track[v.key] = k;
        });
        var up = used['-1'].reduce(function (m, u) { return Math.max(m, u.k); }, 0);
        var down = used['1'].reduce(function (m, u) { return Math.max(m, u.k); }, 0);
        var lg = o.laneGap;
        // On a narrow screen many lines squeeze closer, so the titles beside them keep room to be read.
        if (o.minText && up + down) {
            var fitB = o.width - 52 - o.minText - o.padB - o.padB2;
            if ((up + down) * lg > fitB) lg = Math.max(8, fitB / (up + down));
        }
        var b0 = o.padB + up * lg;
        var b = {};
        vis.lines.forEach(function (v) { b[v.key] = b0 + v.side * track[v.key] * lg; });
        var pts = {};
        all.forEach(function (s) { pts[s.key] = { a: a[s.key], b: b[s.line.key] }; });

        // Today: between the last stop that is out and the first that is not (release order only).
        var today = null;
        if (spec.axis === 'release') {
            for (var i = 0; i < all.length; i++) {
                if (!released(all[i].t)) {
                    today = i ? (a[all[i - 1].key] + a[all[i].key]) / 2 : a[all[i].key] - o.sp / 2;
                    // In the List a year's heading sits between the two rows: the mark goes above it.
                    var head = !o.h && i && ticks.filter(function (t) { return t.i === i; })[0];
                    if (head) today = Math.min(today, head.a - 25);
                    else if (!o.h && i) today = below(all[i - 1]);
                    break;
                }
            }
            // Everything on the map is out: today is just past the last stop.
            if (today == null && all.length) today = o.h ? a[all[all.length - 1].key] + o.sp / 2 : below(all[all.length - 1]);
        }
        // The foot of a stop's row in the List, under all its words.
        function below(s) { return a[s.key] + o.sp / 2 + (((o.grow && o.grow[s.key]) || {}).post || 0); }
        return {
            all: all, rank: rank, pts: pts, laneB: b, b0: b0, ticks: ticks, today: today,
            lenA: endA + o.endA, lenB: b0 + down * lg + o.padB2, laneGap: lg
        };
    }

    /* ── Geometry (in axis units; P() turns them into x, y) ── */
    function bez(p0, c1, c2, p1, P) {
        var B = P(c1[0], c1[1]), C = P(c2[0], c2[1]), D = P(p1[0], p1[1]);
        return 'C' + f1(B[0]) + ' ' + f1(B[1]) + ' ' + f1(C[0]) + ' ' + f1(C[1]) + ' ' + f1(D[0]) + ' ' + f1(D[1]);
    }
    function mv(p, P) { var q = P(p[0], p[1]); return 'M' + f1(q[0]) + ' ' + f1(q[1]); }
    function ln(p, P) { var q = P(p[0], p[1]); return 'L' + f1(q[0]) + ' ' + f1(q[1]); }

    function lineColor(v, s) {
        var by = v.def.colorBy;
        if (by === 'phase' && s && s.t.phase) return 'var(--ph-' + s.t.phase + ')';
        if (by === 'era' && s && s.t.era) return 'var(--era-' + s.t.era + ')';
        return v.def.color;
    }

    /* ── The map ────────────────────────────────────────────── */
    function mount(container, spec, opts) {
        opts = opts || {};
        var key = 'mcu-ui-lines-' + (opts.key || 'map') + '-';
        // A map by release date opens at today; one in story order opens at its start.
        var startToday = opts.startToday != null ? !!opts.startToday : spec.axis === 'release';
        var model = readSpec(spec);
        var groups = spec.groups || [];

        // Saved choices.
        var on = {};
        var saved = null;
        try { saved = JSON.parse(get(key + 'groups') || 'null'); } catch (e) { saved = null; }
        groups.forEach(function (g) { on[g.key] = g.locked || (Array.isArray(saved) ? saved.indexOf(g.key) !== -1 : !!g.on); });
        var canFilter = model.lines.some(function (l) { return l.def.filter; });
        var essential = get(key + 'ess');
        essential = essential == null ? !!spec.essential : essential === '1';
        var narrow = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
        var orient = get(key + 'orient');
        if (orient !== 'h' && orient !== 'v') orient = narrow ? 'v' : 'h';
        var zoom = Math.min(2.2, Math.max(0.55, Number(get(key + 'zoom')) || 1));

        /* Controls */
        var root = el('div', 'lm');
        var bar = el('div', 'lm-bar');
        root.appendChild(bar);
        var pickWrap = null, pickBtn = null, pickPanel = null;
        if (groups.length) {
            pickWrap = el('div', 'lm-pick');
            pickBtn = el('button', 'lm-btn lm-pick-btn');
            pickBtn.type = 'button';
            pickBtn.setAttribute('aria-haspopup', 'true');
            pickBtn.setAttribute('aria-expanded', 'false');
            pickPanel = el('div', 'lm-pick-panel');
            pickPanel.hidden = true;
            pickPanel.id = 'lm-pick-' + (opts.key || 'map');
            pickBtn.setAttribute('aria-controls', pickPanel.id);
            pickWrap.appendChild(pickBtn);
            pickWrap.appendChild(pickPanel);
            bar.appendChild(pickWrap);
            buildPicker();
        }
        var essSeg = null;
        if (canFilter) {
            essSeg = seg('Titles', [['all', 'All titles'], ['ess', 'Essential']], function (v) {
                essential = v === 'ess'; put(key + 'ess', essential ? '1' : '0'); rebuild(true);
            });
            bar.appendChild(essSeg.el);
        }
        var orSeg = seg('Layout', [['h', 'Map'], ['v', 'List']], function (v) {
            orient = v; put(key + 'orient', v); rebuild(false, true);
        });
        bar.appendChild(orSeg.el);
        var zoomBox = el('div', 'lm-zoom');
        var zOut = el('button', 'lm-btn icon', '−'); zOut.type = 'button'; zOut.setAttribute('aria-label', 'Zoom out');
        var zIn = el('button', 'lm-btn icon', '+'); zIn.type = 'button'; zIn.setAttribute('aria-label', 'Zoom in');
        var zToday = null;
        zoomBox.appendChild(zOut); zoomBox.appendChild(zIn);
        if (spec.axis === 'release') {
            zToday = el('button', 'lm-btn', 'Today'); zToday.type = 'button';
            zToday.addEventListener('click', function () { scrollToToday(true); });
            zoomBox.appendChild(zToday);
        }
        bar.appendChild(zoomBox);
        zOut.addEventListener('click', function () { setZoom(zoom / 1.25); });
        zIn.addEventListener('click', function () { setZoom(zoom * 1.25); });
        var prog = el('div', 'lm-prog');
        bar.appendChild(prog);
        if (window.MCU_EXPORT) {
            // Saves the map as it looks now: the lines picked, the theme, Map or List.
            bar.insertBefore(window.MCU_EXPORT.button(function () {
                return {
                    parts: [legend, stage, keyRow], suffix: orient === 'h' ? 'map' : 'list',
                    prepare: function () { root.classList.add('exporting'); hideTip(); },
                    restore: function () { root.classList.remove('exporting'); },
                    bg: window.getComputedStyle(scroller).getPropertyValue('--lm-bg').trim() || null
                };
            }), prog);
        }

        var legend = el('div', 'lm-legend');
        legend.setAttribute('role', 'group');
        legend.setAttribute('aria-label', 'Lines on the map. Pick any number to light them up.');
        root.appendChild(legend);
        // On a phone the lines are one row that scrolls: the Tab key brings the whole button into view.
        legend.addEventListener('focusin', function (e) {
            if (e.target.matches(':focus-visible')) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });

        var scroller = el('div', 'lm-scroll');
        scroller.tabIndex = -1;
        var stage = el('div', 'lm-stage');
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'lm-svg');
        svg.setAttribute('role', 'group');
        svg.setAttribute('aria-label', 'Timeline map');
        stage.appendChild(svg);
        scroller.appendChild(stage);
        root.appendChild(scroller);

        var keyRow = el('div', 'lm-key');
        keyRow.innerHTML =
            '<span><svg viewBox="0 0 30 10"><path d="M2 5H28" class="k-line"/></svg>A line: one universe or story</span>' +
            (spec.lines.some(function (l) { return l.multi; }) ? '<span><svg viewBox="0 0 30 10"><path d="M2 5H28" class="k-line"/><path d="M2 5H28" class="k-rail"/></svg>A group of separate worlds</span>' : '') +
            '<span><svg viewBox="0 0 30 10"><path d="M2 8C12 8 18 2 28 2" class="k-cross"/></svg>A crossover</span>' +
            '<span><svg viewBox="0 0 30 10"><path d="M2 5H28" class="k-nod"/></svg>A cameo or nod</span>' +
            '<span><svg viewBox="0 0 30 10"><path d="M28 8C26 0 4 0 2 8" class="k-jump"/></svg>Time travel</span>' +
            '<span><svg viewBox="0 0 30 10"><circle cx="15" cy="5" r="5" class="k-done"/><path d="M12.6 5.1l1.7 1.7l3.1-3.3" class="k-tick"/></svg>Watched</span>' +
            '<span><svg viewBox="0 0 30 10"><circle cx="15" cy="5" r="4" class="k-soon"/></svg>Not out yet</span>';
        root.appendChild(keyRow);

        var tip = el('div', 'lm-tip');
        tip.hidden = true;
        stage.appendChild(tip);
        var panel = el('div', 'lm-panel');
        panel.hidden = true;
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Title details');
        root.appendChild(panel);

        container.appendChild(root);

        function seg(label, items, cb) {
            var s = el('div', 'seg lm-seg');
            s.setAttribute('role', 'group');
            s.setAttribute('aria-label', label);
            items.forEach(function (it) {
                var b = el('button', '', it[1]);
                b.type = 'button';
                b.dataset.v = it[0];
                b.addEventListener('click', function () { if (b.getAttribute('aria-pressed') === 'true') return; mark(it[0]); cb(it[0]); });
                s.appendChild(b);
            });
            function mark(v) { s.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
            return { el: s, mark: mark };
        }

        function buildPicker() {
            pickPanel.innerHTML = '';
            var fams = [];
            groups.forEach(function (g) { if (fams.indexOf(g.family) === -1) fams.push(g.family); });
            if (spec.presets) {
                var pr = el('div', 'lm-presets');
                pr.appendChild(el('span', 'lm-fam', 'Quick pick'));
                var row = el('div', 'lm-chips');
                spec.presets.forEach(function (p) {
                    var b = el('button', 'lm-chip preset', esc(p.label));
                    b.type = 'button';
                    b.addEventListener('click', function () {
                        groups.forEach(function (g) { on[g.key] = g.locked || p.groups.indexOf(g.key) !== -1; });
                        saveGroups(); paintPicker(); rebuild(true);
                    });
                    row.appendChild(b);
                });
                pr.appendChild(row);
                pickPanel.appendChild(pr);
            }
            fams.forEach(function (f) {
                var box = el('div', 'lm-famrow');
                box.appendChild(el('span', 'lm-fam', esc(f)));
                var row = el('div', 'lm-chips');
                groups.filter(function (g) { return g.family === f; }).forEach(function (g) {
                    var b = el('button', 'lm-chip', '<i></i>' + esc(g.label));
                    b.type = 'button';
                    b.dataset.g = g.key;
                    var l0 = model.lines.filter(function (l) { return l.key === g.lines[0]; })[0];
                    if (l0) b.style.setProperty('--c', l0.def.color);
                    if (l0 && l0.def.multi && g.lines.length === 1) { b.classList.add('multi'); b.title = 'A group of separate worlds'; }
                    if (g.locked) { b.disabled = true; b.title = 'Always on'; }
                    b.addEventListener('click', function () {
                        on[g.key] = !on[g.key]; saveGroups(); paintPicker(); rebuild(true);
                    });
                    row.appendChild(b);
                });
                box.appendChild(row);
                pickPanel.appendChild(box);
            });
            var done = el('button', 'lm-btn lm-done', 'Done');
            done.type = 'button';
            done.addEventListener('click', function () { openPicker(false); pickBtn.focus(); });
            pickPanel.appendChild(done);
            pickBtn.addEventListener('click', function () { openPicker(pickPanel.hidden); });
            document.addEventListener('click', function (e) { if (!pickPanel.hidden && !pickWrap.contains(e.target)) openPicker(false); });
            paintPicker();
        }
        function openPicker(open) {
            pickPanel.hidden = !open;
            pickBtn.setAttribute('aria-expanded', String(open));
        }
        function saveGroups() {
            put(key + 'groups', JSON.stringify(groups.filter(function (g) { return on[g.key]; }).map(function (g) { return g.key; })));
        }
        function paintPicker() {
            var n = groups.filter(function (g) { return on[g.key]; }).length;
            pickBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(60 12 12)"/></svg>' +
                'Universes <b>' + n + '</b><small>of ' + groups.length + '</small>';
            pickPanel.querySelectorAll('.lm-chip[data-g]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!on[b.dataset.g])); });
        }

        // at: where in the frame to keep still (px from its left edge); the middle by default.
        function setZoom(z, at) {
            z = Math.max(0.55, Math.min(2.2, z));
            if (Math.abs(z - zoom) < 0.001) return;
            var horiz = orient === 'h';
            if (at == null) at = scroller.clientWidth / 2;
            var spot = horiz ? spotAt(scroller.scrollLeft + at) : null;
            zoom = z; put(key + 'zoom', String(z));
            rebuild(false);
            atToday = false;
            if (horiz) scroller.scrollLeft = Math.max(0, spotX(spot) - at);
        }
        // A place on the Map told by the stops beside it, since not everything grows with the zoom.
        function spotAt(x) {
            var i = lay.all.filter(function (s) { return lay.pts[s.key].a <= x; }).length;
            var p = lay.all[i - 1], n = lay.all[i], pa = p && lay.pts[p.key].a, na = n && lay.pts[n.key].a;
            return { p: p && p.key, n: n && n.key, f: p && n ? (x - pa) / (na - pa) : p ? x - pa : n ? x - na : x };
        }
        function spotX(s) {
            var pa = s.p && lay.pts[s.p].a, na = s.n && lay.pts[s.n].a;
            return s.p && s.n ? pa + (na - pa) * s.f : (s.p ? pa : s.n ? na : 0) + s.f;
        }

        /* State of the drawing */
        var vis = null, lay = null, o = null, focusSet = {}, selected = null;
        var anim = null, lastW = 0;

        // The width the map can use: the inside of its frame, not the page around it.
        function innerW() {
            var w = scroller.clientWidth;
            if (!w) {
                var cs = window.getComputedStyle(container);
                w = container.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
            }
            return w;
        }
        function options() {
            var w = Math.max(300, innerW() || 360);
            if (orient === 'h') {
                // Room on the left for the names of lines that start on their own.
                var sp0 = 34 * zoom, nameW = 0;
                (vis ? vis.lines : []).forEach(function (v) {
                    if (v.fork) return;
                    nameW = Math.max(nameW, textW(v.def.short || v.def.name, '700 12.5px "DM Sans", system-ui'),
                        v.origin ? textW(v.origin, '500 10.5px "DM Sans", system-ui') : 0);
                });
                return { h: true, sp: sp0, tickGap: 16, padA: Math.max(150, Math.ceil(nameW + sp0 * 0.9 + 30)), endA: 150, laneGap: 46, padB: 150, padB2: 150, pack: false };
            }
            var lanes = w < 420 ? 15 : w < 640 ? 18 : 22;
            return { sp: w < 520 ? 52 : 40, tickGap: 34, padA: 66, endA: 50, laneGap: lanes, padB: 20, padB2: 20, pack: true, width: w, minText: 170 };
        }

        function rebuild(animate, resetScroll) {
            var before = lay ? lay.pts : null, today0 = lay ? lay.today : null;
            // A move still under way was heading for the old places.
            if (anim) { cancelAnimationFrame(anim); anim = null; root.classList.remove('moving'); }
            if (!tip.hidden) hideTip();
            lastW = scroller.clientWidth;
            vis = visible(model, on, essential);
            o = options();
            // Every stop on the Map gets its name: where one had no room, the map opens
            // a little around that stop and tries again.
            var grow = {};
            for (var tries = 0; ; tries++) {
                o.grow = grow;
                o.tries = tries;
                lay = layout(spec, vis, o);
                placeLabels();
                if (orient !== 'h') {
                    // The List: a row whose title needs more lines gets the height for them.
                    if (tries) break;
                    var more = listRoom();
                    if (!more) break;
                    grow = more;
                    continue;
                }
                if (!labelMiss.length || tries >= 40) break;
                labelMiss.forEach(function (k) { grow[k] = (grow[k] || 0) + 1; });
            }
            if (essSeg) essSeg.mark(essential ? 'ess' : 'all');
            orSeg.mark(orient);
            // The List scrolls with the page, so it has no zoom; Today still works there.
            zOut.hidden = zIn.hidden = orient !== 'h';
            zoomBox.hidden = orient !== 'h' && !zToday;
            root.classList.toggle('is-v', orient === 'v');
            Object.keys(focusSet).forEach(function (k) { if (!vis.byLine[k]) delete focusSet[k]; });
            if (selected && !vis.keep[selected]) closePanel();
            // The card names only the stops that are on the map, so its links always lead somewhere.
            else if (selected) openPanel(selected, false, true);
            paintLegend();
            // Other lines picked: today can be somewhere else now, and the Map stays where it is.
            if (animate && atToday && Math.abs(lay.today - today0) > 1) atToday = false;
            if (animate && before && !reduceMotion) tween(before);
            else paint(lay.pts, 1);
            if (resetScroll) {
                atToday = false;
                scroller.scrollLeft = 0;
                if (startToday && orient === 'h') scrollToToday(false);
            }
        }

        function tween(before) {
            var start = null, dur = 520;
            var target = lay.pts;
            function step(ts) {
                if (start == null) start = ts;
                var k = Math.min(1, (ts - start) / dur);
                var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
                var cur = {};
                Object.keys(target).forEach(function (s) {
                    var p = target[s], q = before[s];
                    cur[s] = q ? { a: q.a + (p.a - q.a) * e, b: q.b + (p.b - q.b) * e, fresh: false } : { a: p.a, b: p.b, fresh: true };
                });
                var t0 = performance.now();
                paint(cur, e);
                // A frame this slow means a big map on a slow device: go straight to the end
                // rather than redraw it many more times.
                if (performance.now() - t0 > 28) k = 1;
                if (k < 1) { anim = requestAnimationFrame(step); return; }
                paint(target, 1);
                anim = requestAnimationFrame(function () { anim = requestAnimationFrame(function () { anim = null; root.classList.remove('moving'); }); });
            }
            // Spoiler-free mode blurs a new text one frame after it is drawn, so while the map moves
            // the texts it may hide are left out (see lines.css).
            root.classList.add('moving');
            anim = requestAnimationFrame(step);
        }

        // The List's text column, and how many lines each title and era heading needs there.
        var LIST_FONT = '600 13px "DM Sans", system-ui', ERA_FONT = '700 10.5px "DM Sans", system-ui';
        function listCols() {
            var W = Math.min(o.width || innerW(), 46 + lay.lenB + 6 + LIST_TEXT_W), lx = 46 + lay.lenB + 6;
            return { W: W, lx: lx, room: W - lx - 40, head: W - lx - 8 };
        }
        function baseLines() { return o.sp >= 50 ? 2 : 1; }
        // The notes the Map writes along its lines (branches, joins, ends, crossovers and jumps),
        // gathered by stop for the List, which has no room to write them on the lines.
        var NOTE_FONT = 'italic 500 10.5px "DM Sans", system-ui', JUMP_FONT = '600 10.5px "DM Sans", system-ui';
        // How often the Map opens up before a name may cover another stop's dot.
        var ROOM_TRIES = 24;
        function listNotes() {
            var n = {};
            function add(k, txt, ids) {
                if (!txt) return;
                var x = n[k] || (n[k] = { t: [], ids: [] });
                if (x.t.indexOf(txt) === -1) x.t.push(txt);
                ids.forEach(function (id) { if (x.ids.indexOf(id) === -1) x.ids.push(id); });
            }
            vis.lines.forEach(function (v) {
                if (v.fork && v.fork.label) add(v.stops[0].key, '↱ ' + v.fork.label, v.fork.auto ? [] : [v.fork.from.id, v.stops[0].id]);
                if (v.merge && v.merge.label) add(v.last.key, '↳ ' + v.merge.label, [v.last.id, v.merge.to.id]);
                else if (v.stop) add(v.last.key, '▪ ' + v.stop, v.def.spoil ? [v.last.id] : []);
                Object.keys(v.def.gaps || {}).forEach(function (k) {
                    if (lay.pts[k]) add(k, '┆ ' + v.def.gaps[k], v.def.spoil ? [model.byKey[k].id] : []);
                });
            });
            vis.events.forEach(function (e) {
                var ids = [e.from.id, e.to.id], lab = e.label || '';
                if (e.kind === 'jump') { add(e.from.key, '↶ ' + lab, ids); add(e.to.key, '↷ ' + lab, ids); }
                else { add(e.from.key, '→ ' + lab, ids); add(e.to.key, '← ' + lab, ids); }
            });
            return n;
        }
        // Every note in full, each sign kept on the line of the words it belongs to.
        function noteLines(nt, room) { return nt ? wrapN(nt.t.map(function (x) { return x.replace(' ', '\u00a0'); }).join(' · '), room, NOTE_FONT, 12) : []; }
        function listRoom() {
            var c = listCols(), g = {}, any = false, notes = listNotes();
            lay.all.forEach(function (s) {
                var n = wrapN(s.label, c.room, LIST_FONT, 9).length, extra = n - baseLines();
                var nl = noteLines(notes[s.key], c.room).length;
                if (extra > 0 || nl) { g[s.key] = { pre: Math.max(0, extra) * 7.5 + nl * 6.5, post: Math.max(0, extra) * 7.5 + nl * 6.5, lines: n }; any = true; }
            });
            lay.ticks.forEach(function (t) {
                var n = wrapN(t.label.toUpperCase(), c.head, ERA_FONT, 3, 1.47).length;
                if (n < 2) return;
                var k = lay.all[t.i].key;
                g[k] = g[k] || { pre: 0, post: 0 };
                g[k].pre += (n - 1) * 13;
                g[k].head = n;
                any = true;
            });
            return any ? g : null;
        }

        /* Name placement on the Map layout: slanted names above or below each stop, the
         * important ones first. A name with no room is listed in labelMiss, and the map
         * makes room for it (see rebuild). */
        var labelPlace = {}, labelMiss = [];
        // A branch's name sits just past its first stop, far enough along that the stop's own name
        // can still rise beside it instead of crossing the line it branched from.
        var FORK_NAME = 30;
        // Where along the branch its name goes: in its first gap between stops that is wide enough,
        // so the stops' own names can rise above the line; otherwise just past its first stop.
        function forkNameA(v) {
            var nm = v.def.short || v.def.name, w = textW(nm.toUpperCase(), '700 10.5px "DM Sans", system-ui') + nm.length * 0.7;
            for (var i = 0; i < Math.min(v.stops.length - 1, 4); i++) {
                var a0 = lay.pts[v.stops[i].key].a, a1 = lay.pts[v.stops[i + 1].key].a;
                if (a1 - a0 - FORK_NAME - 14 >= w) return a0 + FORK_NAME;
            }
            return lay.pts[v.stops[0].key].a + FORK_NAME;
        }
        function placeLabels() {
            labelPlace = {}; labelMiss = [];
            if (orient !== 'h') return;
            var TH = 38 * Math.PI / 180, cs = Math.cos(TH), sn = Math.sin(TH), H = 13;
            var font = '600 11.5px "DM Sans", system-ui, sans-serif';
            var placed = new Bins();
            // Words with a place of their own. Two that would touch ask for room at the stop beside them.
            function fixed(rect, k) {
                if (o.tries <= ROOM_TRIES && placed.hits(rect) && labelMiss.indexOf(k) === -1) labelMiss.push(k);
                placed.push(rect);
            }
            // Keep clear of the names written along branch lines where they start.
            vis.lines.forEach(function (v) {
                if (!v.stops.length) return;
                if (v.stop) {
                    // The note where a line stops.
                    var ep = lay.pts[v.last.key], ex = ep.a + o.sp * 0.55 + 6, ew = textW(v.stop, NOTE_FONT);
                    fixed([[ex, ep.b - 6], [ex + ew, ep.b - 6], [ex + ew, ep.b + 7], [ex, ep.b + 7]], v.last.key);
                }
                // The notes on its gaps.
                Object.keys(v.def.gaps || {}).forEach(function (k) {
                    var i = v.stops.map(function (x) { return x.key; }).indexOf(k);
                    if (i < 1) return;
                    var mx = (lay.pts[v.stops[i - 1].key].a + lay.pts[k].a) / 2, gw = textW(v.def.gaps[k], NOTE_FONT), gy = lay.pts[k].b - 8;
                    fixed([[mx - gw / 2, gy - 10], [mx + gw / 2, gy - 10], [mx + gw / 2, gy + 3], [mx - gw / 2, gy + 3]], k);
                });
                if (v.merge && v.merge.label && lay.pts[v.merge.to.key]) {
                    // The note where a line joins another.
                    var lp = lay.pts[v.last.key], mp = lay.pts[v.merge.to.key];
                    var km = Math.min(Math.max(Math.abs(mp.a - lp.a), o.sp * 0.8), o.sp * 1.6), bs = Math.max(lp.a, mp.a - km);
                    var mw = textW(v.merge.label, 'italic 500 10.5px "DM Sans", system-ui'), my = lp.b + (v.side < 0 ? -9 : 15);
                    fixed([[bs - 4 - mw, my - 10], [bs - 4, my - 10], [bs - 4, my + 3], [bs - 4 - mw, my + 3]], v.last.key);
                }
                if (!v.fork) {
                    // A line's own name, left of where it starts.
                    var q0 = lay.pts[v.stops[0].key], nx = q0.a - o.sp * 0.9 - 8;
                    var nw = Math.max(textW(v.def.short || v.def.name, '700 12.5px "DM Sans", system-ui'), v.origin ? textW(v.origin, '500 10.5px "DM Sans", system-ui') : 0);
                    fixed([[nx - nw, q0.b - 14], [nx, q0.b - 14], [nx, q0.b + 14], [nx - nw, q0.b + 14]], v.stops[0].key);
                    return;
                }
                var p0 = lay.pts[v.stops[0].key];
                var nmW = textW((v.def.short || v.def.name).toUpperCase(), '700 10.5px "DM Sans", system-ui') + (v.def.short || v.def.name).length * 0.7;
                var x0 = forkNameA(v), yb = p0.b + (v.side < 0 ? -9 : 17);
                fixed([[x0, yb - 10], [x0 + nmW, yb - 10], [x0 + nmW, yb + 2], [x0, yb + 2]], v.stops[0].key);
                if (v.fork.label) {
                    var f = lay.pts[v.fork.from.key], k = Math.min(Math.max(p0.a - f.a, o.sp * 0.8), o.sp * 1.6);
                    var fx = f.a + k * 0.55 + 4, fy = (f.b + p0.b) / 2 + (p0.b < f.b ? -2 : 10);
                    var fw = textW(v.fork.label, 'italic 500 10.5px "DM Sans", system-ui');
                    fixed([[fx, fy - 10], [fx + fw, fy - 10], [fx + fw, fy + 3], [fx, fy + 3]], v.stops[0].key);
                }
            });
            // The words on the short jumps' arcs.
            var arcs = {};
            vis.events.forEach(function (e) {
                var A = lay.pts[e.from.key], B = lay.pts[e.to.key];
                if (Math.abs(B.a - A.a) > o.sp * 14 || (e.kind !== 'jump' && B.a > A.a)) return;
                var arc = arcOf(e, A, B, arcs), jw = textW(e.label || '', JUMP_FONT) / 2, jy = arc.mid[1] + (arc.sgn < 0 ? -4 : 12);
                if (e.kind === 'jump' && e.label) fixed([[arc.mid[0] - jw, jy - 9], [arc.mid[0] + jw, jy - 9], [arc.mid[0] + jw, jy + 3], [arc.mid[0] - jw, jy + 3]], e.from.key);
            });
            var inter = interchanges();
            var order = lay.all.slice().sort(function (x, y) { return prio(y) - prio(x) || lay.rank[x.key] - lay.rank[y.key]; });
            function prio(s) {
                var p = 0;
                if (s.line.side === 0) p += 2;
                if (s.t.main) p += 3;
                if (inter[s.key]) p += 4;
                return p;
            }
            // Other stops' dots: a name goes the other way rather than cover one, if it can.
            var dots = new Bins();
            lay.all.forEach(function (s) {
                var p = lay.pts[s.key];
                if (!p) return;
                var d = [[p.a - 5.5, p.b - 5.5], [p.a + 5.5, p.b - 5.5], [p.a + 5.5, p.b + 5.5], [p.a - 5.5, p.b + 5.5]];
                d.key = s.key;
                dots.push(d);
            });
            // The other lines: a name goes the way that crosses none, if one does.
            var lanes = new Bins();
            vis.lines.forEach(function (v) {
                if (!v.stops.length) return;
                var p0 = lay.pts[v.stops[0].key], pl = lay.pts[v.last.key], mt = v.merge && lay.pts[v.merge.to.key];
                var x1 = mt ? mt.a - o.sp * 0.8 : pl.a + o.sp * (v.open ? 2 : 0.6), x0 = p0.a - (v.fork ? o.sp * 0.2 : o.sp * 0.9);
                var r = [[x0, p0.b - 3], [x1, p0.b - 3], [x1, p0.b + 3], [x0, p0.b + 3]]; r.b = p0.b; lanes.push(r);
                // The bends where it leaves and joins another line.
                var f = v.fork && lay.pts[v.fork.from.key];
                if (f && f.b !== p0.b) { var c = [[f.a + 4, f.b - 3], [p0.a - 2, p0.b - 3], [p0.a - 2, p0.b + 3], [f.a + 4, f.b + 3]]; c.b = NaN; lanes.push(c); }
                if (mt && mt.b !== pl.b) { var m2 = [[x1, pl.b - 3], [mt.a - 4, mt.b - 3], [mt.a - 4, mt.b + 3], [x1, pl.b + 3]]; m2.b = NaN; lanes.push(m2); }
            });
            // The stems of the long links' stubs between two lines leave the same way whatever the
            // names do, so a name keeps off them too, where it can.
            stubFlip = {};
            var stemN = {};
            vis.events.forEach(function (e) {
                var A = lay.pts[e.from.key], B = lay.pts[e.to.key];
                if (!A || !B || Math.abs(B.a - A.a) <= o.sp * 14) return;
                [[A, B, 1, e.to, e.from], [B, A, -1, e.from, e.to]].forEach(function (q) {
                    // Same-lane links still count, so the stems after them sit where they will be drawn.
                    var st = stemOf(q[0], stubGeom(e, q, stemN, o.sp));
                    if (A.b === B.b) return;
                    st.b = NaN; st.stem = 1; lanes.push(st);
                });
            });
            order.forEach(function (s) {
                var pt = lay.pts[s.key];
                var text = fit(s.label, 320, font);
                var w = textW(text, font) + 4;
                var tries = s.line.side > 0 ? [1, -1] : [-1, 1];
                // Of the ways with room, the one that crosses the fewest other lines and stems.
                var best = null, bestN = Infinity;
                for (var t0 = 0; t0 < tries.length; t0++) {
                    var q0 = tries[t0] < 0 ? rect(pt.a + 6, pt.b - 9, -1, w, -H, 3) : rect(pt.a + 6, pt.b + 9, 1, w, -4, 12);
                    if (!inBounds(q0) || placed.hits(q0) || dots.hits(q0, function (r) { return r.key !== s.key; })) continue;
                    var n = 0;
                    // A stub's stem through a name reads worse than a line behind it.
                    var counted = [];   // a shape in two columns is met twice
                    lanes.hits(q0, function (r) { if (r.b !== pt.b && counted.indexOf(r) === -1 && hit(r, q0)) { counted.push(r); n += r.stem ? 100 : 1; } return false; });
                    if (n < bestN) { best = [q0, tries[t0]]; bestN = n; }
                }
                // A name that can only cross a stem asks for a little more room around its stop, a few times.
                if (best && bestN >= 100 && o.tries < 8 && labelMiss.indexOf(s.key) === -1) labelMiss.push(s.key);
                if (best) {
                    placed.push(best[0]);
                    labelPlace[s.key] = { dir: best[1], text: text };
                    return;
                }
                // Covering one is the last resort, once making room has not helped.
                for (var pass = 0; pass < (o.tries > ROOM_TRIES ? 2 : 1); pass++) {
                    for (var i = 0; i < tries.length; i++) {
                        var dir = tries[i];
                        // Upward names turn -38° from their baseline; downward ones +38° and sit 9px lower.
                        var q = dir < 0 ? rect(pt.a + 6, pt.b - 9, -1, w, -H, 3) : rect(pt.a + 6, pt.b + 9, 1, w, -4, 12);
                        if (inBounds(q) && !placed.hits(q) &&
                            (pass || !dots.hits(q, function (r) { return r.key !== s.key; }))) {
                            placed.push(q);
                            labelPlace[s.key] = { dir: dir, text: text };
                            return;
                        }
                    }
                }
                labelMiss.push(s.key);
            });
            placeStubs(placed, dots);
            // The map is as wide as its last name reaches, so no name runs off its edge.
            var far = 0;
            placed.all.concat(stubRectsAll).forEach(function (r) { r.forEach(function (c) { far = Math.max(far, c[0]); }); });
            if (far + 14 > lay.lenA) lay.lenA = Math.ceil(far + 14);
            // The corners of a slanted name, from its local box x 0..w, y y0..y1.
            function rect(x, y, sgn, w, y0, y1) {
                var c = cs, sn2 = sgn * sn;
                function m(lx, ly) { return [x + lx * c - ly * sn2, y + lx * sn2 + ly * c]; }
                return [m(0, y0), m(w, y0), m(w, y1), m(0, y1)];
            }
            function inBounds(q) { return q.every(function (p) { return p[1] > 26 && p[1] < lay.lenB - 6; }); }
        }
        // The arc of a jump (or of a link back in time): how high it goes, which way, and its middle.
        function arcOf(e, A, B, count) {
            var n = count[e.from.key] = (count[e.from.key] || 0) + 1, H = orient === 'h';
            var sgn = A.b <= lay.b0 ? -1 : 1;
            var h = Math.min(lay.laneGap * 2.6, 22 + Math.abs(A.a - B.a) * 0.1) + (n - 1) * (H ? 12 : 8);
            if (!H) h = Math.min(h, 40 + (n - 1) * 8);
            return { h: h, sgn: sgn, sb: H ? sgn : -1, mid: [(A.a + B.a) / 2, (A.b + B.b) / 2 + (H ? sgn : -1) * h] };
        }
        // Where a long link's stub at one end goes, and the words it carries.
        function stubGeom(e, q, stubN, sp) {
            var S = q[0], T = q[1], end = q[3];
            var dirA = T.a > S.a ? 1 : -1, dirB = T.b < S.b ? -1 : T.b > S.b ? 1 : 0;
            // Along the same lane, the stub leaves on the side away from the stop's name.
            var other = end === e.to ? e.from.key : e.to.key;
            if (!dirB) dirB = labelPlace[other] ? -labelPlace[other].dir : (S.b <= lay.b0 ? 1 : -1);
            if (stubFlip[esc(e.from.key + '>' + e.to.key) + '|' + q[2]]) dirB = -dirB;
            var nth = stubN[S.a + ',' + S.b + ',' + dirB] = (stubN[S.a + ',' + S.b + ',' + dirB] || 0) + 1;
            var backward = q[2] > 0 ? T.a <= S.a : S.a <= T.a;
            return {
                dirA: dirA, dirB: dirB,
                ea: S.a + dirA * sp * 1.25, eb: S.b + dirB * (Math.min(24, lay.laneGap * 0.5) + (nth - 1) * 13),
                text: (q[2] > 0 ? (backward ? '↶ ' : '→ ') : (backward ? '↷ ' : '← ')) + end.label
            };
        }
        // The stubs' words go where they cover no name: beside the stub's end, or a line
        // above or below it. A stub with no room counts as a name with no room.
        // Places to try for a stub's words, nearest first: beside its end, then a line
        // further out at a time, then on the other side of the end.
        function stubSpots(g) {
            var c = [];
            for (var n = 0; n <= 6; n++) {
                c.push([g.dirA, g.dirB * 13 * n]);
                if (n) c.push([g.dirA, -g.dirB * 13 * n]);
            }
            for (n = 0; n <= 3; n++) c.push([-g.dirA, g.dirB * 13 * n]);
            return c;
        }
        var stubPlace = {}, stubRectsAll = [], stubFlip = {};
        // A thin shape along a stub's stem, from its stop out to its end, to keep it off names.
        function stemOf(S, g) {
            var x0 = S.a + g.dirA * 6, y0 = S.b, x1 = g.ea, y1 = g.eb;
            return [[x0, y0 - 1.5], [x1, y1 - 1.5], [x1, y1 + 1.5], [x0, y0 + 1.5]];
        }
        function placeStubs(placed, dots) {
            stubPlace = {}; stubRectsAll = []; stubFlip = {};
            var stubN = {}, rects = new Bins(), font = '600 10.5px "DM Sans", system-ui';
            // The lines themselves and their stops are kept clear too.
            var keep = new Bins();
            placed.all.concat(dots.all).forEach(function (r) { keep.push(r); });
            vis.lines.forEach(function (v) {
                if (!v.stops.length) return;
                var p0 = lay.pts[v.stops[0].key], pl = lay.pts[v.last.key];
                var end = v.merge && lay.pts[v.merge.to.key] ? lay.pts[v.merge.to.key].a - o.sp * 0.8 : pl.a + o.sp * (v.open ? 2 : 0.6);
                var x0 = p0.a - (v.fork ? o.sp * 1.6 : o.sp * 0.9);
                keep.push([[x0, p0.b - 3.5], [end, p0.b - 3.5], [end, p0.b + 3.5], [x0, p0.b + 3.5]]);
            });
            vis.events.forEach(function (e) {
                var A = lay.pts[e.from.key], B = lay.pts[e.to.key];
                if (!A || !B || Math.abs(B.a - A.a) <= o.sp * 14) return;
                [[A, B, 1, e.to, e.from], [B, A, -1, e.from, e.to]].forEach(function (q) {
                    // A stem that would cut through a name leaves on the other side, if that is clear.
                    var fk = esc(e.from.key + '>' + e.to.key) + '|' + q[2], n0 = JSON.stringify(stubN);
                    var g = stubGeom(e, q, stubN, o.sp);
                    if (placed.hits(stemOf(q[0], g))) {
                        var n1 = stubN; stubN = JSON.parse(n0); stubFlip[fk] = 1;
                        var g2 = stubGeom(e, q, stubN, o.sp);
                        if (!placed.hits(stemOf(q[0], g2)) && g2.eb > 30 && g2.eb < lay.lenB - 8) g = g2;
                        else { stubN = n1; delete stubFlip[fk]; }
                    }
                    var w = textW(g.text, font), got = null;
                    stubSpots(g).some(function (c) {
                        var x0 = c[0] > 0 ? g.ea + 6 : g.ea - 6 - w, y0 = g.eb + c[1];
                        var tr = [[x0, y0 - 7], [x0 + w, y0 - 7], [x0 + w, y0 + 5], [x0, y0 + 5]];
                        if (x0 < 4 || y0 < 30 || y0 > lay.lenB - 8) return false;
                        if (keep.hits(tr) || rects.hits(tr)) return false;
                        // Words pushed a line or more away are tied back by a lead, which must not cut a name either.
                        if (Math.abs(c[1]) > 13) { var lx = g.ea + c[0] * 4, ly = y0 - (c[1] > 0 ? 5 : -5); if (placed.hits([[g.ea, g.eb - 1], [lx, ly - 1], [lx, ly + 1], [g.ea, g.eb + 1]])) return false; }
                        rects.push(tr); stubRectsAll.push(tr);
                        got = { side: c[0], dy: c[1] };
                        return true;
                    });
                    if (got) stubPlace[esc(e.from.key + '>' + e.to.key) + '|' + q[2]] = got;
                    else if (labelMiss.indexOf(q[4].key) === -1) labelMiss.push(q[4].key);
                });
            });
        }
        // Do two convex four-sided shapes overlap? (separating axis test)
        function hit(A, B) {
            var a = box(A), b = box(B);
            if (a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]) return false;
            var polys = [A, B];
            for (var i = 0; i < 2; i++) {
                var P = polys[i];
                for (var j = 0; j < 4; j++) {
                    var p = P[j], q = P[(j + 1) % 4];
                    var nx = q[1] - p[1], ny = p[0] - q[0];
                    var mnA = Infinity, mxA = -Infinity, mnB = Infinity, mxB = -Infinity;
                    A.forEach(function (v) { var d = v[0] * nx + v[1] * ny; mnA = Math.min(mnA, d); mxA = Math.max(mxA, d); });
                    B.forEach(function (v) { var d = v[0] * nx + v[1] * ny; mnB = Math.min(mnB, d); mxB = Math.max(mxB, d); });
                    if (mxA < mnB || mxB < mnA) return false;
                }
            }
            return true;
        }

        // The bounding box of a four-sided shape [x0, y0, x1, y1], worked out once.
        function box(r) {
            if (!r.bb) {
                var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
                r.forEach(function (c) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); });
                r.bb = [x0, y0, x1, y1];
            }
            return r.bb;
        }
        // Shapes sorted into columns along the map, so a test only looks at its neighbours.
        function Bins() { this.all = []; this.c = {}; }
        Bins.prototype.push = function (r) {
            var b = box(r), i0 = Math.floor(b[0] / 96), i1 = Math.floor(b[2] / 96);
            this.all.push(r);
            for (var i = i0; i <= i1; i++) (this.c[i] || (this.c[i] = [])).push(r);
        };
        Bins.prototype.hits = function (q, ok) {
            var b = box(q), i0 = Math.floor(b[0] / 96), i1 = Math.floor(b[2] / 96);
            for (var i = i0; i <= i1; i++) {
                var list = this.c[i];
                if (!list) continue;
                for (var j = 0; j < list.length; j++) if ((!ok || ok(list[j])) && hit(list[j], q)) return true;
            }
            return false;
        };

        function interchanges() {
            var n = {};
            vis.events.forEach(function (e) { if (e.kind !== 'jump') { n[e.from.key] = (n[e.from.key] || 0) + 1; n[e.to.key] = (n[e.to.key] || 0) + 1; } });
            vis.lines.forEach(function (v) {
                if (v.merge) n[v.merge.to.key] = (n[v.merge.to.key] || 0) + 1;
                if (v.fork) n[v.fork.from.key] = (n[v.fork.from.key] || 0) + 1;
            });
            var out = {};
            Object.keys(n).forEach(function (k) { if (n[k] >= 2) out[k] = n[k]; });
            return out;
        }

        /* Painting: the whole drawing as one string, so an animation frame is one write. */
        function paint(pts, fade) {
            var H = orient === 'h';
            var P = H ? function (a, b) { return [a, b]; } : function (a, b) { return [b + 46, a]; };
            // The list stays a readable width and sits in the middle of a wide frame, so the
            // watched buttons are never a screen away from the names.
            var W = H ? lay.lenA : Math.min(o.width || innerW(), 46 + lay.lenB + 6 + LIST_TEXT_W);
            var Ht = H ? lay.lenB : lay.lenA;
            svg.setAttribute('width', String(Math.ceil(W)));
            svg.setAttribute('height', String(Math.ceil(Ht)));
            svg.setAttribute('viewBox', '0 0 ' + Math.ceil(W) + ' ' + Math.ceil(Ht));
            stage.style.width = Math.ceil(W) + 'px';
            stage.style.height = Math.ceil(Ht) + 'px';
            // Keyboard focus survives the redraw: the same stop or toggle gets it back after.
            var act = document.activeElement, back = null;
            if (act && act !== svg && svg.contains(act)) {
                var aTg = act.closest('[data-toggle]'), aSt = act.closest('.lm-st[data-k]');
                back = aTg ? '[data-toggle="' + cssEsc(aTg.getAttribute('data-toggle')) + '"]' : aSt ? '.lm-st[data-k="' + cssEsc(aSt.getAttribute('data-k')) + '"]' : null;
            }
            // One stop is in the Tab order at a time; the arrow keys move between them.
            if (!rover || !pts[rover]) rover = selected && pts[selected] ? selected : lay.all.length ? lay.all[0].key : null;
            var out = [];
            var inter = interchanges();
            var sp = o.sp;

            // Ticks.
            out.push('<g class="lm-ticks">');
            lay.ticks.forEach(function (t) {
                if (H) {
                    out.push('<path class="lm-grid" d="M' + f1(t.a) + ' 22V' + f1(lay.lenB - 8) + '"/>');
                    var room = t.end - t.a + o.tickGap - 8;
                    var lab = fit(t.label, Math.max(0, room - 9), '700 11px "DM Sans", system-ui', 0.44);
                    if (lab !== t.label && /^\d+$/.test(t.label)) lab = '';
                    if (lab) out.push('<text class="lm-tick" x="' + f1(t.a + 5) + '" y="16">' + esc(lab) + '</text>');
                    if (lab && spec.tick !== 'era') out.push('<text class="lm-tick" x="' + f1(t.a + 5) + '" y="' + f1(lay.lenB - 2) + '">' + esc(lab) + '</text>');
                } else {
                    // The era's name heads its rows, in the column of the titles, so the lines
                    // on the left run on without a word across them.
                    var tx = 46 + lay.lenB + 6;
                    out.push('<path class="lm-grid" d="M' + f1(tx - 4) + ' ' + f1(t.a - 4) + 'H' + f1(W - 4) + '"/>');
                    var hl = wrapN(t.label.toUpperCase(), W - tx - 8, ERA_FONT, 3, 1.47), hy = t.a - 10 - (hl.length - 1) * 13;
                    out.push('<text class="lm-tick v" x="' + f1(tx) + '" y="' + f1(hy) + '">' + hl.map(function (h, j) {
                        return '<tspan x="' + f1(tx) + '"' + (j ? ' dy="13"' : '') + '>' + esc(h) + '</tspan>';
                    }).join('') + '</text>');
                }
            });
            if (lay.today != null) {
                if (H) {
                    out.push('<path class="lm-today" d="M' + f1(lay.today) + ' 39V' + f1(lay.lenB - 14) + '"/>');
                    out.push('<text class="lm-today-t" x="' + f1(lay.today) + '" y="34">Today</text>');
                } else {
                    out.push('<path class="lm-today" d="M0 ' + f1(lay.today) + 'H' + f1(W) + '"/>');
                    out.push('<text class="lm-today-t v" x="4" y="' + f1(lay.today - 5) + '">Today</text>');
                }
            }
            out.push('</g>');

            // Lines. Their names and notes go on last, over every line and curve that passes them.
            var notes = [];
            out.push('<g class="lm-lines">');
            vis.lines.forEach(function (v) {
                var ps = v.stops.map(function (s) { return pts[s.key]; });
                var from = out.length;
                var cls = 'lm-line' + (v.side === 0 ? ' main' : '') + (dimLine(v.key) ? ' dim' : '');
                var attr = ' data-line="' + v.key + '"';
                // Start: a fork off another line, or a cap where the line begins on its own.
                var first = ps[0];
                if (v.fork) {
                    var f = pts[v.fork.from.key];
                    var gapA = first.a - f.a, k = Math.min(Math.max(gapA, sp * 0.8), sp * 1.6);
                    var bendEnd = Math.min(first.a, f.a + k);
                    var d = mv([f.a, f.b], P) + bez([f.a, f.b], [f.a + k * 0.55, f.b], [bendEnd - k * 0.45, first.b], [bendEnd, first.b], P);
                    if (bendEnd < first.a) d += ln([first.a, first.b], P);
                    out.push('<path class="' + cls + ' fork"' + attr + ' style="stroke:' + lineColor(v, v.stops[0]) + '" d="' + d + '"/>');
                    if (H && v.fork.label) {
                        notes.push('<text class="lm-note' + (dimLine(v.key) ? ' dim' : '') + '"' + (v.fork.auto ? '' : ' data-spoil="' + esc(v.fork.from.id + ' ' + v.stops[0].id) + '"') + ' x="' + f1(f.a + k * 0.55 + 4) + '" y="' + f1((f.b + first.b) / 2 + (first.b < f.b ? -2 : 10)) + '">' + esc(v.fork.label) + '</text>');
                    }
                } else {
                    var c0 = P(first.a - sp * 0.9, first.b), c1 = P(first.a, first.b);
                    out.push('<path class="' + cls + '"' + attr + ' style="stroke:' + lineColor(v, v.stops[0]) + '" d="M' + f1(c0[0]) + ' ' + f1(c0[1]) + 'L' + f1(c1[0]) + ' ' + f1(c1[1]) + '"/>');
                    out.push('<circle class="lm-cap' + (dimLine(v.key) ? ' dim' : '') + '" cx="' + f1(c0[0]) + '" cy="' + f1(c0[1]) + '" r="' + (v.side === 0 ? 5 : 4) + '" style="stroke:' + lineColor(v, v.stops[0]) + '"/>');
                }
                // Stretches between stops. Not-yet-out stretches are dotted; gaps are dashed.
                for (var i = 1; i < ps.length; i++) {
                    var s = v.stops[i];
                    var soon = !released(s.t);
                    var gap = v.def.gaps && v.def.gaps[s.key];
                    var col = lineColor(v, s);
                    var dd = mv([ps[i - 1].a, ps[i - 1].b], P) + ln([ps[i].a, ps[i].b], P);
                    // A long quiet stretch on a side line (years with nothing new) is drawn lighter.
                    var quiet = !gap && !soon && v.side !== 0 && ps[i].a - ps[i - 1].a > sp * 10;
                    out.push('<path class="' + cls + (soon ? ' soon' : '') + (gap ? ' gap' : '') + (quiet ? ' quiet' : '') + '"' + attr + ' style="stroke:' + col + '" d="' + dd + '"/>');
                    if (gap && H) {
                        notes.push('<text class="lm-note' + (dimLine(v.key) ? ' dim' : '') + '"' + (v.def.spoil ? ' data-spoil="' + esc(s.id) + '"' : '') + ' text-anchor="middle" x="' + f1((ps[i - 1].a + ps[i].a) / 2) + '" y="' + f1(ps[i].b - 8) + '">' + esc(gap) + '</text>');
                    }
                }
                // End: into another line, a bar where it stops, or a fading tail if it goes on.
                var last = ps[ps.length - 1];
                if (v.merge) {
                    var m = pts[v.merge.to.key];
                    var span = m.a - last.a, km = Math.min(Math.max(Math.abs(span), sp * 0.8), sp * 1.6);
                    var bendStart = Math.max(last.a, m.a - km);
                    var dm = mv([last.a, last.b], P);
                    if (bendStart - last.a > sp * 10) {
                        out.push('<path class="' + cls + ' quiet"' + attr + ' style="stroke:' + lineColor(v, v.last) + '" d="' + dm + ln([bendStart, last.b], P) + '"/>');
                        dm = mv([bendStart, last.b], P);
                    } else if (bendStart > last.a) dm += ln([bendStart, last.b], P);
                    dm += bez([bendStart, last.b], [bendStart + km * 0.5, last.b], [m.a - km * 0.35, m.b], [m.a, m.b], P);
                    out.push('<path class="' + cls + ' merge"' + attr + ' style="stroke:' + lineColor(v, v.last) + '" d="' + dm + '"/>');
                    if (H && v.merge.label) {
                        notes.push('<text class="lm-note' + (dimLine(v.key) ? ' dim' : '') + '" data-spoil="' + esc(v.last.id + ' ' + v.merge.to.id) + '" text-anchor="end" x="' + f1(bendStart - 4) + '" y="' + f1(last.b + (v.side < 0 ? -9 : 15)) + '">' + esc(v.merge.label) + '</text>');
                    }
                } else if (v.stop) {
                    var e0 = P(last.a + sp * 0.55, last.b);
                    var ea = P(last.a, last.b);
                    out.push('<path class="' + cls + '"' + attr + ' style="stroke:' + lineColor(v, v.last) + '" d="M' + f1(ea[0]) + ' ' + f1(ea[1]) + 'L' + f1(e0[0]) + ' ' + f1(e0[1]) + '"/>');
                    var bar1 = H ? [e0[0], e0[1] - 7, e0[0], e0[1] + 7] : [e0[0] - 7, e0[1], e0[0] + 7, e0[1]];
                    out.push('<path class="lm-end' + (dimLine(v.key) ? ' dim' : '') + '" style="stroke:' + lineColor(v, v.last) + '" d="M' + bar1[0] + ' ' + bar1[1] + 'L' + bar1[2] + ' ' + bar1[3] + '"/>');
                    if (H) notes.push('<text class="lm-note' + (dimLine(v.key) ? ' dim' : '') + '"' + (v.def.spoil ? ' data-spoil="' + esc(v.last.id) + '"' : '') + ' x="' + f1(e0[0] + 6) + '" y="' + f1(e0[1] + 4) + '">' + esc(v.stop) + '</text>');
                } else {
                    var t0 = P(last.a, last.b), t1 = P(last.a + sp * 1.3, last.b);
                    out.push('<path class="' + cls + ' tail"' + attr + ' style="stroke:' + lineColor(v, v.last) + '" d="M' + f1(t0[0]) + ' ' + f1(t0[1]) + 'L' + f1(t1[0]) + ' ' + f1(t1[1]) + '"/>');
                }
                // The line's name where it starts.
                if (H) {
                    var nameAt = v.fork ? null : P(first.a - sp * 0.9 - 8, first.b);
                    if (nameAt) {
                        notes.push('<g class="lm-name' + (dimLine(v.key) ? ' dim' : '') + '" data-focus="' + v.key + '">' +
                            '<text text-anchor="end" x="' + f1(nameAt[0]) + '" y="' + f1(nameAt[1] - 2) + '" style="fill:' + lineColor(v, v.stops[0]) + '">' + esc(v.def.short || v.def.name) + '</text>' +
                            (v.origin && v.origin !== (v.def.short || v.def.name) ? '<text class="sub" text-anchor="end" x="' + f1(nameAt[0]) + '" y="' + f1(nameAt[1] + 11) + '">' + esc(v.origin) + '</text>' : '') +
                            '</g>');
                    } else {
                        var nm = P(first.a + forkNameA(v) - lay.pts[v.stops[0].key].a - 4, first.b);   // moves with the line while it animates
                        notes.push('<text class="lm-name-inline' + (dimLine(v.key) ? ' dim' : '') + '" data-focus="' + v.key + '" x="' + f1(nm[0] + 4) + '" y="' + f1(nm[1] + (v.side < 0 ? -9 : 17)) + '" style="fill:' + lineColor(v, v.stops[0]) + '">' + esc(v.def.short || v.def.name) + '</text>');
                    }
                }
                // A line that gathers several worlds is drawn as a double line: a thin
                // groove in the page colour runs down the middle of every solid stretch.
                if (v.def.multi) {
                    var rails = [];
                    for (var r = from; r < out.length; r++) {
                        var p = out[r];
                        if (p.indexOf('<path class="lm-line') !== 0 || /\b(soon|gap|quiet|tail)\b/.test(p.slice(0, p.indexOf('"', 13)))) continue;
                        rails.push(p.replace('<path class="lm-line', '<path class="lm-rail').replace(/style="stroke:[^"]*"/, ''));
                    }
                    out.push.apply(out, rails);
                }
            });
            out.push('</g>');

            // Crossovers, nods and jumps.
            out.push('<g class="lm-events">');
            var jumpsFrom = {}, stubN = {};
            vis.events.forEach(function (e) {
                var A = pts[e.from.key], B = pts[e.to.key];
                if (!A || !B) return;
                var col = lineColor(vis.byLine[e.from.line.key], e.from);
                var dim = anyFocus() && !focusSet[e.from.line.key] && !focusSet[e.to.line.key];
                var d, mid;
                var backward = B.a <= A.a;
                var evId = esc(e.from.key + '>' + e.to.key);
                // A link that spans much of the map is drawn as two short stubs, one at each end,
                // each naming the other end. The whole arc shows when either end is hovered or
                // either line is picked, so the map doesn't fill up with long crossing curves.
                if (H && Math.abs(B.a - A.a) > sp * 14) {
                    var show = anyFocus() && (!!focusSet[e.from.line.key] || !!focusSet[e.to.line.key]);
                    var up = B.b < A.b ? -1 : B.b > A.b ? 1 : (A.b <= lay.b0 ? -1 : 1);
                    var hh = Math.min(lay.laneGap * 3, 90 + Math.abs(A.a - B.a) * 0.02);
                    var bb = Math.min(A.b, B.b) - hh;
                    if (up > 0 && !backward) bb = null;
                    var full = bb == null
                        ? mv([A.a, A.b], P) + bez([A.a, A.b], [A.a + sp * 3, A.b], [B.a - sp * 3, B.b], [B.a, B.b], P)
                        : mv([A.a, A.b], P) + bez([A.a, A.b], [A.a, bb], [B.a, bb], [B.a, B.b], P);
                    out.push('<path class="lm-ev long ' + e.kind + (show ? ' show' : '') + (dim ? ' dim' : '') + '" data-ev="' + evId + '" style="stroke:' + col + '" d="' + full + '"/>');
                    [[A, B, 1, e.to], [B, A, -1, e.from]].forEach(function (q) {
                        var S = q[0], end = q[3];
                        var g = stubGeom(e, q, stubN, sp), dirA = g.dirA, ea = g.ea, eb = g.eb;
                        var sd = mv([S.a, S.b], P) + bez([S.a, S.b], [S.a + dirA * sp * 0.5, S.b], [ea - dirA * sp * 0.4, eb], [ea, eb], P);
                        var ep = P(ea, eb);
                        out.push('<path class="lm-ev stub ' + e.kind + (dim ? ' dim' : '') + '" data-ev="' + evId + '" style="stroke:' + col + '" d="' + sd + '"/>');
                        out.push('<path class="lm-ev-hit" data-ev="' + evId + '" d="' + sd + '"/>');
                        var tl = g.text, tpos = stubPlace[evId + '|' + q[2]];
                        var tp = tpos ? P(ea + tpos.side * 6, eb + tpos.dy) : null;
                        out.push('<g class="lm-stub' + (dim ? ' dim' : '') + '" data-ev="' + evId + '" data-go="' + esc(end.key) + '">' +
                            '<circle cx="' + f1(ep[0]) + '" cy="' + f1(ep[1]) + '" r="3" style="fill:' + col + '"/>' +
                            // Words pushed away from their end by the names around it are tied back to it.
                            (tpos && Math.abs(tpos.dy) > 13 ? '<path class="lead" style="stroke:' + col + '" d="M' + f1(ep[0]) + ' ' + f1(ep[1]) + 'L' + f1(tp[0] - tpos.side * 2) + ' ' + f1(tp[1] - (tpos.dy > 0 ? 5 : -5)) + '"/>' : '') +
                            (tpos ? '<text x="' + f1(tp[0]) + '" y="' + f1(tp[1] + 3.5) + '" text-anchor="' + (tpos.side > 0 ? 'start' : 'end') + '">' + esc(tl) + '</text>' : '') + '</g>');
                    });
                    return;
                }
                if (e.kind === 'jump' || backward) {
                    var arc = arcOf(e, A, B, jumpsFrom), sgn = arc.sgn, h = arc.h, sb = arc.sb;
                    d = mv([A.a, A.b], P) + bez([A.a, A.b], [A.a, A.b + sb * h * 1.3], [B.a, B.b + sb * h * 1.3], [B.a, B.b], P);
                    mid = P(arc.mid[0], arc.mid[1]);
                } else {
                    var k = Math.min(Math.max((B.a - A.a) * 0.5, sp * 0.7), sp * 3.2);
                    d = mv([A.a, A.b], P) + bez([A.a, A.b], [A.a + k, A.b], [B.a - k, B.b], [B.a, B.b], P);
                    mid = P((A.a + B.a) / 2, (A.b + B.b) / 2);
                }
                out.push('<path class="lm-ev ' + e.kind + (dim ? ' dim' : '') + '" data-ev="' + esc(e.from.key + '>' + e.to.key) + '" style="stroke:' + col + '" d="' + d + '"/>');
                out.push('<path class="lm-ev-hit" data-ev="' + esc(e.from.key + '>' + e.to.key) + '" d="' + d + '"/>');
                if (e.kind === 'jump' && H && e.label) {
                    out.push('<text class="lm-jump-t' + (dim ? ' dim' : '') + '" data-spoil="' + esc(e.from.id + ' ' + e.to.id) + '" text-anchor="middle" x="' + f1(mid[0]) + '" y="' + f1(mid[1] + (sgn < 0 ? -4 : 12)) + '">' + esc(e.label) + '</text>');
                }
            });
            out.push('</g>');
            if (H) out.push('<g class="lm-notes">' + notes.join('') + '</g>');

            // Stops.
            out.push('<g class="lm-stops">');
            var dotHits = [];
            lay.all.forEach(function (s) {
                var p = pts[s.key];
                if (!p) return;
                var q = P(p.a, p.b);
                var v = vis.byLine[s.line.key];
                var col = lineColor(v, s);
                var big = s.t.main && (!s.t.universe) ? 1 : 0;
                var r = inter[s.key] ? 7.5 : big ? 6.5 : 4.6;
                if (!H) r = inter[s.key] ? 6.5 : big ? 5.6 : 4.2;
                var out1 = released(s.t), w = out1 && watched(s.id);
                var cls = 'lm-st' + (w ? ' done' : '') + (out1 ? '' : ' soon') + (inter[s.key] ? ' inter' : '') + (big ? ' key' : '') +
                    (dimLine(v.key) ? ' dim' : '') + (selected === s.key ? ' sel' : '') + (p.fresh ? ' fresh' : '');
                var label = s.label + ', ' + fmt(s.t) + ', ' + (v.def.short || v.def.name) + (out1 ? (w ? ', watched' : ', not watched') : ', not out yet');
                out.push('<g class="' + cls + '" data-k="' + esc(s.key) + '" tabindex="' + (s.key === rover ? 0 : -1) + '" role="button" aria-label="' + esc(label) + '" style="--c:' + col + (p.fresh ? ';opacity:' + fade : '') + '">' +
                    '<circle class="hit" cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + (H ? 13 : 15) + '"/>' +
                    (inter[s.key] ? '<circle class="ring" cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + (r + 3.5) + '"/>' : '') +
                    '<circle class="dot" cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + r + '"/>' +
                    (H ? (dotHits.push('<circle class="dhit" data-k="' + esc(s.key) + '" cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + (r + 2) + '"/>'), '') : '') +
                    (w ? '<path class="tick" d="M' + f1(q[0] - r * 0.45) + ' ' + f1(q[1]) + 'l' + f1(r * 0.33) + ' ' + f1(r * 0.33) + 'l' + f1(r * 0.6) + ' -' + f1(r * 0.66) + '"/>' : '') +
                    '</g>');
            });
            out.push('</g>');

            // Names.
            out.push('<g class="lm-labels">');
            if (H) {
                lay.all.forEach(function (s) {
                    var lp = labelPlace[s.key], p = pts[s.key];
                    if (!lp || !p) return;
                    var v = vis.byLine[s.line.key];
                    var x = p.a + 6, y = p.b + lp.dir * 9;
                    var rot = lp.dir < 0 ? -38 : 38;
                    var dy = lp.dir < 0 ? 0 : 9;
                    out.push('<text class="lm-label' + (s.t.main && !s.t.universe ? ' key' : '') + (released(s.t) ? '' : ' soon') + (dimLine(v.key) ? ' dim' : '') +
                        (selected === s.key ? ' sel' : '') + '" data-k="' + esc(s.key) + '" transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + rot + ')" y="' + dy + '"' +
                        (p.fresh ? ' style="opacity:' + fade + '"' : '') + '>' + esc(lp.text) + '</text>');
                });
            } else {
                var lx = 46 + lay.lenB + 6;
                var room = W - lx - 40;
                var rowNotes = listNotes();
                lay.all.forEach(function (s) {
                    var p = pts[s.key];
                    if (!p) return;
                    var v = vis.byLine[s.line.key];
                    var y = p.a;
                    var out1 = released(s.t), w = out1 && watched(s.id);
                    var meta = [released(s.t) ? (spec.axis === 'release' ? String(parts(s.t).y) : (s.t.setIn || String(parts(s.t).y))) : fmt(s.t)];
                    if (v.side !== 0 || vis.lines.length > 1) meta.push(v.def.short || v.def.name);
                    if (s === v.stops[0] && v.origin && v.origin !== meta[0]) meta.push(v.origin);
                    if (inter[s.key]) meta.push(inter[s.key] + ' lines meet');
                    var dim = dimLine(v.key) ? ' dim' : '';
                    // Rows are taller on a narrow screen, so a long title can take two lines.
                    var gl = o.grow && o.grow[s.key] && o.grow[s.key].lines;
                    var tl = wrapN(s.label, room, LIST_FONT, gl || baseLines());
                    var nt = rowNotes[s.key], nls = noteLines(nt, room);
                    var rowH = (o.sp >= 50 ? 46 : 34) + Math.max(0, tl.length - baseLines()) * 15 + nls.length * 13;
                    var ty = y - 2 - (tl.length - 1) * 7.5 - nls.length * 6.5;
                    var my = ty + (tl.length - 1) * 15 + 14;
                    out.push('<g class="lm-row' + dim + (selected === s.key ? ' sel' : '') + (p.fresh ? ' fresh' : '') + '" data-k="' + esc(s.key) + '"' + (p.fresh ? ' style="opacity:' + fade + '"' : '') + '>' +
                        '<rect class="row-hit" x="' + f1(lx - 4) + '" y="' + f1(y - rowH / 2) + '" width="' + f1(W - lx) + '" height="' + rowH + '" rx="8"/>' +
                        '<path class="lead" d="M' + f1(P(p.a, p.b)[0] + 8) + ' ' + f1(y) + 'H' + f1(lx - 2) + '"/>' +
                        '<text class="lm-vt' + (s.t.main && !s.t.universe ? ' key' : '') + (out1 ? '' : ' soon') + '" x="' + f1(lx) + '" y="' + f1(ty) + '">' +
                            (tl.length > 1 ? tl.map(function (l, j) { return '<tspan x="' + f1(lx) + '"' + (j ? ' dy="15"' : '') + '>' + esc(l) + '</tspan>'; }).join('') : esc(tl[0])) + '</text>' +
                        (nls.length ? '<text class="lm-vn"' + (nt.ids.length ? ' data-spoil="' + esc(nt.ids.join(' ')) + '"' : '') + ' x="' + f1(lx) + '" y="' + f1(my + 13) + '">' +
                            nls.map(function (l, j) { return '<tspan x="' + f1(lx) + '"' + (j ? ' dy="13"' : '') + '>' + esc(l) + '</tspan>'; }).join('') + '</text>' : '') +
                        '<text class="lm-vm" x="' + f1(lx) + '" y="' + f1(my) + '"><tspan style="fill:' + lineColor(v, s) + '">●</tspan> ' + esc(fit(meta.join(' · '), room - 14, '500 11px "DM Sans", system-ui')) + '</text>' +
                        (out1 ? '<g class="vtog' + (w ? ' on' : '') + '" data-toggle="' + esc(s.key) + '" role="button" tabindex="' + (s.key === rover ? 0 : -1) + '" aria-label="' + esc((w ? 'Watched: ' : 'Mark as watched: ') + s.label) + '" aria-pressed="' + w + '">' +
                            '<rect class="vt-hit" x="' + f1(W - 36) + '" y="' + f1(y - 17) + '" width="36" height="34" rx="8"/>' +
                            '<circle cx="' + f1(W - 18) + '" cy="' + f1(y) + '" r="11"/>' +
                            '<path d="M' + f1(W - 23) + ' ' + f1(y) + 'l3.5 3.5l6.5 -7"/></g>' : '') +
                        '</g>');
                });
            }
            out.push('</g>');
            // Each stop's dot stays clickable even where a neighbour's name runs over it.
            if (dotHits.length) out.push('<g class="lm-dothits" aria-hidden="true">' + dotHits.join('') + '</g>');
            repainting = true;
            svg.innerHTML = out.join('');
            repainting = false;
            if (back) { var n2 = svg.querySelector(back); if (n2) n2.focus({ preventScroll: true }); }
        }
        function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }

        /* Legend: one chip per line on the map, with how much of it is watched. */
        // The colours a line is drawn in: one, or (coloured by phase or era) each one it passes through.
        function lineColors(v) {
            if (!v.def.colorBy) return [v.def.color];
            var seen = [];
            v.stops.forEach(function (s) { var c = lineColor(v, s); if (seen.indexOf(c) === -1) seen.push(c); });
            return seen.length ? seen : [v.def.color];
        }
        function paintLegend() {
            // The chips are made again, so a chip that had keyboard focus gets it back.
            var act = document.activeElement, back = act && legend.contains(act) ? act.getAttribute('data-line') : null;
            legend.innerHTML = '';
            var tot = 0, done = 0;
            vis.lines.forEach(function (v) {
                var rel = v.stops.filter(function (s) { return released(s.t); });
                var w = rel.filter(function (s) { return watched(s.id); }).length;
                var cols = lineColors(v);
                var b = el('button', 'lm-lg' + (focusSet[v.key] ? ' on' : '') + (v.def.multi ? ' multi' : ''),
                    '<i' + (cols.length > 1 ? ' style="background:linear-gradient(90deg,' + cols.join(',') + ')"' : '') + '></i><span>' + esc(v.def.short || v.def.name) + '</span> <small>' + w + '/' + rel.length + '</small><span class="sr-only"> watched</span>');
                b.type = 'button';
                b.setAttribute('data-line', v.key);
                b.style.setProperty('--c', cols[0]);
                b.setAttribute('aria-pressed', String(!!focusSet[v.key]));
                b.title = v.def.name + (v.def.multi ? ' (a group of separate worlds)' : '') + (cols.length > 1 ? (v.def.colorBy === 'era' ? ': coloured by era' : ': coloured by phase') : '');
                b.addEventListener('click', function () { setFocus(v.key); });
                legend.appendChild(b);
            });
            if (anyFocus()) {
                var clr = el('button', 'lm-lg clear', '<span>Show all</span>');
                clr.type = 'button';
                clr.setAttribute('data-line', '*');
                clr.title = 'Show every line again';
                clr.addEventListener('click', function () { setFocus(null); });
                legend.appendChild(clr);
            }
            if (back) {
                var nb = legend.querySelector('[data-line="' + cssEsc(back) + '"]') || legend.querySelector('.lm-lg');
                if (nb) nb.focus({ preventScroll: true });
            }
            fadeLegend();
            var seen = {};
            lay.all.forEach(function (s) {
                if (seen[s.id] || !released(s.t)) return;
                seen[s.id] = true; tot++;
                if (watched(s.id)) done++;
            });
            prog.innerHTML = '<span class="cp-bar"><i style="width:' + (tot ? Math.round(done / tot * 100) : 0) + '%"></i></span><span>' + done + ' of ' + tot + ' watched</span>';
        }
        // On a phone the chips scroll sideways; a soft edge shows there are more.
        function fadeLegend() {
            var more = legend.scrollWidth - legend.clientWidth > 2;
            legend.classList.toggle('fade-r', more && legend.scrollLeft < legend.scrollWidth - legend.clientWidth - 2);
            legend.classList.toggle('fade-l', more && legend.scrollLeft > 2);
        }
        legend.addEventListener('scroll', fadeLegend, { passive: true });
        // Picking lines: each tap adds or removes one line, so several can be picked at once.
        function anyFocus() { for (var k in focusSet) if (focusSet[k]) return true; return false; }
        function dimLine(k) { return anyFocus() && !focusSet[k]; }
        function setFocus(k) {
            var adding = false;
            if (k == null) focusSet = {};
            else if (focusSet[k]) delete focusSet[k];
            else { focusSet[k] = true; adding = true; }
            paintLegend();
            paint(lay.pts, 1);
            if (adding) {
                var v = vis.byLine[k];
                // Only moves the view when none of the line is in sight, and then to its nearest stop.
                if (v && !lineInView(v)) flyTo(nearestStop(v), false);
            }
        }
        // The part of the drawing in sight, in axis units: [from, to] along the time axis.
        function viewSpan() {
            if (orient === 'h') return [scroller.scrollLeft, scroller.scrollLeft + scroller.clientWidth];
            var r = stage.getBoundingClientRect();
            return [-r.top, -r.top + window.innerHeight];
        }
        function lineInView(v) {
            var sp = viewSpan();
            return v.stops.some(function (s) { var p = lay.pts[s.key]; return p && p.a >= sp[0] + 10 && p.a <= sp[1] - 10; });
        }
        function nearestStop(v) {
            var sp = viewSpan(), mid = (sp[0] + sp[1]) / 2, best = v.stops[0].key, bd = Infinity;
            v.stops.forEach(function (s) { var p = lay.pts[s.key]; if (p && Math.abs(p.a - mid) < bd) { bd = Math.abs(p.a - mid); best = s.key; } });
            return best;
        }

        /* Moving the view */
        // How much of the window is clear: the details card covers the bottom of it when open.
        function clearH() {
            if (panel.hidden) return window.innerHeight;
            var t = panel.getBoundingClientRect().top;
            return t > 120 ? t : window.innerHeight;
        }
        function flyTo(k, pulse) {
            var p = lay.pts[k];
            if (!p) return;
            var beh = reduceMotion ? 'auto' : 'smooth';
            atToday = false;
            if (orient === 'h') {
                scroller.scrollTo({ left: Math.max(0, p.a - scroller.clientWidth / 2), behavior: beh });
                var r = scroller.getBoundingClientRect(), room = clearH();
                var y = r.top + window.scrollY + p.b - room / 2;
                if (p.b + r.top < 60 || p.b + r.top > room - 40) window.scrollTo({ top: Math.max(0, y), behavior: beh });
            } else {
                var rr = stage.getBoundingClientRect();
                window.scrollTo({ top: Math.max(0, rr.top + window.scrollY + p.a - clearH() * 0.4), behavior: beh });
            }
            if (pulse) {
                var n = svg.querySelector('.lm-st[data-k="' + cssEsc(k) + '"]');
                if (n) { n.classList.remove('pulse'); void n.getBoundingClientRect(); n.classList.add('pulse'); }
            }
        }
        // Keeps a stop in sight above the details card (on a phone the card covers much of the screen).
        function keepClear(k) {
            var n = svg.querySelector('.lm-st[data-k="' + cssEsc(k) + '"] .dot');
            if (!n || panel.hidden) return;
            var r = n.getBoundingClientRect(), top = panel.getBoundingClientRect().top;
            if (r.bottom <= top - 12) return;
            // Not so far that a small window tucks it under the fixed header instead.
            var hd = document.querySelector('.site-header'), over = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
            var by = Math.min(r.bottom - top + Math.min(80, top / 3), Math.max(r.bottom - top + 4, r.top - over - 8));
            window.scrollBy({ top: by, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
        function scrollToToday(smooth) {
            if (lay.today == null) return;
            var beh = smooth && !reduceMotion ? 'smooth' : 'auto';
            if (orient === 'h') {
                atToday = true;
                todayOff = Math.abs(scroller.scrollLeft - todayX());
                scroller.scrollTo({ left: todayX(), behavior: beh });
            } else window.scrollTo({ top: Math.max(0, stage.getBoundingClientRect().top + window.scrollY + lay.today - window.innerHeight * 0.5), behavior: beh });
        }

        // Where the Map stands with today in view.
        function todayX() { return Math.max(0, Math.min(scroller.scrollWidth - scroller.clientWidth, lay.today - scroller.clientWidth * 0.7)); }

        /* Hover card */
        function showTip(k) {
            var s = model.byKey[k];
            if (!s || !lay.pts[k]) return;
            keepTip();
            tipEv = null;
            var v = vis.byLine[s.line.key];
            tip.innerHTML = '<b>' + esc(s.label) + '</b><small><i style="background:' + lineColor(v, s) + '"></i>' + esc(v.def.short || v.def.name) + ' · ' + esc(fmt(s.t)) + '</small>';
            tip.hidden = false;
            var p = lay.pts[k];
            var x = orient === 'h' ? p.a : p.b + 46, y = orient === 'h' ? p.b : p.a;
            var tw = tip.offsetWidth;
            tip.style.left = Math.max(4, Math.min(stage.clientWidth - tw - 4, x - tw / 2)) + 'px';
            tip.style.top = (y - tip.offsetHeight - 16) + 'px';
            highlight(k);
        }
        function hideTip() { keepTip(); tip.hidden = true; tipEv = null; highlight(null); }
        function highlight(k) {
            svg.classList.toggle('hl', !!k);
            // Works out which parts should glow, then only changes the ones that differ, so moving from
            // one stop to the next doesn't make the browser restyle the whole map.
            var want = [];
            function lit(sel) { svg.querySelectorAll(sel).forEach(function (n) { want.push(n); }); }
            if (k) {
                var s = model.byKey[k];
                var keys = {}; keys[k] = true;
                var lineK = s.line.key;
                vis.events.forEach(function (e) {
                    if (e.from.key === k || e.to.key === k) {
                        keys[e.from.key] = keys[e.to.key] = true;
                        lit('.lm-ev[data-ev="' + cssEsc(e.from.key + '>' + e.to.key) + '"],.lm-stub[data-ev="' + cssEsc(e.from.key + '>' + e.to.key) + '"]');
                    }
                });
                vis.lines.forEach(function (v) {
                    if ((v.merge && v.merge.to.key === k) || (v.fork && v.fork.from.key === k)) {
                        lit('.lm-line[data-line="' + v.key + '"],.lm-rail[data-line="' + v.key + '"]');
                    }
                });
                lit('.lm-line[data-line="' + lineK + '"],.lm-rail[data-line="' + lineK + '"]');
                Object.keys(keys).forEach(function (kk) { lit('[data-k="' + cssEsc(kk) + '"]'); });
            }
            var keep = new Set(want);
            svg.querySelectorAll('.lit').forEach(function (n) { if (!keep.has(n)) n.classList.remove('lit'); });
            want.forEach(function (n) { if (!n.classList.contains('lit')) n.classList.add('lit'); });
        }

        /* Details panel */
        // focusIt: move keyboard focus into the card (a person opened it from the keyboard);
        // noScroll: the caller moves the view itself.
        function openPanel(k, focusIt, noScroll) {
            var s = model.byKey[k];
            if (!s) return;
            var fresh = selected !== k || panel.hidden;
            selected = k;
            var v = vis.byLine[s.line.key];
            var t = s.t, out1 = released(t), w = out1 && watched(s.id);
            var meta = [fmt(t), (TYPES[t.type] || {}).label || t.type];
            var rt = runtime(t); if (rt) meta.push(rt);
            if (!t.universe && t.phase && PHASES[t.phase]) meta.push(PHASES[t.phase].label.replace('Phase 0', 'Phase '));
            var col = lineColor(v, s);
            var html = '<div class="lm-p-head"><span class="lm-p-line" style="--c:' + col + '"><i></i>' + esc(v.def.name) + '</span>' +
                '<button type="button" class="lm-p-x" aria-label="Close">×</button></div>' +
                '<h3>' + esc(t.title) + (t.main && !t.universe ? ' <span class="lm-p-key">Essential</span>' : '') + '</h3>' +
                '<p class="lm-p-meta">' + esc(meta.join(' · ')) + '</p>' +
                (t.setIn ? '<p class="lm-p-set">Set in: ' + esc(t.setIn) + '</p>' : '') +
                ((t.note || t.why) ? '<p class="lm-p-note" data-spoil="' + esc(t.note || !(t.to && t.to.length) ? s.id : t.to.join(' ')) + '">' + esc(t.note || t.why) + '</p>' : '');
            var links = [];
            vis.events.forEach(function (e) {
                if (e.from.key === k) links.push({ to: e.to, label: e.label, kind: e.kind, out: true });
                else if (e.to.key === k) links.push({ to: e.from, label: e.label, kind: e.kind, out: false });
            });
            vis.lines.forEach(function (o2) {
                if (o2.merge && o2.merge.to.key === k) links.push({ to: o2.last, label: o2.merge.label || (o2.def.name + ' joins here'), kind: 'merge', out: false });
                if (o2.fork && o2.fork.from.key === k) links.push({ to: o2.stops[0], label: (o2.fork.label ? o2.fork.label + ': ' : '') + o2.def.name + ' branches off', kind: 'fork', out: true });
            });
            if (v.merge && v.last.key === k) links.push({ to: v.merge.to, label: v.merge.label, kind: 'merge', out: true });
            if (v.fork && v.stops[0].key === k) links.push({ to: v.fork.from, label: (v.fork.label || 'Branches off'), kind: 'fork', out: false });
            if (links.length) {
                var KIND = { cross: 'Crossover', nod: 'Nod', jump: 'Time travel', merge: 'Joins', fork: 'Branch' };
                html += '<ul class="lm-p-links">' + links.map(function (l) {
                    return '<li><button type="button" data-go="' + esc(l.to.key) + '"><span class="k ' + l.kind + '">' + KIND[l.kind] + '</span>' +
                        '<b>' + (l.out ? '→ ' : '← ') + esc(l.to.label) + '</b>' + (l.label ? '<small data-spoil="' + esc(s.id + ' ' + l.to.id) + '">' + esc(l.label) + '</small>' : '') + '</button></li>';
                }).join('') + '</ul>';
            }
            if (v.stop && v.last.key === k) html += '<p class="lm-p-set">The line ends here: <span' + (v.def.spoil ? ' data-spoil="' + esc(s.id) + '"' : '') + '>' + esc(v.stop) + '.</span></p>';
            html += '<div class="lm-p-foot">' + (out1
                ? '<button type="button" class="lm-p-watch' + (w ? ' on' : '') + '" aria-pressed="' + w + '">' + (w ? '✓ Watched' : 'Mark as watched') + '</button>'
                : '<span class="lm-p-soon">Out ' + esc(fmt(t)) + '</span>') + '</div>';
            // The card is written again, so a button in it that had focus gets it back.
            var act = document.activeElement, inPanel = act && act !== panel && panel.contains(act) ? act : null, back = null;
            if (inPanel) back = inPanel.classList.contains('lm-p-watch') ? '.lm-p-watch' : inPanel.classList.contains('lm-p-x') ? '.lm-p-x' :
                inPanel.getAttribute('data-go') ? '[data-go="' + cssEsc(inPanel.getAttribute('data-go')) + '"]' : null;
            var hadFocus = !!inPanel || act === panel;
            panel.innerHTML = html;
            panel.hidden = false;
            panel.setAttribute('aria-label', 'Details: ' + t.title);
            panel.style.setProperty('--c', col);
            panel.querySelector('.lm-p-x').addEventListener('click', function () { closePanel(true); });
            var wb = panel.querySelector('.lm-p-watch');
            if (wb) wb.addEventListener('click', function () { setWatched(s.id, !watched(s.id)); });
            panel.querySelectorAll('[data-go]').forEach(function (b) {
                b.addEventListener('click', function () { var g = b.dataset.go; openPanel(g, false, true); flyTo(g, true); });
            });
            setRover(k);
            paint(lay.pts, 1);
            var nb = back && panel.querySelector(back);
            if (nb) nb.focus({ preventScroll: true });
            else if (hadFocus || focusIt) panel.focus({ preventScroll: true });
            if (fresh && !noScroll) requestAnimationFrame(function () { keepClear(k); });
        }
        function closePanel(refocus) {
            var k = selected;
            selected = null;
            panel.hidden = true;
            if (refocus && k && lay && lay.pts[k]) rover = k;
            if (lay) paint(lay.pts, 1);
            if (refocus && k) { var n = svg.querySelector('.lm-st[data-k="' + cssEsc(k) + '"]'); if (n) n.focus({ preventScroll: true }); }
        }
        // Moves the one stop in the Tab order, without drawing the map again.
        function setRover(k) {
            if (!k || k === rover) return;
            svg.querySelectorAll('.lm-st[tabindex="0"],[data-toggle][tabindex="0"]').forEach(function (n) { n.setAttribute('tabindex', '-1'); });
            rover = k;
            svg.querySelectorAll('.lm-st[data-k="' + cssEsc(k) + '"],[data-toggle="' + cssEsc(k) + '"]').forEach(function (n) { n.setAttribute('tabindex', '0'); });
        }

        /* Pointer and keyboard */
        var rover = null, repainting = false, tipEv = null;
        svg.addEventListener('pointerover', function (e) {
            var g = e.target.closest('[data-k]');
            if (g && e.pointerType !== 'touch') showTip(g.getAttribute('data-k'));
            var ev = e.target.closest('.lm-ev-hit');
            if (!ev) ev = e.target.closest('.lm-stub');
            if (ev && e.pointerType !== 'touch') showEventTip(ev.getAttribute('data-ev'), e);
        });
        svg.addEventListener('pointerout', function (e) {
            if (e.pointerType === 'touch') return;
            var g = e.target.closest('[data-k],.lm-ev-hit,.lm-stub');
            // The card is put away just before the next frame, not at once. Moving straight onto the next
            // stop then simply swaps the card, which looks the same but saves restyling the whole map twice.
            if (g && !(e.relatedTarget && g.contains(e.relatedTarget)) && !hidePending) hidePending = requestAnimationFrame(function () { hidePending = null; hideTip(); });
        });
        var hidePending = null;
        function keepTip() { if (hidePending) { cancelAnimationFrame(hidePending); hidePending = null; } }
        function showEventTip(id, pe) {
            var parts2 = id.split('>');
            var ev = vis.events.filter(function (e) { return e.from.key === parts2[0] && e.to.key === parts2[1]; })[0];
            if (!ev) return;
            keepTip();
            var KINDS = { cross: 'Crossover', nod: 'Nod', jump: 'Time travel' };
            tip.innerHTML = '<b data-spoil="' + esc(ev.from.id + ' ' + ev.to.id) + '">' + esc(ev.label || KINDS[ev.kind] || '') + '</b><small>' + esc(ev.from.label) + ' → ' + esc(ev.to.label) + '</small>';
            tip.hidden = false;
            tipEv = id;
            var A = lay.pts[ev.from.key], B = lay.pts[ev.to.key];
            var x = orient === 'h' ? (A.a + B.a) / 2 : (A.b + B.b) / 2 + 46, y = orient === 'h' ? Math.min(A.b, B.b) : (A.a + B.a) / 2;
            if (pe && pe.clientX != null) { var r0 = svg.getBoundingClientRect(); x = pe.clientX - r0.left; y = pe.clientY - r0.top - 4; }
            tip.style.left = Math.max(4, Math.min(stage.clientWidth - tip.offsetWidth - 4, x - tip.offsetWidth / 2)) + 'px';
            tip.style.top = (y - tip.offsetHeight - 14) + 'px';
            highlight(ev.from.key);
        }
        var dragged = false;
        svg.addEventListener('click', function (e) {
            if (dragged) { dragged = false; return; }
            var st0 = e.target.closest('.lm-stub[data-go]');
            if (st0) { hideTip(); var g0 = st0.getAttribute('data-go'); openPanel(g0, false, true); flyTo(g0, true); return; }
            var tg = e.target.closest('[data-toggle]');
            if (tg) { var s0 = model.byKey[tg.getAttribute('data-toggle')]; setWatched(s0.id, !watched(s0.id)); return; }
            var g = e.target.closest('[data-k]');
            if (g) { hideTip(); openPanel(g.getAttribute('data-k')); return; }
            var nm = e.target.closest('[data-focus]');
            if (nm) { setFocus(nm.getAttribute('data-focus')); return; }
            // A tap on a crossover or a jump says what it is (a touch screen has no hover).
            var evh = e.target.closest('.lm-ev-hit');
            if (evh) { var id = evh.getAttribute('data-ev'); if (tipEv === id && !tip.hidden) hideTip(); else showEventTip(id, e); return; }
            if (!tip.hidden) hideTip();
        });
        // Arrow keys step through the stops in order; Home and End go to the first and the last.
        function stepTo(k, toToggle) {
            setRover(k);
            var n = (toToggle && svg.querySelector('[data-toggle="' + cssEsc(k) + '"]')) || svg.querySelector('.lm-st[data-k="' + cssEsc(k) + '"]');
            if (n) n.focus({ preventScroll: true });
            flyTo(k, false);
        }
        svg.addEventListener('keydown', function (e) {
            var tg = e.target.closest('[data-toggle]');
            if (tg && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); var s0 = model.byKey[tg.getAttribute('data-toggle')]; setWatched(s0.id, !watched(s0.id)); return; }
            var g = tg || e.target.closest('.lm-st[data-k]');
            if (!g) return;
            var k = g.getAttribute('data-k') || g.getAttribute('data-toggle');
            if (!tg && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPanel(k, true); return; }
            var i = lay.all.findIndex(function (s) { return s.key === k; }), n = null;
            var nextKeys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
            if (nextKeys[e.key]) n = lay.all[i + nextKeys[e.key]];
            else if (e.key === 'Home') n = lay.all[0];
            else if (e.key === 'End') n = lay.all[lay.all.length - 1];
            else return;
            e.preventDefault();
            if (n) stepTo(n.key, !!tg);
        });
        // On the stage: a focus listener on the <svg> makes some browsers stop there with the Tab key.
        stage.addEventListener('focusin', function (e) {
            var g = e.target.closest('.lm-st[data-k]'), tg = e.target.closest('[data-toggle]');
            // The hover card is for the keyboard here: a tap or a click opens the details card instead.
            if (g) { setRover(g.getAttribute('data-k')); if (g.matches(':focus-visible')) showTip(g.getAttribute('data-k')); }
            else if (tg) setRover(tg.getAttribute('data-toggle'));
        });
        // While the map is drawn again its focused stop is briefly gone; that is not leaving it.
        stage.addEventListener('focusout', function () { if (!repainting) hideTip(); });
        panel.tabIndex = -1;
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !e.defaultPrevented) {
                if (pickPanel && !pickPanel.hidden) { openPicker(false); pickBtn.focus(); }
                else if (!panel.hidden) closePanel(true);
                else if (!tip.hidden && tipEv) hideTip();
                else if (anyFocus()) setFocus(null);
            }
        });
        // Tabbing on to the links at the foot of the page puts the card away, or it would cover them.
        document.addEventListener('focusin', function (e) {
            if (!panel.hidden && e.target.matches(':focus-visible') && e.target.closest('.about, .site-footer')) closePanel();
        });
        // Drag to pan the Map with a mouse: sideways in its frame, and up and down the page when
        // the map is taller than the window.
        var drag = null;
        scroller.addEventListener('pointerdown', function (e) {
            if (e.pointerType !== 'mouse' || orient !== 'h' || e.button !== 0) return;
            if (e.target.closest('[data-k],[data-focus],[data-toggle],.lm-stub')) return;
            drag = { x: e.clientX, y: e.clientY, l: scroller.scrollLeft, t: window.scrollY, tall: stage.offsetHeight > window.innerHeight - 40, moved: false };
            scroller.classList.add('grab');
        });
        window.addEventListener('pointermove', function (e) {
            if (!drag) return;
            var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
            scroller.scrollLeft = drag.l - dx;
            if (drag.tall) window.scrollTo(window.scrollX, drag.t - dy);
        });
        window.addEventListener('pointerup', function () {
            if (!drag) return;
            // The click that ends a drag is not a tap on what lies under it. If the button comes up
            // outside the map no click follows, so the mark is cleared once this event is over.
            if (drag.moved) { dragged = true; setTimeout(function () { dragged = false; }, 0); }
            drag = null; scroller.classList.remove('grab');
        });
        // Zoom with a pinch, or with Ctrl and the wheel (a trackpad pinch), round the fingers or the pointer.
        var wheelZ = null, wheelAt = 0, wheelT = null;
        scroller.addEventListener('wheel', function (e) {
            if (!e.ctrlKey || orient !== 'h') return;
            e.preventDefault();
            var r = scroller.getBoundingClientRect();
            wheelZ = Math.max(0.55, Math.min(2.2, (wheelZ || zoom) * Math.exp(-e.deltaY * 0.0025)));
            wheelAt = e.clientX - r.left;
            clearTimeout(wheelT);
            wheelT = setTimeout(function () { var z = wheelZ; wheelZ = null; setZoom(z, wheelAt); }, 90);
        }, { passive: false });
        var touches = {}, pinch = null;
        scroller.addEventListener('pointerdown', function (e) {
            if (e.pointerType !== 'touch' || orient !== 'h') return;
            touches[e.pointerId] = [e.clientX, e.clientY];
            var ids = Object.keys(touches);
            if (ids.length === 2) {
                var a = touches[ids[0]], b = touches[ids[1]], r = scroller.getBoundingClientRect();
                pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: 1, at: (a[0] + b[0]) / 2 - r.left };
                stage.style.transformOrigin = (scroller.scrollLeft + pinch.at) + 'px 50%';
            }
        });
        scroller.addEventListener('pointermove', function (e) {
            if (!touches[e.pointerId]) return;
            touches[e.pointerId] = [e.clientX, e.clientY];
            if (!pinch) return;
            var ids = Object.keys(touches), a = touches[ids[0]], b = touches[ids[1]];
            pinch.k = Math.max(0.55 / zoom, Math.min(2.2 / zoom, Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d0));
            stage.style.transform = 'scale(' + pinch.k + ')';
        });
        function endTouch(e) {
            if (!touches[e.pointerId]) return;
            delete touches[e.pointerId];
            if (pinch && Object.keys(touches).length < 2) {
                var p = pinch; pinch = null;
                stage.style.transform = ''; stage.style.transformOrigin = '';
                if (Math.abs(p.k - 1) > 0.04) setZoom(zoom * p.k, p.at);
            }
        }
        scroller.addEventListener('pointerup', endTouch);
        scroller.addEventListener('pointercancel', endTouch);

        // Follow watched marks made anywhere.
        function onMarks() {
            if (!lay) return;
            paintLegend(); paint(lay.pts, 1);
            if (selected) openPanel(selected);
            if (opts.onChange) opts.onChange();
        }
        window.addEventListener('mcu-watched', onMarks);
        window.addEventListener('storage', function (e) { if (!e.key || e.key.indexOf('mcu-global-') === 0) onMarks(); });
        // A map left open past midnight: what came out that day can be ticked, and Today moves on.
        var day = new Date().toDateString();
        function newDay() {
            var d = new Date().toDateString(), l0 = scroller.scrollLeft;
            if (d === day || !lay || !scroller.clientWidth) return;
            day = d;
            rebuild(false);
            scroller.scrollLeft = l0;
        }
        document.addEventListener('visibilitychange', newDay);
        setInterval(newDay, 60000);
        window.addEventListener('resize', fadeLegend);
        // The List fits its frame, so it is drawn again when that changes, also when the map was
        // out of sight at the time (another chart style was showing).
        function onWidth() {
            var w = scroller.clientWidth;
            if (!w || w === lastW) return;
            if (orient === 'v') { rebuild(false); return; }
            lastW = w;
            if (atToday) scrollToToday(false);
            // Only when it was pushed: setting the place also stops a glide under way.
            else if (place != null && Math.abs(scroller.scrollLeft - place) > 1) scroller.scrollLeft = place;
            rest = scroller.scrollLeft;
        }
        // The Map's sideways place. Turning a phone can push a map near its end to the left; turning
        // it back brings the place back, unless the map was moved in between.
        // A map that was left at today stays there at any width, until it is moved away.
        var place = null, rest = -9, atToday = false, todayOff = 0;
        scroller.addEventListener('scroll', function () {
            var at = scroller.scrollLeft;
            if (orient !== 'h' || !scroller.clientWidth || Math.abs(at - rest) <= 1) return;
            // Pushed to its end by a wider frame, not moved by anyone.
            if (scroller.clientWidth !== lastW && at >= scroller.scrollWidth - scroller.clientWidth - 1) return;
            rest = -9;
            place = at;
            if (!atToday || scroller.clientWidth !== lastW) return;
            var off = Math.abs(at - todayX());
            if (off > todayOff + 1) atToday = false;
            todayOff = off;
        }, { passive: true });
        // Tabbing into the Map lands on a stop in view, not on its first stop far off to the left,
        // which would scroll the Map away from where it was opened (at today, say).
        var roverT = null;
        scroller.addEventListener('scroll', function () {
            if (orient !== 'h' || svg.contains(document.activeElement)) return;
            clearTimeout(roverT);
            roverT = setTimeout(function () {
                if (svg.contains(document.activeElement)) return;
                var box = scroller.getBoundingClientRect(), cur = rover && svg.querySelector('.lm-st[data-k="' + cssEsc(rover) + '"]');
                function inView(n) { var r = n.getBoundingClientRect(); return r.width && r.left >= box.left && r.right <= box.right; }
                if (cur && inView(cur)) return;
                var all = svg.querySelectorAll('.lm-st[data-k]');
                var best = null, bx = Infinity;
                for (var i = 0; i < all.length; i++) { var x = all[i].getBoundingClientRect().left; if (x < bx && inView(all[i])) { best = all[i]; bx = x; } }
                if (best) setRover(best.getAttribute('data-k'));
            }, 120);
        }, { passive: true });
        // Loading the page again, or coming Back to it, opens the Map where it was.
        var PLACE = 'mcu-ui-place' + window.location.pathname + '#' + (opts.key || 'map'), back = null;
        try {
            var nav = window.performance.getEntriesByType('navigation')[0];
            if (nav && nav.type !== 'navigate') back = JSON.parse(window.sessionStorage.getItem(PLACE));
        } catch (e) { back = null; }
        if (!back || typeof back !== 'object') back = null;
        window.addEventListener('pagehide', function () {
            var at = scroller.clientWidth ? scroller.scrollLeft : place;
            try {
                if (orient !== 'h' || at == null) window.sessionStorage.removeItem(PLACE);
                else window.sessionStorage.setItem(PLACE, JSON.stringify(atToday ? { today: true } : at < 1 ? { x: 0 } : spotAt(at)));
            } catch (e) { /* it opens at its start */ }
        });
        function goBack() {
            if (back.today) { scrollToToday(false); return; }
            var ok = [back.p, back.n].every(function (k) { return !k || lay.pts[k]; });
            scroller.scrollLeft = back.x === 0 || !ok || typeof back.f !== 'number' ? 0 : spotX(back);
        }
        if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(onWidth); }).observe(scroller);
        else window.addEventListener('resize', onWidth);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
            widths = {}; nWidths = 0;
            var l0 = scroller.scrollLeft, s0 = l0 && orient === 'h' ? spotAt(l0) : null;
            rebuild(false);
            if (atToday && scroller.clientWidth) scrollToToday(false);
            else scroller.scrollLeft = s0 ? spotX(s0) : l0;
        });

        rebuild(false);
        if (orient === 'h' && (back || startToday)) {
            var open = back ? goBack : function () { scrollToToday(false); };
            open();
            requestAnimationFrame(open);
        }

        return {
            el: root,
            shown: function () {
                var seen = {}, list = [];
                (lay ? lay.all : []).forEach(function (s) { if (!seen[s.id]) { seen[s.id] = true; list.push(s.t); } });
                return list;
            },
            refresh: function () { rebuild(false); }
        };
    }

    window.MCULines = { mount: mount };

    // A page that is only a line map.
    var app = document.getElementById('app');
    if (app && app.dataset.view === 'lines' && window.MCU_LINES && window.MCU_LINES[app.dataset.lines]) {
        mount(app, window.MCU_LINES[app.dataset.lines], { key: app.dataset.lines });
    }
})();
