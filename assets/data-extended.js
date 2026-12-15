/*
 * MCU Watchlist Tracker — related Marvel universes outside the official MCU timeline.
 *
 * Same fields as data.js, plus:
 *   universe  xmen | spider | tv  (see MCU_UNIVERSES; MCU titles have no universe field)
 *   group     Section on that universe's own page (see MCU_UNIVERSES[...].groups)
 *   main      true = ties directly into the MCU (a character or story carries over)
 *
 * These titles have no Marvel Studios phase. In the Completionist view they are placed
 * by release date next to the MCU phase that was running when they came out.
 * NEVER change an existing id: saved progress is keyed on it.
 *
 * Last reviewed: December 2026.
 */
window.MCU_UNIVERSES = {
    mcu:    { label: 'MCU', page: 'completionist.html' },
    xmen:   { label: 'X-Men', page: 'x-men.html', groups: [
        { key: 'fox',      label: 'Films',     title: "Fox's X-Men Films (2000 – 2020)" },
        { key: 'animated', label: 'Animation', title: 'X-Men: The Animated Series & X-Men ’97' },
        { key: 'foxtv',    label: 'TV',        title: 'Legion & The Gifted (2017 – 2019)' }
    ] },
    spider: { label: 'Spider-Man', page: 'spider-man.html', groups: [
        { key: 'raimi',  label: 'Raimi',  title: 'Sam Raimi Trilogy (2002 – 2007)' },
        { key: 'webb',   label: 'Webb',   title: 'The Amazing Spider-Man (2012 – 2014)' },
        { key: 'sony',   label: 'Sony',   title: "Sony's Live-Action Spider-Man Universe (2018 – 2026)" },
        { key: 'verse',  label: 'Verse',  title: 'Spider-Verse Animated Films (2018 – 2027)' }
    ] },
    tv:     { label: 'Marvel TV', page: 'marvel-tv.html', groups: [
        { key: 'abc',   label: 'ABC',   title: 'ABC Series (2013 – 2020)' },
        { key: 'young', label: 'Hulu',  title: 'Hulu & Freeform Series (2017 – 2020)' }
    ] }
};

