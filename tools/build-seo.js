#!/usr/bin/env node
/*
 * Writes everything search engines and other readers without JavaScript need, from the site's own data:
 *   - each page's title, description, share tags, canonical address and structured data
 *   - the plain lists inside <noscript> on the tracker pages
 *   - the text at the foot of each page (worded in seo-text.js)
 *   - watch-order.html, sitemap.xml and llms.txt
 * The site itself needs no build. Run this after changing the title data or adding a page:
 *   node tools/build-seo.js
 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const BASE = 'https://mssakib03.github.io/MCU-Watchlist-Tracker/';
// Paste the codes Google Search Console and Bing Webmaster Tools give for the "HTML tag" check, then run this.
const VERIFY = { 'google-site-verification': 'LCpnE72WsLwp25UQZnQ-J1ABQf4Je0deIoV0GP9GLks', 'msvalidate.01': '' };
const REPO = 'https://github.com/MSSakib03/MCU-Watchlist-Tracker';
const NOW = new Date(), TODAY = NOW.toISOString().slice(0, 10);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const AS_OF = MONTHS[NOW.getUTCMonth()] + ' ' + NOW.getUTCFullYear();

const W = {}; W.window = W; vm.createContext(W);
['data', 'data-extended', 'data-runtime', 'data-paths', 'data-charts'].forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', f + '.js'), 'utf8'), W));

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Leaves files that wouldn't change alone, so the sitemap's dates stay honest.
const write = (f, s) => { const p = path.join(ROOT, f); if (fs.existsSync(p) && read(f) === s) return false; fs.writeFileSync(p, s); console.log('wrote ' + f); return true; };

const all = W.MCU_TITLES.concat(W.MCU_EXTENDED), byId = {};
all.forEach(t => { byId[t.id] = t; });
// A year or a month alone counts as out once it is over, as on the site.
const out = t => (t.date.length === 4 ? t.date + '-12-31' : t.date.length === 7 ? t.date + '-31' : t.date) <= TODAY;
const when = d => { const p = d.split('-'); return p.length === 1 ? p[0] : MONTHS[p[1] - 1] + (p[2] ? ' ' + Number(p[2]) + ',' : '') + ' ' + p[0]; };
// A date given only as a year or month sorts at the end of it, as in the lists (app.js).
const full = d => d + '-12-31'.slice(d.length - 4);
const byDate = (a, b) => full(a.date) < full(b.date) ? -1 : full(a.date) > full(b.date) ? 1 : 0;
const byStory = (a, b) => a.chrono - b.chrono;
const mins = t => Number(String(W.MCU_RUNTIME[t.id] || 0).replace('~', ''));
const hours = list => Math.round(list.reduce((n, t) => n + mins(t), 0) / 60);
const kind = t => W.MCU_TYPES[t.type].label;

const films = W.MCU_TITLES.filter(t => t.type === 'movie').sort(byDate);
const filmsOut = films.filter(out);
const mcuOut = W.MCU_TITLES.filter(out);
const essentials = W.MCU_TITLES.filter(t => t.main).sort(byDate);
const essOut = essentials.filter(out);

// "2012" → "set in 2012"; a phrase stands alone; no date yet falls back to the release date.
const setIn = t => !t.setIn || t.setIn === 'TBA' ? '' : /^(c\. )?\d|^[A-Z][a-z]{2} \d/.test(t.setIn) ? 'set in ' + t.setIn.replace(/ \((.*)\)$/, ', $1')
    : t.setIn.replace(/^(Years|Months|Before|After) /, w => 'set ' + w.toLowerCase());
const li = (t, extra) => '<li>' + esc(t.title) + ' <small>(' + (extra || when(t.date)) + (out(t) ? '' : ', not out yet') + ')</small></li>';

/* ── Pages: [title, description]. The title leads with what people search for. ── */
const PAGES = {
    'index.html': ['Marvel Movies in Order: MCU Watch Order Checklist', `Free MCU watch order checklist: every Marvel movie and series in release order, phase by phase. Tick off what you've watched. No sign-up, works offline.`],
    'watch-order.html': ['How to Watch the Marvel Movies in Order (Full MCU List)', `All ${films.length} MCU films in release and chronological order, the essential titles, total running time, and what to watch before Avengers: Doomsday.`],
    'chronological.html': ['MCU in Chronological Order: Movies & Series Tracker', 'The whole MCU in story order, from ancient Wakanda to Avengers: Secret Wars, movies and series together. Tick off titles as you watch.'],
    'x-men.html': ['X-Men Movies in Order: Watch List & Tracker', "Fox's X-Men films, Legion, The Gifted and the X-Men cartoons in order, with the ones that tie into the MCU marked. Free checklist."],
    'spider-man.html': ['Spider-Man Movies in Order: All Universes Tracker', "Tobey Maguire, Andrew Garfield, Venom, Spider-Noir, the Spider-Verse and the cartoons in order, with the ones that tie into the MCU marked."],
    'classic-marvel.html': ['Marvel Movies Before the MCU: Watch List', 'Blade, Fantastic Four, Daredevil, Elektra, Hulk, Punisher and Ghost Rider in order, and which of them return in Deadpool & Wolverine.'],
    'marvel-tv.html': ['Marvel TV Shows in Order: Agents of S.H.I.E.L.D. & More', 'Agents of S.H.I.E.L.D., Agent Carter, Inhumans, Runaways, Cloak & Dagger and Helstrom in order, in a free checklist.'],
    'connections.html': ['Which X-Men & Spider-Man Movies Connect to the MCU?', 'Which X-Men, Spider-Man and Marvel TV titles connect to the MCU, which ones you need first, and which are safe to skip.'],
    'multiverse.html': ['Marvel Multiverse Map: Every Universe on Screen', 'Every Marvel screen universe on one map, where each one meets the MCU, and how much of each you have watched.'],
    'multiverse-timeline.html': ['Marvel Multiverse Timeline: Every Universe as One Map', 'Every Marvel screen universe as one transit map: the MCU in the middle, the other worlds beside it, with branches, crossovers and time jumps.'],
    'mcu-timeline.html': ['MCU Timeline Explained: The Story in One Line', 'The MCU in story order as one line, with the branches, the time jumps and the parallel worlds.'],
    'flowchart.html': ['MCU Flowchart: How the Marvel Movies Connect', 'Every live-action MCU movie and series by release year, in eight columns of heroes, with lines that show where each story leads.'],
    'x-men-timeline.html': ['X-Men Timeline Explained: Both Film Timelines', 'The Fox X-Men films on one chart: the original timeline, the changed one after Days of Future Past, and where they cross into the MCU.'],
    'spider-man-flowchart.html': ['Spider-Man Flowchart: Every Film Universe', 'Every Spider-Man film universe side by side, by release year, and how they meet in No Way Home.'],
    'marvel-tv-timeline.html': ['Marvel TV Timeline: Netflix, ABC & Hulu Shows', 'The Netflix heroes and the ABC, Hulu and Freeform shows in release order, and every place they meet the MCU.'],
    'classic-marvel-timeline.html': ['Classic Marvel Timeline: Films Before the MCU', 'Blade, Daredevil, the Fantastic Four, Hulk, the Punisher and Ghost Rider before the MCU, and where each came back or started again.'],
    'my-orders.html': ['Make Your Own Marvel Watch Order & Share It', 'Make your own MCU watch order: pick titles, drag them into place, and share the order as a link. Free, no sign-up.'],
    'profile.html': ['My Profile', 'Your MCU watching in one place: your top 10, your badges and when you watched what.']
};
const BRAND = ' | MCU Watchlist';
const NOINDEX = { 'profile.html': 1 };   // empty until someone has marks of their own
const url = f => BASE + (f === 'index.html' ? '' : f);

