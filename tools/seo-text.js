/*
 * The text at the foot of each page: a direct answer to what the page is about, a list made from
 * the title data, and links to the pages next to it. Used by build-seo.js.
 * `x` holds the data and helpers build-seo.js passes in. Text that gives a story away carries
 * data-spoil="<title ids>", so spoiler-free mode blurs it like everywhere else on the site.
 */
module.exports = function (x) {
    const { esc, li, when, out, byId, W } = x;
    const ext = (u, g) => W.MCU_EXTENDED.filter(t => t.universe === u && (!g || [].concat(g).includes(t.group)));
    const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    const byStory = (a, b) => a.chrono - b.chrono;
    const ol = (list, extra) => '<ol>' + list.map(t => li(t, extra && extra(t))).join('') + '</ol>';
    const names = list => list.map(t => '<i>' + esc(t.title) + '</i>').join(', ');
    // A title, its date and why it matters to the MCU, hidden by the same titles as its note in the lists (app.js).
    const why = list => '<ul>' + list.map(t => '<li><b>' + esc(t.title) + '</b> <small>(' + when(t.date) + ')</small>: <span data-spoil="' + (t.to && t.to.length ? t.to : [t.id]).join(' ') + '">' + esc(t.why) + '</span></li>').join('') + '</ul>';
    const story = t => t.setIn ? 'set: ' + t.setIn.replace(/ \((.*)\)$/, ', $1') : '';
    const sect = (h, body) => '<h2>' + h + '</h2>' + body;
    const p = s => '<p>' + s + '</p>';
    const more = links => '<p class="more">See also: ' + links.map(l => '<a href="' + l[0] + '">' + l[1] + '</a>').join(' · ') + '</p>';
    // Marvel's own order places these by their part in the story, not by their year.
    const ELSEWHERE = 'Titles set on another Earth or outside time sit where Marvel’s timeline puts them:';
    const L = {
        guide: ['watch-order.html', 'Marvel movies in order'], home: ['index.html', 'MCU checklist'], chrono: ['chronological.html', 'MCU in chronological order'],
        line: ['mcu-timeline.html', 'MCU timeline'], flow: ['flowchart.html', 'MCU flowchart'], map: ['multiverse.html', 'Marvel multiverse map'], tree: ['multiverse-timeline.html', 'Multiverse timeline'],
        links: ['connections.html', 'What connects to the MCU'], x: ['x-men.html', 'X-Men movies in order'], xt: ['x-men-timeline.html', 'X-Men timeline'],
        s: ['spider-man.html', 'Spider-Man movies in order'], sf: ['spider-man-flowchart.html', 'Spider-Man flowchart'], tv: ['marvel-tv.html', 'Marvel TV shows in order'], tvt: ['marvel-tv-timeline.html', 'Marvel TV timeline'],
        c: ['classic-marvel.html', 'Marvel movies before the MCU'], ct: ['classic-marvel-timeline.html', 'Classic Marvel timeline'], mine: ['my-orders.html', 'Make your own watch order']
    };
    const fox = ext('xmen', 'fox'), foxStory = fox.slice().sort(byStory);
    const linked = u => ext(u).filter(t => t.link).sort(byDate);
    const need = W.MCU_EXTENDED.filter(t => t.link === 'needed').sort(byDate);
    const tvMain = ext('tv', ['abc', 'young']).sort(byDate);
    const tvLinks = tvMain.filter(t => t.link), aos = tvLinks.filter(t => /^Agents of/.test(t.title));
    const defenders = W.MCU_TITLES.filter(t => t.type === 'defenders').sort(byDate);
    const classic = ext('legacy', ['ff', 'blade', 'dd', 'more']).sort(byDate);
    const mcuStory = W.MCU_TITLES.filter(t => t.main && t.setIn && t.setIn !== 'TBA').sort(byStory);
    const worlds = W.MCU_MULTIVERSE.worlds;
    const spiders = { raimi: 'Tobey Maguire', webb: 'Andrew Garfield' };
    const holland = ['m9', 'm10', 'm14', 'm15', 'm16', 'm19_nwh', 'o_sp4'].map(id => byId[id]);

    return {
        'index.html': sect('What is the MCU Watchlist?', p('A free checklist for watching the Marvel Cinematic Universe in order. It lists ' + W.MCU_TITLES.length + ' MCU movies, series and specials in release order by phase, with ' + W.MCU_EXTENDED.length + ' more from the X-Men, Spider-Man, classic Marvel and Marvel TV worlds if you want them. Tick a title once and every list, map and timeline here knows it. There is no account: your marks stay in your browser.')) +
            sect('Where should I start?', p('With <i>Iron Man</i> (2008), in release order. If time is short, choose Essential to see only the titles that carry the main story. The <a href="watch-order.html">watch order guide</a> has the film lists and answers on one page.')) + more([L.guide, L.chrono, L.line, L.flow, L.map, L.mine]),

        'chronological.html': sect('What is the chronological order of the MCU?', p('In story order the main MCU films start with <i>Captain America: The First Avenger</i> (1940s), then <i>Captain Marvel</i> (1995), then <i>Iron Man</i>. These are the essential titles by when they are set; the full list above adds everything else. ' + ELSEWHERE) + ol(mcuStory, story)) +
            sect('Is chronological order good for a first watch?', p('Release order is better the first time, because the films explain things in the order they came out. Story order suits a rewatch.')) + more([L.guide, L.line, L.home, L.flow]),

        'x-men.html': sect('What order should I watch the X-Men movies in?', p('Release order works best for a first watch:') + ol(fox.slice().sort(byDate))) +
            sect('Which X-Men movies and shows matter for the MCU?', why(linked('xmen'))) + more([L.xt, L.links, L.map, L.guide]),

        'x-men-timeline.html': sect('X-Men movies in chronological order', p('By when each story is set, with the films of the original timeline first and the changed one after them:') + ol(foxStory, story)) +
            sect('Why are there two X-Men timelines?', p('<span data-spoil="xm_dofp">In <i>Days of Future Past</i> Logan’s mind is sent from 2023 back to 1973, and what he changes there replaces the future he came from.</span> The original timeline holds <i>X-Men Origins: Wolverine</i>, <i>X-Men</i>, <i>X2</i>, <i>The Last Stand</i> and <i>The Wolverine</i>. The changed one holds <i>Apocalypse</i> and <i>Dark Phoenix</i>, and this chart places the <i>Deadpool</i> films, <i>Logan</i> and <i>The New Mutants</i> on it too. <i>First Class</i>, set in 1962, comes before the split.')) +
            sect('How does the X-Men timeline connect to the MCU?', why(linked('xmen').filter(t => t.group === 'fox'))) + more([L.x, L.links, L.tree, L.map]),

        'spider-man.html': sect('What order should I watch the Spider-Man movies in?', p('Watch each Spider-Man’s films together, in this order:') +
            Object.keys(spiders).map(k => '<h3>' + spiders[k] + '</h3>' + ol(ext('spider', k).sort(byDate))).join('') +
            '<h3>Tom Holland (MCU)</h3>' + ol(holland) + '<h3>Miles Morales (animated)</h3>' + ol(ext('spider', 'verse').sort(byDate)) + '<h3>Venom and Sony’s other films</h3>' + ol(ext('spider', 'sony').filter(t => t.type === 'movie').sort(byDate))) +
            sect('What should I watch before No Way Home?', p('<span data-spoil="m19_nwh">The five films with Tobey Maguire and Andrew Garfield, because characters from them come back in it,</span> and Tom Holland’s own films before it.')) + more([L.sf, L.links, L.guide, L.map]),

        'spider-man-flowchart.html': sect('How are the Spider-Man movies connected?', p('The films belong to five separate worlds: Tobey Maguire’s, Andrew Garfield’s, Tom Holland’s in the MCU, Sony’s Venom and villain films, and Miles Morales’ animated Spider-Verse. These are the ones that touch the MCU:') + why(linked('spider').filter(t => t.type === 'movie'))) + more([L.s, L.links, L.map, L.tree]),

        'classic-marvel.html': sect('Which Marvel movies came out before the MCU?', p('Blade, Daredevil, Elektra, the Fantastic Four, Hulk, the Punisher and Ghost Rider all had films outside the MCU. In release order, with the ' + classic.filter(t => t.date > byId.m2.date).length + ' that came out after <i>Iron Man</i> (2008) at the end:') + ol(classic)) +
            sect('Do any of them matter for the MCU?', why(classic.filter(t => t.link))) + more([L.ct, L.links, L.home, L.map]),

        'classic-marvel-timeline.html': sect('What happened to the Marvel heroes from before the MCU?', p('Some actors came back in <i>Deadpool &amp; Wolverine</i>, and other heroes started over with a new cast in the MCU.') + why(classic.filter(t => t.link || /MCU’s/.test(t.why)))) + more([L.c, L.links, L.tree, L.guide]),

        'marvel-tv.html': sect('What order do the Marvel TV shows go in?', p('Marvel Television’s ABC, Hulu and Freeform shows, by first air date:') + ol(tvMain)) +
            sect('Is Agents of S.H.I.E.L.D. connected to the MCU?', p('It starts as a direct follow-on from <i>The Avengers</i>, and the films shape its first five seasons, but the films never mention it, so you can skip it without losing the thread.') + why(aos)) +
            sect('Do Agent Carter and Inhumans connect to the MCU?', why(tvLinks.filter(t => !aos.includes(t)))) + more([L.tvt, L.links, L.chrono]),

        'marvel-tv-timeline.html': sect('What order should I watch the Marvel Netflix shows in?', p('Daredevil, Jessica Jones, Luke Cage and Iron Fist lead into <i>The Defenders</i>; <i>The Punisher</i> grows out of Daredevil. In release order:') + ol(defenders)) +
            sect('Which other Marvel TV shows connect to the MCU?', p('The Netflix shows are part of the MCU, and <i>Daredevil: Born Again</i> continues them. Of the older ABC, Hulu and Freeform shows, these connect:') + why(tvLinks)) + more([L.tv, L.links, L.chrono, L.tree]),

        'connections.html': sect('Which non-MCU movies should I watch for the MCU?', p('These ' + need.length + ' have characters the MCU brings back, so they are worth seeing first:') + why(need)) + more([L.x, L.s, L.c, L.tv, L.guide]),

        'multiverse.html': sect('What universes are in the Marvel multiverse on screen?', p('Marvel’s films call the MCU’s world Earth-616. Around it sit ' + worlds.length + ' groups of worlds from other films and series:') +
            '<ul>' + worlds.map(w => '<li><b>' + esc(w.name) + '</b> <small>(' + esc(w.earth) + ')</small>: ' + esc(w.about) + '</li>').join('') + '</ul>') + more([L.tree, L.links, L.xt, L.sf]),

        'multiverse-timeline.html': sect('How do the Marvel universes cross over?', p('Each world runs on its own line and touches the MCU at these points:') +
            '<ul>' + worlds.filter(w => (w.meets || []).length).map(w => '<li><b>' + esc(w.name) + '</b>: ' + w.meets.map(m => '<i>' + esc(byId[m[0]].title) + '</i> (<span data-spoil="' + m[0] + '">' + esc(m[1]) + '</span>)').join('; ') + '</li>').join('') + '</ul>') + more([L.map, L.line, L.xt, L.sf, L.tvt]),

        'mcu-timeline.html': sect('What is the MCU timeline in order?', p('The essential MCU titles by when they are set. ' + ELSEWHERE) + ol(mcuStory, story)) +
            sect('What is the Sacred Timeline?', p('<span data-spoil="s_loki1">It is <i>Loki</i>’s name for the one flow of time the Time Variance Authority protects by removing branches.</span> On this map it is the main line; branches and other worlds leave it and join it.')) + more([L.chrono, L.flow, L.tree, L.guide]),

        'flowchart.html': sect('How do the Marvel movies connect to each other?', p('Each group of heroes has films or series of its own, and they meet in the Avengers films: ' + names(W.MCU_TITLES.filter(t => /Avengers/.test(t.title) && t.type === 'movie').sort(byDate)) + '. The full chart draws the main links; Steps keeps only the essential titles, phase by phase.')) +
            sect('What are the phases of the MCU?', '<ul>' + Object.keys(W.MCU_PHASES).filter(k => /^Phase/.test(W.MCU_PHASES[k].label)).map(k => { const f = W.MCU_TITLES.filter(t => t.phase === Number(k) && t.type === 'movie').sort(byDate); return '<li><b>Phase ' + k + '</b> <small>(' + W.MCU_PHASES[k].saga + ')</small>: ' + f.length + ' films, from <i>' + esc(f[0].title) + '</i> to <i>' + esc(f[f.length - 1].title) + '</i></li>'; }).join('') + '</ul>') + more([L.guide, L.line, L.map, L.home]),

        'my-orders.html': sect('How do I make my own Marvel watch order?', p('Press New watch order, add titles from the MCU, X-Men, Spider-Man, classic Marvel and Marvel TV lists, and drag them into place. Share it as a link: whoever opens it sees your order and can keep a copy. It is free and needs no account.')) + more([L.guide, L.home, L.chrono])
    };
};