window.MCU_EXTENDED = [
    /* ── X-Men ── */
    { id: 'xm_x1',      universe: 'xmen', group: 'fox', title: 'X-Men', date: '2000-07-14', type: 'movie', main: true, note: 'Professor X, Magneto, Cyclops and Mystique return in Avengers: Doomsday.' },
    { id: 'xm_x2',      universe: 'xmen', group: 'fox', title: 'X2', date: '2003-05-02', type: 'movie', main: true, note: "Nightcrawler (Alan Cumming) also returns in Avengers: Doomsday." },
    { id: 'xm_x3',      universe: 'xmen', group: 'fox', title: 'X-Men: The Last Stand', date: '2006-05-26', type: 'movie', main: true, note: "Kelsey Grammer's Beast appears in The Marvels and returns in Avengers: Doomsday." },
    { id: 'xm_wolv1',   universe: 'xmen', group: 'fox', title: 'X-Men Origins: Wolverine', date: '2009-05-01', type: 'movie', main: false },
    { id: 'xm_fc',      universe: 'xmen', group: 'fox', title: 'X-Men: First Class', date: '2011-06-03', type: 'movie', main: false, note: 'Set in 1962, with younger Charles and Erik.' },
    { id: 'xm_wolv2',   universe: 'xmen', group: 'fox', title: 'The Wolverine', date: '2013-07-26', type: 'movie', main: false },
    { id: 'xm_dofp',    universe: 'xmen', group: 'fox', title: 'X-Men: Days of Future Past', date: '2014-05-23', type: 'movie', main: false, note: 'Brings the original and First Class casts together.' },
    { id: 'xm_dp1',     universe: 'xmen', group: 'fox', title: 'Deadpool', date: '2016-02-12', type: 'movie', main: true, note: 'Wade Wilson joins the MCU in Deadpool & Wolverine.' },
    { id: 'xm_apoc',    universe: 'xmen', group: 'fox', title: 'X-Men: Apocalypse', date: '2016-05-27', type: 'movie', main: false },
    { id: 'xm_logan',   universe: 'xmen', group: 'fox', title: 'Logan', date: '2017-03-03', type: 'movie', main: true, note: "Deadpool & Wolverine opens at this Logan's grave." },
    { id: 'xm_dp2',     universe: 'xmen', group: 'fox', title: 'Deadpool 2', date: '2018-05-18', type: 'movie', main: true },
    { id: 'xm_dp',      universe: 'xmen', group: 'fox', title: 'Dark Phoenix', date: '2019-06-07', type: 'movie', main: false },
    { id: 'xm_nm',      universe: 'xmen', group: 'fox', title: 'The New Mutants', date: '2020-08-28', type: 'movie', main: false },
    { id: 'xm_tas',     universe: 'xmen', group: 'animated', title: 'X-Men: The Animated Series (Seasons 1–5)', date: '1992-10-31', type: 'animation', main: false, note: "X-Men ’97 picks up right where it ends." },
    { id: 'xm_97_1',    universe: 'xmen', group: 'animated', title: 'X-Men ’97 (Season 1)', date: '2024-03-20', type: 'animation', main: false },
    { id: 'xm_97_2',    universe: 'xmen', group: 'animated', title: 'X-Men ’97 (Season 2)', date: '2026-07-01', type: 'animation', main: false },
    { id: 'xm_legion1', universe: 'xmen', group: 'foxtv', title: 'Legion (Season 1)', date: '2017-02-08', type: 'series', main: false },
    { id: 'xm_legion2', universe: 'xmen', group: 'foxtv', title: 'Legion (Season 2)', date: '2018-04-03', type: 'series', main: false },
    { id: 'xm_legion3', universe: 'xmen', group: 'foxtv', title: 'Legion (Season 3)', date: '2019-06-24', type: 'series', main: false },
    { id: 'xm_gifted1', universe: 'xmen', group: 'foxtv', title: 'The Gifted (Season 1)', date: '2017-10-02', type: 'series', main: false },
    { id: 'xm_gifted2', universe: 'xmen', group: 'foxtv', title: 'The Gifted (Season 2)', date: '2018-09-25', type: 'series', main: false },

    /* ── Spider-Man ── */
    { id: 'sp_raimi1',  universe: 'spider', group: 'raimi', title: 'Spider-Man', date: '2002-05-03', type: 'movie', main: true, note: "Tobey Maguire's Peter Parker returns in Spider-Man: No Way Home." },
    { id: 'sp_raimi2',  universe: 'spider', group: 'raimi', title: 'Spider-Man 2', date: '2004-06-30', type: 'movie', main: true, note: 'Doctor Octopus returns in No Way Home.' },
    { id: 'sp_raimi3',  universe: 'spider', group: 'raimi', title: 'Spider-Man 3', date: '2007-05-04', type: 'movie', main: true, note: 'Sandman returns in No Way Home.' },
    { id: 'sp_tasm1',   universe: 'spider', group: 'webb', title: 'The Amazing Spider-Man', date: '2012-07-03', type: 'movie', main: true, note: "Andrew Garfield's Peter Parker and the Lizard return in No Way Home." },
    { id: 'sp_tasm2',   universe: 'spider', group: 'webb', title: 'The Amazing Spider-Man 2', date: '2014-05-02', type: 'movie', main: true, note: 'Electro returns in No Way Home.' },
    { id: 'sp_venom1',  universe: 'spider', group: 'sony', title: 'Venom', date: '2018-10-05', type: 'movie', main: false },
    { id: 'sp_venom2',  universe: 'spider', group: 'sony', title: 'Venom: Let There Be Carnage', date: '2021-10-01', type: 'movie', main: true, note: 'Its end scene pulls Eddie Brock into the MCU, just before No Way Home.' },
    { id: 'sp_morbius', universe: 'spider', group: 'sony', title: 'Morbius', date: '2022-04-01', type: 'movie', main: false, note: "The MCU's Vulture lands in this world after No Way Home." },
    { id: 'sp_mweb',    universe: 'spider', group: 'sony', title: 'Madame Web', date: '2024-02-14', type: 'movie', main: false },
    { id: 'sp_venom3',  universe: 'spider', group: 'sony', title: 'Venom: The Last Dance', date: '2024-10-25', type: 'movie', main: false },
    { id: 'sp_kraven',  universe: 'spider', group: 'sony', title: 'Kraven the Hunter', date: '2024-12-13', type: 'movie', main: false },
    { id: 'sp_noir1',   universe: 'spider', group: 'sony', title: 'Spider-Noir (Season 1)', date: '2026-05-27', type: 'series', main: false, note: 'A 1930s world of its own, not tied to the Venom films.' },
    { id: 'sp_verse1',  universe: 'spider', group: 'verse', title: 'Spider-Man: Into the Spider-Verse', date: '2018-12-14', type: 'animation', main: false },
    { id: 'sp_verse2',  universe: 'spider', group: 'verse', title: 'Spider-Man: Across the Spider-Verse', date: '2023-06-02', type: 'animation', main: false },
    { id: 'sp_verse3',  universe: 'spider', group: 'verse', title: 'Spider-Man: Beyond the Spider-Verse', date: '2027-06-18', type: 'animation', main: false },

    /* ── Marvel Television ── */
    { id: 'tv_aos1',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 1)', date: '2013-09-24', type: 'series', main: true, note: 'Coulson is back after The Avengers; the story turns with Captain America: The Winter Soldier.' },
    { id: 'tv_aos2',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 2)', date: '2014-09-23', type: 'series', main: false },
    { id: 'tv_aos3',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 3)', date: '2015-09-29', type: 'series', main: false },
    { id: 'tv_aos4',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 4)', date: '2016-09-20', type: 'series', main: false },
    { id: 'tv_aos5',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 5)', date: '2017-12-01', type: 'series', main: false },
    { id: 'tv_aos6',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 6)', date: '2019-05-10', type: 'series', main: false },
    { id: 'tv_aos7',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 7)', date: '2020-05-27', type: 'series', main: false },
    { id: 'tv_carter1',  universe: 'tv', group: 'abc', title: 'Agent Carter (Season 1)', date: '2015-01-06', type: 'series', main: true, note: 'Peggy Carter in 1946, after Captain America: The First Avenger.' },
    { id: 'tv_carter2',  universe: 'tv', group: 'abc', title: 'Agent Carter (Season 2)', date: '2016-01-19', type: 'series', main: false },
    { id: 'tv_inhumans', universe: 'tv', group: 'abc', title: 'Inhumans', date: '2017-09-29', type: 'series', main: false },
    { id: 'tv_run1',     universe: 'tv', group: 'young', title: 'Runaways (Season 1)', date: '2017-11-21', type: 'series', main: false },
    { id: 'tv_run2',     universe: 'tv', group: 'young', title: 'Runaways (Season 2)', date: '2018-12-21', type: 'series', main: false },
    { id: 'tv_run3',     universe: 'tv', group: 'young', title: 'Runaways (Season 3)', date: '2019-12-13', type: 'series', main: false },
    { id: 'tv_cloak1',   universe: 'tv', group: 'young', title: 'Cloak & Dagger (Season 1)', date: '2018-06-07', type: 'series', main: false },
    { id: 'tv_cloak2',   universe: 'tv', group: 'young', title: 'Cloak & Dagger (Season 2)', date: '2019-04-04', type: 'series', main: false },
    { id: 'tv_helstrom', universe: 'tv', group: 'young', title: 'Helstrom', date: '2020-10-16', type: 'series', main: false }
];