/* ── Structured data ── */
const listLd = (name, list) => ({ '@type': 'ItemList', name, numberOfItems: list.length, itemListElement: list.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.title })) });
function ld(f) {
    const g = [];
    if (f === 'index.html') {
        g.push({ '@type': 'WebSite', '@id': BASE + '#site', name: 'MCU Watchlist', url: BASE, inLanguage: 'en' });
        g.push({ '@type': 'WebApplication', name: 'MCU Watchlist', url: BASE, applicationCategory: 'EntertainmentApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: PAGES[f][1], image: BASE + 'og-image.png', author: { '@type': 'Person', name: 'MS Sakib', url: 'https://github.com/MSSakib03' }, sameAs: REPO });
    } else {
        g.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MCU Watchlist', item: BASE }, { '@type': 'ListItem', position: 2, name: PAGES[f][0], item: url(f) }] });
        if (f === 'watch-order.html') g.push(listLd('MCU films in release order', films), listLd('MCU films in chronological order', films.slice().sort(byStory)));
    }
    return '    <script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c') + '</script>\n';
}

/* ── <head> ── */
function setHead(f, html) {
    const title = esc(PAGES[f][0] + BRAND), desc = esc(PAGES[f][1]);
    const swap = (re, v) => { if (!re.test(html)) throw new Error(f + ': no match for ' + re); html = html.replace(re, (m, a, b) => a + v + b); };
    swap(/(<title>)[^<]*(<\/title>)/, title);
    swap(/(<meta name="description" content=")[^"]*(")/, desc);
    ['property="og:', 'name="twitter:'].forEach(k => {
        swap(new RegExp('(<meta ' + k + 'title" content=")[^"]*(")'), title);
        swap(new RegExp('(<meta ' + k + 'description" content=")[^"]*(")'), desc);
    });
    swap(/(<meta property="og:url" content=")[^"]*(")/, url(f));
    html = html.replace(/ *<!-- seo -->[\s\S]*?<!-- \/seo -->\n/, '');
    const block = '    <!-- seo -->\n    <link rel="canonical" href="' + url(f) + '">\n' + (NOINDEX[f] ? '    <meta name="robots" content="noindex, follow">\n' : '    <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">\n' + ld(f)) +
        (f === 'index.html' ? Object.keys(VERIFY).filter(k => VERIFY[k]).map(k => '    <meta name="' + k + '" content="' + esc(VERIFY[k]) + '">\n').join('') : '') + '    <!-- /seo -->\n';
    // A page doesn't stay blank while Google Fonts gives no answer: after three seconds it goes on without them.
    if (!/<!-- fonts -->/.test(html)) html = html.replace(/( *<link href="https:\/\/fonts\.googleapis\.com)/, (m) => '    <!-- fonts --><script>setTimeout(function(){var l=document.querySelector(\'link[href*="fonts.googleapis.com/css"]\');if(l&&!l.sheet){l.onload=function(){l.media=\'all\'};l.media=\'print\'}},3000)</script>\n' + m);
    return html.replace(/( *<meta name="theme-color")/, (m) => block + m);
}

/* ── Plain lists for readers without JavaScript ── */
function groupList(rows, label) { return '<h2>' + esc(label) + '</h2><ol>' + rows.map(t => li(t)).join('') + '</ol>'; }
function plain(f) {
    if (f === 'index.html') return Object.keys(W.MCU_PHASES).map(p => groupList(W.MCU_TITLES.filter(t => t.phase === Number(p)).sort(byDate), W.MCU_PHASES[p].label + ': ' + W.MCU_PHASES[p].title)).join('');
    if (f === 'chronological.html') return Object.keys(W.MCU_ERAS).map(e => groupList(W.MCU_TITLES.filter(t => t.era === e).sort(byStory), W.MCU_ERAS[e].title)).join('');
    const key = Object.keys(W.MCU_UNIVERSES).find(k => k !== 'mcu' && W.MCU_UNIVERSES[k].page === f);
    if (!key) return '';
    return W.MCU_UNIVERSES[key].groups.map(g => groupList(W.MCU_EXTENDED.filter(t => t.universe === key && t.group === g.key).sort(byDate), g.title)).join('');
}

/* ── watch-order.html ── */
function guide() {
    const path0 = k => W.MCU_PATHS.find(p => p.key === k);
    const pathList = p => '<ol>' + p.ids.map(id => li(byId[id])).join('') + '</ol>';
    const infinity = path0('infinity'), dd = path0('doomsday'), next = films.find(t => !out(t)), soon = films.length - filmsOut.length;
    const phases = Object.keys(W.MCU_PHASES).map(p => {
        const rows = films.filter(t => t.phase === Number(p));
        return rows.length ? '<h3>' + esc((/^Phase/.test(W.MCU_PHASES[p].label) ? 'Phase ' + p + ': ' : '') + W.MCU_PHASES[p].title) + '</h3><ol start="' + (films.indexOf(rows[0]) + 1) + '">' + rows.map(t => li(t)).join('') + '</ol>' : '';
    }).join('\n        ');
    const story = films.slice().sort(byStory);
    const body = `
    <article class="guide">
        <h1>How to watch the Marvel movies <span>in order</span></h1>
        <p class="lead">New to the MCU? <b>Watch in release order</b>, starting with <i>Iron Man</i> (2008). That is how the films were made to be seen: each one assumes you know the ones released before it, and the surprises land where they should. Story order suits a second watch.</p>
        <p>As of ${AS_OF} the Marvel Cinematic Universe has <b>${filmsOut.length} films</b> out, about ${hours(filmsOut)} hours in all.${next ? ` Next is <i>${esc(next.title)}</i> (${when(next.date)}).` : ''} Tick them off as you go in the <a href="index.html?show=movies">movies checklist</a>. It is free, needs no account and saves in your browser.</p>
        <nav class="toc" aria-label="On this page"><a href="#release">Release order</a><a href="#story">Chronological order</a><a href="#essential">Essentials only</a><a href="#doomsday">Before Doomsday</a><a href="#questions">Questions</a></nav>

        <h2 id="release">All MCU movies in release order</h2>
        ${phases}

        <h2 id="story">All MCU movies in chronological order</h2>
        <p>Follows Marvel’s own in-universe order; announced films come last until their place is known. That order puts <i>Iron Man 3</i> after <i>Thor: The Dark World</i>, though it is set a little earlier. For the series and specials in between, see the full <a href="chronological.html">story order</a> or the <a href="mcu-timeline.html">timeline map</a>.</p>
        <ol>${story.map(t => li(t, setIn(t))).join('')}</ol>

        <h2 id="essential">Short on time: the essential titles</h2>
        <p>These ${essentials.length} films and series carry the main story; the ${essOut.length} already out take about ${hours(essOut)} hours. If you only want the story up to <i>Avengers: Endgame</i>, ${infinity.ids.length} films are enough: ${infinity.ids.map(id => '<i>' + esc(byId[id].title) + '</i>').join(', ')}.</p>
        <ol>${essentials.map(t => li(t)).join('')}</ol>

        <h2 id="doomsday">What to watch before Avengers: Doomsday</h2>
        <p>Where the <i>Doomsday</i> cast was last seen, plus the X-Men films that bring Fox’s team in. The <a href="connections.html">connections page</a> explains why those X-Men films matter.</p>
        ${pathList({ ids: dd.ids.filter(id => id !== 'm26_dd') })}

        <h2 id="questions">Common questions</h2>
        <h3>How many Marvel movies are there?</h3>
        <p>${filmsOut.length} MCU films are out as of ${AS_OF}${soon ? `, and ${soon} more ${soon === 1 ? 'has' : 'have'} been announced with a date` : ''}. Films such as Fox’s X-Men series and Sony’s Spider-Man and Venom films are separate from the MCU.</p>
        <h3>How long does it take to watch the whole MCU?</h3>
        <p>About ${hours(filmsOut)} hours for the films alone, and about ${hours(mcuOut)} hours with the series, specials and shorts this site lists.</p>
        <h3>Should I watch in release order or chronological order?</h3>
        <p>Release order the first time. In chronological order <i>Captain America: The First Avenger</i> comes near the start and <i>Captain Marvel</i> right after it, and both have scenes that mean more once you know the later films.</p>
        <h3>Do I need the Disney+ series?</h3>
        <p>Not all of them. <i>WandaVision</i> and <i>Loki</i> matter most to the films that follow. Each title marked Essential in the <a href="index.html">checklist</a> is part of the main story.</p>
        <h3>Do I need the X-Men and Spider-Man films from other studios?</h3>
        <p>A few of them, for <i>Spider-Man: No Way Home</i>, <i>Deadpool &amp; Wolverine</i> and <i>Avengers: Doomsday</i>. See <a href="connections.html">which ones connect to the MCU</a>, or the full <a href="x-men.html">X-Men</a> and <a href="spider-man.html">Spider-Man</a> lists.</p>
    </article>`;
    // The page takes its shell (theme script, icons, fonts, header) from a page that has all of it.
    let html = read('connections.html');
    html = html.replace(/<!-- about -->[\s\S]*?<!-- \/about -->\n\n/, '');
    const main0 = html.indexOf('<main'), foot = html.indexOf('<footer');
    html = html.slice(0, main0) + '<main class="wrap" id="app">' + body + '\n</main>\n\n' + html.slice(foot);
    html = html.replace(/data-page="[^"]*"/, 'data-page="guide"')
        .replace(/(<footer[^>]*>\s*<div>)[\s\S]*?(<\/div>)/, '$1Made from the same data as the tracker. Release dates of announced films can still move.$2')
        // The title data stays, for the site search and for reading a backup in Settings.
        .replace(/ *<script src="assets\/extras\.js"><\/script>\n/, '')
        .replace(/ *<link rel="stylesheet" href="assets\/(?!base)[^"]*">\n/g, '')
        .replace(/( *<link rel="stylesheet" href="assets\/base.css">\n)/, '$1    <link rel="stylesheet" href="assets/tracker.css">\n    <link rel="stylesheet" href="assets/guide.css">\n');
    return html;
}

/* ── The text at the foot of a page: folded, so the tool stays in front. Keep it a <details> that anyone can
   open; text hidden from people but not from search engines breaks Google's rules. ── */
const TEXT = require('./seo-text.js')({ esc, li, when, out, byId, byDate, W });
function setText(f, html) {
    html = html.replace(/<!-- about -->[\s\S]*?<!-- \/about -->\n\n/, '');
    if (!TEXT[f]) return html;
    if (!/assets\/guide\.css/.test(html)) html = html.replace(/((?: *<link rel="stylesheet" href="assets\/[^"]*">\n)+)/, '$1    <link rel="stylesheet" href="assets/guide.css">\n');
    return html.replace(/<footer/, () => '<!-- about -->\n<details class="wrap guide about">\n<summary>About this page</summary>\n' + TEXT[f] + '\n</details>\n<!-- /about -->\n\n<footer');
}

/* ── Run ── */
write('watch-order.html', setHead('watch-order.html', guide()));
Object.keys(PAGES).filter(f => f !== 'watch-order.html').forEach(f => {
    let html = setText(f, setHead(f, read(f)));
    const list = plain(f);
    if (list) html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, () => '<noscript><p class="empty">Ticking titles off needs JavaScript. Here is the plain list; the <a href="watch-order.html">watch order guide</a> works without it too.</p>' + list + '</noscript>');
    // One plain link to the guide in every footer.
    if (!/<footer[\s\S]*watch-order\.html/.test(html)) html = html.replace(/(<footer[^>]*>\s*<div>[\s\S]*?)(<\/div>)/, '$1 · <a href="watch-order.html">Watch order guide</a>$2');
    write(f, html);
});

// A page keeps its sitemap date until its own file changes.
const oldMap = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? read('sitemap.xml') : '';
const { execSync } = require('child_process');
const changed = f => { try { return execSync('git status --porcelain -- ' + f, { cwd: ROOT }).toString().trim() !== ''; } catch (e) { return true; } };
// Otherwise its date is the day of the last commit that touched it (a page edited and committed by hand counts too).
const committed = f => { try { const t = Number(execSync('git log -1 --format=%ct -- ' + f, { cwd: ROOT }).toString().trim()); return t ? new Date(t * 1000).toISOString().slice(0, 10) : ''; } catch (e) { return ''; } };
const lastmod = f => { if (changed(f)) return TODAY; const m = oldMap.match(new RegExp('<loc>' + url(f).replace(/[.]/g, '\\.') + '</loc><lastmod>([^<]+)')), c = committed(f), o = m ? m[1] : ''; return (c > o ? c : o) || TODAY; };
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    Object.keys(PAGES).filter(f => !NOINDEX[f]).map(f => '  <url><loc>' + url(f) + '</loc><lastmod>' + lastmod(f) + '</lastmod></url>').join('\n') + '\n</urlset>\n');

write('llms.txt', `# MCU Watchlist

> Free, open web app for watching the Marvel Cinematic Universe in order. It lists ${W.MCU_TITLES.length} MCU titles and ${W.MCU_EXTENDED.length} from related Marvel universes (X-Men, Spider-Man, classic Marvel films, Marvel TV), and saves progress in the browser. No account, no ads, works offline.

## Start here
- [Watch order guide](${url('watch-order.html')}): all MCU films in release and chronological order, essentials, running times and common questions, as plain HTML

## Checklists
${['index.html', 'chronological.html', 'x-men.html', 'spider-man.html', 'classic-marvel.html', 'marvel-tv.html', 'my-orders.html'].map(f => `- [${PAGES[f][0]}](${url(f)}): ${PAGES[f][1]}`).join('\n')}

## Maps and connections
${['connections.html', 'multiverse.html', 'multiverse-timeline.html', 'mcu-timeline.html', 'flowchart.html', 'x-men-timeline.html', 'spider-man-flowchart.html', 'marvel-tv-timeline.html', 'classic-marvel-timeline.html'].map(f => `- [${PAGES[f][0]}](${url(f)}): ${PAGES[f][1]}`).join('\n')}

## Source
- [GitHub repository](${REPO}): plain HTML, CSS and JavaScript; the title data is in assets/data.js and assets/data-extended.js
`);
