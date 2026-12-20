/* My Profile (profile.html): what you have watched, your badges, your top 10 and when you
 * watched what. Everything here is read from the marks and the watch journal (site.js) saved in
 * this browser; ratings, dates and notes are set from a watched title's chip in any list. */
(function () {
    'use strict';
    var app = document.getElementById('app');
    if (!app) return;
    var PREFIX = 'mcu-global-';
    var J = window.MCU_SITE && MCU_SITE.journal;
    var TITLES = (window.MCU_TITLES || []).concat(window.MCU_EXTENDED || []);
    var U = window.MCU_UNIVERSES || {};
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function watched(id) { return get(PREFIX + id + '-wt') === 'true'; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function uni(t) { return t.universe || 'mcu'; }
    function href(t) { return ((U[uni(t)] || {}).page || 'index.html').split('?')[0] + '#t=' + t.id; }
    function fmtYmd(v) { var p = v.split('-').map(Number); return MONTHS[p[1] - 1] + ' ' + p[2] + ', ' + p[0]; }
    function minutes(t) { var v = (window.MCU_RUNTIME || {})[t.id]; return v == null ? 0 : parseInt(String(v).replace('~', ''), 10) || 0; }
    function year(t) { return String(t.date).slice(0, 4); }
    function hours(min) { var h = Math.round(min / 60); return h + ' hour' + (h === 1 ? '' : 's'); }
    var I = {
        star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
        medal: '<circle cx="12" cy="14" r="6"/><path d="M8.5 9 6 3h4l2 4 2-4h4l-2.5 6"/>',
        lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
    };
    function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }

    var root = document.createElement('div');
    root.className = 'me';
    app.appendChild(root);

    function paint() {
        var mine = TITLES.filter(function (t) { return watched(t.id); });
        var mins = mine.reduce(function (n, t) { return n + minutes(t); }, 0);
        var rated = TITLES.filter(function (t) { return J && J.rating(t.id); });
        var badges = window.MCU_BADGES ? MCU_BADGES.state() : [];
        var got = badges.filter(function (b) { return b.earned; });

        // The numbers at the top.
        var html = '<section class="me-stats" aria-label="Your numbers">' +
            '<div><b>' + mine.length + '</b><span>titles watched</span></div>' +
            '<div><b>' + (mins ? Math.round(mins / 60) : 0) + '</b><span>hours of watching</span></div>' +
            '<div><b>' + rated.length + '</b><span>titles rated</span></div>' +
            '<div><b>' + got.length + '</b><span>badges</span></div>' +
        '</section>';

        // Top 10: your highest ratings, newest watch first on a tie.
        var top = rated.slice().sort(function (a, b) {
            return (J.rating(b.id) - J.rating(a.id)) || String(J.date(b.id) || '').localeCompare(String(J.date(a.id) || '')) || a.title.localeCompare(b.title);
        }).slice(0, 10);
        html += '<section class="me-sec"><h2>My top 10</h2>';
        if (!top.length) html += '<p class="me-empty">Nothing rated yet. Tick a title as watched in any list, then tap the small date chip under its name to give it a rating from 1 to 10.</p>';
        else {
            html += '<ol class="me-top">' + top.map(function (t, i) {
                var note = J.note(t.id);
                return '<li><span class="me-rank">' + (i + 1) + '</span><span class="me-tt"><a href="' + esc(href(t)) + '">' + esc(t.title) + '</a>' +
                    '<small>' + year(t) + (note ? ' · ' + esc(note) : '') + '</small></span>' +
                    '<span class="me-score" aria-label="Your rating: ' + J.rating(t.id) + ' out of 10">' + svg(I.star) + J.rating(t.id) + '</span></li>';
            }).join('') + '</ol>';
            if (rated.length > 10) html += '<p class="me-more">' + (rated.length - 10) + ' more rated titles are not in your top 10.</p>';
        }
        html += '</section>';

        // Badges: earned first, then the rest with how far along you are.
        html += '<section class="me-sec"><h2>Badges <small>' + got.length + ' of ' + badges.length + '</small></h2>';
        if (!badges.length) html += '<p class="me-empty">Badges could not be worked out on this page.</p>';
        else {
            var order = badges.filter(function (b) { return b.earned; }).concat(badges.filter(function (b) { return !b.earned; }));
            html += '<ul class="me-badges">' + order.map(function (b) {
                var left = b.earned ? 'Earned' : b.known ? b.done + ' of ' + b.total : 'Nothing out yet';
                return '<li class="' + (b.earned ? 'on' : '') + '"><span class="me-bi">' + svg(b.earned ? I.medal : I.lock) + '</span>' +
                    '<span class="me-bt"><b>' + esc(b.label) + '</b><small>' + esc(b.how) + '</small></span>' +
                    '<span class="me-bp">' + esc(left) + '</span></li>';
            }).join('') + '</ul>';
        }
        html += '</section>';

        // When you watched what: newest first. Titles ticked before dates were kept have none.
        var dated = mine.filter(function (t) { return J && J.date(t.id); }).sort(function (a, b) { return J.date(b.id).localeCompare(J.date(a.id)) || a.title.localeCompare(b.title); });
        var undated = mine.length - dated.length;
        html += '<section class="me-sec"><h2>Watch history</h2>';
        if (!dated.length) html += '<p class="me-empty">' + (mine.length ? 'Your watched titles have no dates yet. A title gets today’s date when you tick it, and you can set an earlier one from its date chip.' : 'Nothing watched yet. Titles you tick show up here with the day you watched them.') + '</p>';
        else {
            html += '<ul class="me-hist">' + dated.map(function (t, i) {
                var n = J.times(t.id);
                return '<li' + (i >= 15 ? ' class="more" hidden' : '') + '><span class="me-when">' + fmtYmd(J.date(t.id)) + '</span>' +
                    '<a href="' + esc(href(t)) + '">' + esc(t.title) + '</a>' + (n > 1 ? '<span class="me-times">' + n + '×</span>' : '') + '</li>';
            }).join('') + '</ul>';
            if (dated.length > 15) html += '<button type="button" class="mini-btn me-all">Show all ' + dated.length + '</button>';
            if (undated) html += '<p class="me-more">' + undated + ' watched title' + (undated === 1 ? ' has' : 's have') + ' no date.</p>';
        }
        html += '</section>';
        root.innerHTML = html;
        var all = root.querySelector('.me-all');
        if (all) all.addEventListener('click', function () {
            root.querySelectorAll('.me-hist li.more').forEach(function (li) { li.hidden = false; });
            all.remove();
        });
    }
    paint();
    if (window.MCU_BADGES && window.MCU_SITE) MCU_BADGES.check(MCU_SITE.toast);
    // Marks changed in another tab show up when you come back.
    window.addEventListener('storage', function (e) { if (!e.key || e.key.indexOf(PREFIX) === 0) paint(); });
})();
