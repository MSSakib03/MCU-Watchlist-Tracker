/*
 * Achievement badges, worked out from the marks saved in this browser (nothing to tick by hand).
 * MCU_BADGES.state() lists every badge with whether it is earned and how far along it is.
 * MCU_BADGES.check(toast) is called after a change (site.js does it when a title is ticked):
 * it says "Badge unlocked" once for each badge earned since the last check. The badges already
 * announced are kept under `mcu-badges-seen`; the first check only notes them, so marks from
 * before badges existed don't set off a burst of messages.
 * Needs data.js and data-extended.js; the hours badges also need data-runtime.js, and the
 * Doomsday badge data-paths.js. A badge whose data isn't on the page is left as it was.
 * MCU_BADGES.totals() gives the titles watched and hours that My Profile shows.
 */
(function () {
    'use strict';
    var PREFIX = 'mcu-global-', SEEN = 'mcu-badges-seen';
    function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function put(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; /* blocked or full */ } }
    function watched(id) { return get(PREFIX + id + '-wt') === 'true'; }
    function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function released(t) {
        if (t.released === true) return true;
        var p = String(t.date).split('-').map(Number);
        if (p[2]) return new Date(p[0], p[1] - 1, p[2]) <= today();
        return (p[1] ? new Date(p[0], p[1], 0) : new Date(p[0], 11, 31)) < today();
    }
    function titles() { return (window.MCU_TITLES || []).concat(window.MCU_EXTENDED || []); }
    function uni(t) { return t.universe || 'mcu'; }
    function minutes(t) {
        var R = window.MCU_RUNTIME, v = R && R[t.id];
        if (v == null) return 0;
        return parseInt(String(v).replace('~', ''), 10) || 0;
    }

    // Each badge has its own look: a shape for its kind (round for milestones, a gem for the
    // phases, a shield for sagas and worlds, a rounded square for habits), a colour, and a
    // number or a small picture in the middle. profile.js draws it.
    var ICON = {
        six: 'stones',
        city: '<path d="M3 21V11l4-2v12M7 21V6l5-3v18M12 21V9l5 2v10M17 21v-6l4 1v5"/>',
        x: '<path d="M6 5l12 14M18 5 6 19"/>',
        web: '<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="7.5"/>',
        mask: '<path d="M5 4h14v7a7 7 0 0 1-14 0z"/><path d="M8 10h3M13 10h3M10 15h4"/>',
        crown: '<path d="M3 19h18M4 16 3 7l5 4 4-7 4 7 5-4-1 9z"/>',
        star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
        clap: '<path d="M3 10h18v10H3z"/><path d="m3 10 2.5-5.5 15 2.7-.8 2.8M8 5.2 6.8 9.8M13 6.2l-1.4 3.6M18 7l-1.6 3"/>',
        loop: '<path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"/><path d="M18 3v4h-4M6 21v-4h4"/>'
    };
    function look(cat, shape, hue, mark, icon) { return { cat: cat, shape: shape, hue: hue, mark: mark || '', icon: icon ? ICON[icon] : '' }; }
    function mix(o, l) { Object.keys(l).forEach(function (k) { o[k] = l[k]; }); return o; }
    // A badge for "every title in this set": done when each released one is watched.
    function setBadge(key, label, how, pick, l) {
        return mix({ key: key, label: label, how: how, set: pick }, l);
    }
    function countBadge(key, label, how, n, hue) { return mix({ key: key, label: label, how: how, count: n }, look('milestones', 'circle', hue, String(n))); }
    function hourBadge(key, label, how, h, hue) { return mix({ key: key, label: label, how: how, hours: h }, look('milestones', 'circle', hue, h + 'h')); }
    function phaseOnly(n) {
        return function (t) { return uni(t) === 'mcu' && t.phase === n && t.era !== 'alt' && (t.type === 'movie' || t.type === 'series'); };
    }
    var SPIDER_MCU = { m10: 1, m16: 1, m19_nwh: 1, o_sp4: 1 };
    var LIST = [
        countBadge('first', 'First title', 'Watch any title', 1, 'var(--hue-teal)'),
        countBadge('t10', '10 titles', 'Watch 10 titles', 10, 'var(--hue-sky)'),
        countBadge('t25', '25 titles', 'Watch 25 titles', 25, 'var(--hue-blue)'),
        countBadge('t50', '50 titles', 'Watch 50 titles', 50, 'var(--hue-indigo)'),
        countBadge('t100', '100 titles', 'Watch 100 titles', 100, 'var(--hue-violet)'),
        countBadge('t150', '150 titles', 'Watch 150 titles', 150, 'var(--hue-magenta)'),
        hourBadge('h24', 'A day of Marvel', 'Watch 24 hours in all', 24, 'var(--hue-amber)'),
        hourBadge('h100', '100 hours', 'Watch 100 hours in all', 100, 'var(--hue-orange)'),
        hourBadge('h250', '250 hours', 'Watch 250 hours in all', 250, 'var(--hue-red)'),
        setBadge('p1', 'Phase 1 done', 'Every Phase 1 film', phaseOnly(1), look('sagas', 'gem', 'var(--ph-1)', '1')),
        setBadge('p2', 'Phase 2 done', 'Every Phase 2 film', phaseOnly(2), look('sagas', 'gem', 'var(--ph-2)', '2')),
        setBadge('p3', 'Phase 3 done', 'Every Phase 3 film', phaseOnly(3), look('sagas', 'gem', 'var(--ph-3)', '3')),
        setBadge('p4', 'Phase 4 done', 'Every Phase 4 film and Disney+ series', phaseOnly(4), look('sagas', 'gem', 'var(--ph-4)', '4')),
        setBadge('p5', 'Phase 5 done', 'Every Phase 5 film and Disney+ series', phaseOnly(5), look('sagas', 'gem', 'var(--ph-5)', '5')),
        setBadge('p6', 'Phase 6 caught up', 'Every Phase 6 film and series that is out', phaseOnly(6), look('sagas', 'gem', 'var(--ph-6)', '6')),
        setBadge('infinity', 'Infinity Saga done', 'Every film from Phase 1 to Phase 3', function (t) {
            return uni(t) === 'mcu' && t.phase >= 1 && t.phase <= 3 && t.type === 'movie';
        }, look('sagas', 'shield', 'var(--gold)', '', 'six')),
        // The path ends with Doomsday itself (out 18 December 2026); being ready for it means
        // everything before it, so the film is not needed for the badge.
        setBadge('doomsday', 'Ready for Doomsday', 'Every title in the “Before Avengers: Doomsday” path that leads up to the film', null, look('sagas', 'shield', 'var(--hue-green)', '', 'mask')),
        setBadge('defenders', 'Defenders Saga done', 'Every Netflix Defenders season', function (t) { return t.type === 'defenders'; }, look('worlds', 'shield', 'var(--hue-red)', '', 'city')),
        setBadge('xmen', 'Every X-Men film', 'All of Fox’s X-Men films', function (t) { return uni(t) === 'xmen' && t.group === 'fox'; }, look('worlds', 'shield', 'var(--hue-yellow)', '', 'x')),
        setBadge('spider', 'Every live-action Spider-Man', 'Tobey Maguire’s, Andrew Garfield’s and Tom Holland’s Spider-Man films', function (t) {
            return (uni(t) === 'spider' && (t.group === 'raimi' || t.group === 'webb')) || !!SPIDER_MCU[t.id];
        }, look('worlds', 'shield', 'var(--hue-pink)', '', 'web')),
        setBadge('complete', 'Completionist', 'Every MCU title that is out, with the Defenders Saga, animation and specials', function (t) { return uni(t) === 'mcu'; }, look('worlds', 'shield', 'var(--hue-slate)', '', 'crown')),
        mix({ key: 'rate1', label: 'First rating', how: 'Rate a title', rated: 1 }, look('habits', 'square', 'var(--hue-amber)', '', 'star')),
        mix({ key: 'rate10', label: 'Critic', how: 'Rate 10 titles', rated: 10 }, look('habits', 'square', 'var(--hue-pink)', '', 'clap')),
        mix({ key: 'rewatch', label: 'Rewatcher', how: 'Watch a title a second time', rewatch: 1 }, look('habits', 'square', 'var(--hue-cyan)', '', 'loop'))
    ];
    var CATS = [
        { key: 'milestones', label: 'Milestones' },
        { key: 'sagas', label: 'Phases & sagas' },
        { key: 'worlds', label: 'Worlds' },
        { key: 'habits', label: 'Habits' }
    ];
    LIST.forEach(function (b) { if (b.key === 'doomsday') { b.path = 'doomsday'; b.leave = { m26_dd: 1 }; delete b.set; } });

    // The numbers My Profile shows and the badges count, worked out one way for both: titles
    // that are out and watched; hours count every time a title was watched (rewatches too),
    // rounded down to whole hours.
    function times(t) {
        if (!watched(t.id)) return 0;
        var n = parseInt(get(PREFIX + t.id + '-n'), 10);
        return n >= 2 && n <= 99 ? n : 1;
    }
    function totals() {
        var all = titles(), list = all.filter(function (t) { return released(t) && watched(t.id); });
        var mins = list.reduce(function (n, t) { return n + minutes(t) * times(t); }, 0);
        return { list: list, count: list.length, minutes: mins, hours: Math.floor(mins / 60), released: released };
    }

    // Every badge, with whether it is earned and how far along it is (done / total).
    // A badge whose data isn't on this page comes back with known: false.
    function state() {
        var all = titles(), tot = totals();
        var count = tot.count;
        var hasRuntime = !!window.MCU_RUNTIME;
        var rated = 0, rewatched = 0;
        all.forEach(function (t) {
            var r = parseInt(get(PREFIX + t.id + '-rt'), 10);
            if (r >= 1 && r <= 10) rated++;
            if (watched(t.id) && parseInt(get(PREFIX + t.id + '-n'), 10) >= 2) rewatched++;
        });
        var paths = {};
        (window.MCU_PATHS || []).forEach(function (p) { paths[p.key] = p; });
        var byId = {};
        all.forEach(function (t) { byId[t.id] = t; });
        return LIST.map(function (b) {
            var done = 0, total = 0, known = all.length > 0;
            if (b.count) { done = Math.min(count, b.count); total = b.count; }
            else if (b.hours) { known = known && hasRuntime; done = Math.min(tot.hours, b.hours); total = b.hours; }
            else if (b.rated) { done = Math.min(rated, b.rated); total = b.rated; }
            else if (b.rewatch) { done = Math.min(rewatched, b.rewatch); total = b.rewatch; }
            else {
                var list = b.path ? ((paths[b.path] || {}).ids || []).filter(function (id) { return !(b.leave && b.leave[id]); })
                    .map(function (id) { return byId[id]; }).filter(Boolean) : all.filter(b.set);
                if (b.path && !paths[b.path]) known = false;
                list = list.filter(released);
                total = list.length;
                done = list.filter(function (t) { return watched(t.id); }).length;
                if (!total) known = false;
            }
            return { key: b.key, label: b.label, how: b.how, done: done, total: total, earned: known && total > 0 && done >= total, known: known,
                cat: b.cat, shape: b.shape, hue: b.hue, mark: b.mark, icon: b.icon };
        });
    }

    // A badge earned, then lost (a title unticked), then earned again is announced again: the
    // seen list forgets a badge once it is known to be lost. On My Profile the message doesn't
    // send you to My Profile.
    function check(toast) {
        var st = state(), raw = get(SEEN), seen = raw ? raw.split(',') : [];
        var earned = st.filter(function (b) { return b.earned; });
        if (raw == null) { put(SEEN, earned.map(function (b) { return b.key; }).join(',') || 'none'); return; }
        var lost = {};
        st.forEach(function (b) { if (b.known && !b.earned) lost[b.key] = 1; });
        var keep = seen.filter(function (k) { return k !== 'none' && !lost[k]; });
        var fresh = earned.filter(function (b) { return keep.indexOf(b.key) === -1; });
        var next = keep.concat(fresh.map(function (b) { return b.key; })).join(',') || 'none';
        // Not announced if that can't be saved: every page would announce it again, over the message
        // that says the storage is full.
        if (next !== raw && !put(SEEN, next)) return;
        if (!fresh.length) return;
        var here = (document.getElementById('app') || {}).dataset || {};
        if (toast) toast((fresh.length === 1 ? 'Badge unlocked: ' : 'Badges unlocked: ') + fresh.map(function (b) { return b.label; }).join(', ') +
            (here.view === 'profile' ? '.' : '. See them on My Profile.'));
    }

    window.MCU_BADGES = { state: state, check: check, totals: totals, list: LIST, cats: CATS };
    // The first visit after badges arrive notes what is already earned, without a message. Later visits
    // announce badges earned on pages without this file (the maps, Connections), where nothing could.
    (function () {
        var first = get(SEEN) == null;
        function run() { check(first ? null : (window.MCU_SITE && window.MCU_SITE.toast) || null); }
        // After the page's own first messages (a restore, a full storage), which would cover this one.
        function later() { setTimeout(run, first ? 0 : 1200); }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later);
        else later();
    })();
})();
