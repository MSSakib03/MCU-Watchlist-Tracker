/* My Profile (profile.html): what you have watched, your badges, your top 10 and when you
 * watched what. Everything here is read from the marks and the watch journal (site.js) saved in
 * this browser. Ratings can be given or changed here; dates, rewatches and notes are set from a
 * watched title's chip in any list. */
(function () {
    'use strict';
    var app = document.getElementById('app');
    if (!app) return;
    var PREFIX = 'mcu-global-';
    var J = window.MCU_SITE && MCU_SITE.journal;
    var TITLES = (window.MCU_TITLES || []).concat(window.MCU_EXTENDED || []);
    var U = window.MCU_UNIVERSES || {};
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function watched(id) { return get(PREFIX + id + '-wt') === 'true'; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function uni(t) { return t.universe || 'mcu'; }
    function href(t) { return ((U[uni(t)] || {}).page || 'index.html').split('?')[0] + '#t=' + t.id; }
    // Dates come from the journal, which only hands out real days; still, a bad one shows as
    // it is rather than breaking the page.
    function parts(v) {
        var p = String(v || '').split('-').map(Number);
        return p.length === 3 && p[1] >= 1 && p[1] <= 12 && p[2] >= 1 && p[2] <= 31 ? p : null;
    }
    function short(v) { var p = parts(v); return p ? MONTHS[p[1] - 1].slice(0, 3) + ' ' + p[2] : String(v || ''); }
    function full(v) { var p = parts(v); return p ? MONTHS[p[1] - 1].slice(0, 3) + ' ' + p[2] + ', ' + p[0] : String(v || ''); }
    function monthName(v) { var p = parts(v); return p ? MONTHS[p[1] - 1] + ' ' + p[0] : 'Other dates'; }
    function minutes(t) { var v = (window.MCU_RUNTIME || {})[t.id]; return v == null ? 0 : parseInt(String(v).replace('~', ''), 10) || 0; }
    function year(t) { return String(t.date).slice(0, 4); }
    var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';

    /* ── A badge's emblem: its shape, colour and middle, with a ring for how far along it is ── */
    var SHAPES = {
        circle: '<circle cx="32" cy="32" r="21"/>',
        gem: '<path d="M32 10.5 50.6 21.25v21.5L32 53.5 13.4 42.75v-21.5z"/>',
        shield: '<path d="M32 11.5 49 17.5v12.5c0 11-7.3 18.7-17 23-9.7-4.3-17-12-17-23V17.5z"/>',
        square: '<rect x="12.5" y="12.5" width="39" height="39" rx="11"/>'
    };
    function emblem(b) {
        var r = 29, c = 2 * Math.PI * r, f = b.total ? Math.min(1, b.done / b.total) : 0;
        var mid = '';
        if (b.icon === 'stones') {
            // Six Infinity Stones, in the phase colours.
            mid = [1, 2, 3, 4, 5, 6].map(function (n, i) {
                var a = (-90 + i * 60) * Math.PI / 180;
                return '<circle cx="' + (32 + 9 * Math.cos(a)).toFixed(1) + '" cy="' + (32 + 9 * Math.sin(a)).toFixed(1) + '" r="3.6" style="fill:var(--ph-' + n + ')"/>';
            }).join('') + '<circle cx="32" cy="32" r="3" class="em-ink"/>';
        } else if (b.icon) {
            mid = '<g class="em-icon" transform="translate(20 20)">' + b.icon + '</g>';
        } else if (b.mark) {
            mid = '<text x="32" y="32" class="em-mark' + (b.mark.length > 3 ? ' sm' : b.mark.length > 2 ? ' md' : '') + '" text-anchor="middle" dominant-baseline="central">' + esc(b.mark) + '</text>';
        }
        return '<svg class="em" viewBox="0 0 64 64" aria-hidden="true" style="--b:' + b.hue + '">' +
            '<circle class="em-track" cx="32" cy="32" r="' + r + '"/>' +
            (f > 0 ? '<circle class="em-prog" cx="32" cy="32" r="' + r + '" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 32 32)"/>' : '') +
            '<g class="em-body"><g class="em-face">' + SHAPES[b.shape || 'circle'] + '</g>' + mid + '</g></svg>';
    }
    function badgeTile(b) {
        var left = b.earned ? 'Earned' : b.known ? b.done + ' of ' + b.total : 'Nothing out yet';
        return '<li class="' + (b.earned ? 'on' : '') + '">' + emblem(b) +
            '<span class="me-bt"><b>' + esc(b.label) + '</b><small>' + esc(b.how) + '</small>' +
            '<span class="me-bp">' + esc(left) + '</span></span></li>';
    }

    var root = document.createElement('div');
    root.className = 'me';
    app.appendChild(root);

    // A rating picker: "Rate…" (or "No rating" once rated) and 10 down to 1.
    function ratePick(t, r) {
        return '<label class="me-pick"><span class="sr-only">' + (r ? 'Change your rating for ' : 'Rate ') + esc(t.title) + '</span><select data-rate="' + t.id + '">' +
            '<option value="">' + (r ? 'No rating' : 'Rate…') + '</option>' +
            [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(function (n) { return '<option value="' + n + '"' + (n === r ? ' selected' : '') + '>' + n + ' / 10</option>'; }).join('') + '</select></label>';
    }
    // Same rule as the badges (badges.js): titles that are out; hours count rewatches.
    function numbers() {
        if (window.MCU_BADGES && MCU_BADGES.totals) return MCU_BADGES.totals();
        var list = TITLES.filter(function (t) { return watched(t.id); });
        var m = list.reduce(function (n, t) { return n + minutes(t) * Math.max(1, J ? J.times(t.id) : 1); }, 0);
        return { list: list, count: list.length, minutes: m, hours: Math.floor(m / 60) };
    }
    var allRated = false, allHist = false;   // the parts opened here stay open when the page is redrawn
    function paint() {
        var tot = numbers(), mine = tot.list;
        var rated = TITLES.filter(function (t) { return J && J.rating(t.id); });
        var badges = window.MCU_BADGES ? MCU_BADGES.state() : [];
        var got = badges.filter(function (b) { return b.earned; });

        // The numbers at the top.
        var html = '<section class="me-stats" aria-label="Your numbers">' +
            '<div><b>' + mine.length + '</b><span>' + (mine.length === 1 ? 'title' : 'titles') + ' watched</span></div>' +
            '<div><b>' + tot.hours + '</b><span>' + (tot.hours === 1 ? 'hour' : 'hours') + ' of watching</span></div>' +
            '<div><b>' + rated.length + '</b><span>' + (rated.length === 1 ? 'title' : 'titles') + ' rated</span></div>' +
            '<div><b>' + got.length + '<small> / ' + badges.length + '</small></b><span>badges</span></div>' +
        '</section>';

        // Top 10: your highest ratings, newest watch first on a tie.
        var top = rated.slice().sort(function (a, b) {
            return (J.rating(b.id) - J.rating(a.id)) || String(J.date(b.id) || '').localeCompare(String(J.date(a.id) || '')) || a.title.localeCompare(b.title);
        }).slice(0, 10);
        html += '<section class="me-sec"><h2>My top 10</h2>';
        if (!top.length) html += '<p class="me-empty">Nothing rated yet. Rate the titles you’ve watched just below, or from the small date chip under a watched title in any list.</p>';
        else {
            html += '<ol class="me-top">' + top.map(function (t, i) {
                var note = J.note(t.id), d = J.date(t.id);
                return '<li><span class="me-rank">' + (i + 1) + '</span><span class="me-tt"><a href="' + esc(href(t)) + '">' + esc(t.title) + '</a>' +
                    '<small>' + year(t) + (d ? ' · watched ' + full(d) : '') + '</small>' + (note ? '<q>' + esc(note) + '</q>' : '') + '</span>' +
                    // The star and your rating, which is also where you change it.
                    '<span class="me-score">' + STAR + ratePick(t, J.rating(t.id)) + '</span></li>';
            }).join('') + '</ol>';
            if (rated.length > 10) {
                // The rest of your ratings, to change them here too.
                var rest = rated.slice().sort(function (a, b) { return a.title.localeCompare(b.title); }).filter(function (t) { return top.indexOf(t) === -1; });
                html += '<details class="me-rest"' + (allRated ? ' open' : '') + '><summary>' + rest.length + ' more rated title' + (rest.length === 1 ? '' : 's') + ' not in your top 10</summary><ul>' +
                    rest.map(function (t) { return '<li><span class="me-tt"><b>' + esc(t.title) + '</b><small>' + year(t) + '</small></span>' + ratePick(t, J.rating(t.id)) + '</li>'; }).join('') + '</ul></details>';
            }
        }
        // Watched but not rated: rate them right here, newest first.
        var unrated = mine.filter(function (t) { return J && !J.rating(t.id); }).sort(function (a, b) {
            return String(J.date(b.id) || '').localeCompare(String(J.date(a.id) || '')) || String(b.date).localeCompare(String(a.date));
        });
        if (J && unrated.length) {
            html += '<div class="me-rate"><h3>Rate what you’ve watched <small>' + unrated.length + ' not rated</small></h3><ul>' +
                unrated.slice(0, 5).map(function (t) {
                    return '<li><span class="me-tt"><b>' + esc(t.title) + '</b><small>' + year(t) + '</small></span>' + ratePick(t, 0) + '</li>';
                }).join('') + '</ul></div>';
        }
        html += '</section>';

        // Badges: the nearest ones first, then every badge by kind.
        html += '<section class="me-sec"><h2>Badges <small>' + got.length + ' of ' + badges.length + ' earned</small></h2>';
        if (!badges.length) html += '<p class="me-empty">Badges could not be worked out on this page.</p>';
        else {
            var near = badges.filter(function (b) { return !b.earned && b.known && b.done > 0; })
                .sort(function (a, b) { return (b.done / b.total) - (a.done / a.total); }).slice(0, 3);
            if (near.length) html += '<h3 class="me-sub">Closest to earning</h3><ul class="me-badges near">' + near.map(badgeTile).join('') + '</ul>';
            (window.MCU_BADGES.cats || [{ key: null, label: 'All badges' }]).forEach(function (cat) {
                var list = badges.filter(function (b) { return !cat.key || b.cat === cat.key; });
                if (!list.length) return;
                var n = list.filter(function (b) { return b.earned; }).length;
                html += '<h3 class="me-sub">' + esc(cat.label) + ' <small>' + n + ' of ' + list.length + '</small></h3><ul class="me-badges">' + list.map(badgeTile).join('') + '</ul>';
            });
        }
        html += '</section>';

        // When you watched what: newest first, a heading for each month.
        var dated = mine.filter(function (t) { return J && J.date(t.id); }).sort(function (a, b) { return J.date(b.id).localeCompare(J.date(a.id)) || a.title.localeCompare(b.title); });
        var undated = mine.length - dated.length;
        html += '<section class="me-sec"><h2>Watch history</h2>';
        if (!dated.length) html += '<p class="me-empty">' + (mine.length ? 'Your watched titles have no dates yet. A title gets today’s date when you tick it, and you can set an earlier one from its date chip.' : 'Nothing watched yet. Titles you tick show up here with the day you watched them.') + '</p>';
        else {
            var month = '', shown = 0;
            html += '<div class="me-hist">';
            dated.forEach(function (t) {
                var d = J.date(t.id), m = d.slice(0, 7), hide = shown >= 20 && !allHist ? ' hidden' : '';
                if (m !== month) {
                    if (month) html += '</ul>';
                    html += '<h3 class="me-month"' + hide + '>' + monthName(d) + '</h3><ul' + hide + '>';
                    month = m;
                }
                var n = J.times(t.id);
                html += '<li' + hide + '><span class="me-when">' + short(d) + '</span><a href="' + esc(href(t)) + '">' + esc(t.title) + '</a>' +
                    (n > 1 ? '<span class="me-times" title="Watched ' + n + ' times">' + n + '×</span>' : '') + '</li>';
                shown++;
            });
            html += '</ul></div>';
            if (dated.length > 20 && !allHist) html += '<button type="button" class="mini-btn me-all">Show all ' + dated.length + '</button>';
            if (undated) html += '<p class="me-more">' + undated + ' watched title' + (undated === 1 ? ' has' : 's have') + ' no date.</p>';
        }
        html += '</section>' +
            '<p class="me-foot">Want your own marathon? <a href="my-orders.html">Make a watch order</a>.</p>';
        root.innerHTML = html;
        var all = root.querySelector('.me-all');
        if (all) all.addEventListener('click', function () {
            allHist = true;
            var shown = root.querySelectorAll('.me-hist [hidden]');
            shown.forEach(function (n) { n.hidden = false; });
            // Focus goes to the first title it showed, not lost with the button.
            for (var i = 0; i < shown.length; i++) { var first = shown[i].querySelector('a'); if (first) { first.focus(); break; } }
            all.remove();
        });
    }
    root.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('me-rest')) allRated = e.target.open; }, true);
    var lastKey = null;
    root.addEventListener('keydown', function (e) { lastKey = e.key; });
    root.addEventListener('pointerdown', function () { lastKey = null; });
    root.addEventListener('change', function (e) {
        var id = e.target.dataset && e.target.dataset.rate;
        if (!id || !J) return;
        var was = J.rating(id), v = e.target.value ? Number(e.target.value) : 0;
        if (v === was) return;
        var inRateBox = !!e.target.closest('.me-rate');
        var kept = J.setRating(id, v), t = TITLES.filter(function (x) { return x.id === id; })[0], name = t ? t.title : 'it';
        if (window.MCU_SITE) MCU_SITE.toast(!kept ? 'That rating wasn’t saved: this browser is blocking storage for the site, or it is full.' : v ? (was ? 'Changed your rating for ' + name + ' to ' + v + ' out of 10' : 'Rated ' + name + ' ' + v + ' out of 10') : 'Took the rating off ' + name);
        if (window.MCU_BADGES && window.MCU_SITE) MCU_BADGES.check(MCU_SITE.toast);
        // The arrow keys change a closed picker one step at a time: stay on it until you leave it.
        if (kept && lastKey && lastKey !== 'Enter' && lastKey !== ' ') { later = true; return; }
        paint();
        // Keep your place: the next title to rate, or the same title's picker wherever it went.
        var next = inRateBox ? root.querySelector('.me-rate select') : root.querySelector('select[data-rate="' + id + '"]');
        if (next) next.focus();
    });
    paint();
    if (window.MCU_BADGES && window.MCU_SITE) MCU_BADGES.check(MCU_SITE.toast);
    // Marks changed in another tab show up when you come back; not while a rating is being
    // picked here, which would close the picker. That waits until it's done.
    var later = false;
    function repaint() {
        var a = document.activeElement;
        // A picker can't be open while the window is in the background.
        if (down || a && root.contains(a) && a.tagName === 'SELECT' && !document.hidden && document.hasFocus()) { later = true; return; }
        later = false;
        // The link or button that has focus keeps it.
        var sel = !a || !root.contains(a) ? null : a.tagName === 'SUMMARY' ? 'summary' : a.tagName === 'SELECT' ? 'select[data-rate="' + a.dataset.rate + '"]' : a.tagName === 'BUTTON' ? '.me-all' :
            a.tagName === 'A' ? (a.closest('.me-hist') ? '.me-hist ' : a.closest('.me-top') ? '.me-top ' : '') + 'a[href="' + a.getAttribute('href') + '"]' : null;
        paint();
        var f = sel && root.querySelector(sel);
        if (f) f.focus({ preventScroll: true });
    }
    // Between a press and its release nothing is redrawn either, or the click would be lost.
    var down = false;
    window.addEventListener('pointerdown', function () { down = true; }, true);
    ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { down = false; if (later) setTimeout(repaint, 0); }, true); });
    root.addEventListener('focusout', function () { if (later) setTimeout(repaint, 0); });
    // Marks made in the site search on this page, or while this page waited behind the Back button.
    window.addEventListener('mcu-watched', repaint);
    // A page left open past midnight: badges count what came out that day.
    var day = new Date().toDateString();
    function newDay() { var d = new Date().toDateString(); if (d !== day) { day = d; repaint(); } }
    document.addEventListener('visibilitychange', newDay);
    setInterval(newDay, 60000);
    window.addEventListener('pageshow', function (e) { if (e.persisted) repaint(); });
    window.addEventListener('storage', function (e) { if (!e.key || e.key.indexOf(PREFIX) === 0) repaint(); });
})();
