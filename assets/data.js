/*
 * MCU Watchlist Tracker — single source of truth for every title.
 *
 * Fields
 *   id      Storage id. NEVER change an existing id: saved progress is keyed on it
 *           (localStorage key = `mcu-global-<id>-<dl|wt>`).
 *   title   Display title.
 *   date    US release date (YYYY-MM-DD). Use YYYY-MM or YYYY when the day is unknown;
 *           a partial date sorts at the end of its month or year and counts as released
 *           only once that whole period is over.
 *   type    movie | series | defenders | animation | short | special
 *   phase   Marvel Studios phase (1–7). Defenders Saga shows use the phase they aired in.
 *           Marvel has not named what comes after Secret Wars; titles dated after it use 7.
 *   main    true = essential for the main Infinity / Multiverse Saga storyline.
 *   chrono  In-universe order (lower = earlier). Used by the chronological view.
 *           Follows Marvel's official Disney+ timeline order; titles not on it yet are
 *           placed by their setting.
 *   era     Era key for the chronological view (see ERAS).
 *   setIn   Short in-universe setting label, shown in the chronological view.
 *   note    Optional one-line context.
 *   released  Optional. Forces "released" when only a year/month is known.
 *
 * Announced titles go in as soon as they have at least a year. Until the date arrives they
 * show a countdown, are left out of the progress counts and can't be marked; on the day
 * they come out they turn into normal titles by themselves. If a date moves, change it here.
 *
 * Phase 5 / 6 split follows Marvel's own phase lists (Phase 5 ends with Ironheart).
 *
 * Last reviewed: December 18, 2026 (Avengers: Doomsday release day).
 */
window.MCU_PHASES = {
    1: { label: 'Phase 01', title: 'Avengers Assembled', saga: 'Infinity Saga' },
    2: { label: 'Phase 02', title: 'Stones & New Threats', saga: 'Infinity Saga' },
    3: { label: 'Phase 03', title: 'Infinity War & Endgame', saga: 'Infinity Saga' },
    4: { label: 'Phase 04', title: 'Aftermath & the Multiverse', saga: 'Multiverse Saga' },
    5: { label: 'Phase 05', title: 'New Heroes & a Fractured Multiverse', saga: 'Multiverse Saga' },
    6: { label: 'Phase 06', title: 'The Road to Secret Wars', saga: 'Multiverse Saga' },
    7: { label: 'Next', title: 'After Secret Wars (announced so far)', saga: 'After the Multiverse Saga' }
};

window.MCU_ERAS = {
    past:     { label: 'Era 01', title: 'The Distant Past & the 20th Century' },
    rise:     { label: 'Era 02', title: 'Rise of the Avengers (2010 – 2012)' },
    miracles: { label: 'Era 03', title: 'The Age of Miracles (2012 – 2015)' },
    accords:  { label: 'Era 04', title: 'Sokovia Accords to Infinity War (2016 – 2018)' },
    blip:     { label: 'Era 05', title: 'The Blip & Its Aftermath (2023 – 2026)' },
    modern:   { label: 'Era 06', title: 'The New Age & the Multiversal War (2026 – )' },
    alt:      { label: 'Elsewhere', title: 'Alternate Universes (watch any time)' }
};

window.MCU_TYPES = {
    movie:     { label: 'Movie',     short: 'M' },
    series:    { label: 'Series',    short: 'TV' },
    defenders: { label: 'Defenders', short: 'DEF' },
    animation: { label: 'Animation', short: 'A' },
    short:     { label: 'One-Shot',  short: 'S' },
    special:   { label: 'Special',   short: 'SP' }
};

window.MCU_TITLES = [
    /* ───────── Phase 1 ───────── */
    { id: 'm2',     title: 'Iron Man', date: '2008-05-02', type: 'movie', phase: 1, main: true,  chrono: 200, era: 'rise', setIn: '2010' },
    { id: 'o_hulk', title: 'The Incredible Hulk', date: '2008-06-13', type: 'movie', phase: 1, main: false, chrono: 220, era: 'rise', setIn: '2011' },
    { id: 'o_im2',  title: 'Iron Man 2', date: '2010-05-07', type: 'movie', phase: 1, main: false, chrono: 210, era: 'rise', setIn: '2011' },
    { id: 'c4',     title: 'The Consultant', date: '2011-09-13', type: 'short', phase: 1, main: false, chrono: 250, era: 'rise', setIn: '2011' },
    { id: 'm3',     title: 'Thor', date: '2011-05-06', type: 'movie', phase: 1, main: true,  chrono: 240, era: 'rise', setIn: '2011' },
    { id: 'c5',     title: 'A Funny Thing Happened on the Way to Thor’s Hammer', date: '2011-10-25', type: 'short', phase: 1, main: false, chrono: 230, era: 'rise', setIn: '2011' },
    { id: 'm1',     title: 'Captain America: The First Avenger', date: '2011-07-22', type: 'movie', phase: 1, main: true,  chrono: 110, era: 'past', setIn: '1942 – 1945' },
    { id: 'm4',     title: 'The Avengers', date: '2012-05-04', type: 'movie', phase: 1, main: true,  chrono: 260, era: 'rise', setIn: '2012' },
    { id: 'c10',    title: 'Item 47', date: '2012-09-25', type: 'short', phase: 1, main: false, chrono: 270, era: 'rise', setIn: '2012' },

    /* ───────── Phase 2 ───────── */
    { id: 'o1',      title: 'Iron Man 3', date: '2013-05-03', type: 'movie', phase: 2, main: false, chrono: 300, era: 'miracles', setIn: 'Dec 2012' },
    { id: 'c8',      title: 'Agent Carter (One-Shot)', date: '2013-09-24', type: 'short', phase: 2, main: false, chrono: 120, era: 'past', setIn: '1946' },
    { id: 'o_thor2', title: 'Thor: The Dark World', date: '2013-11-08', type: 'movie', phase: 2, main: false, chrono: 295, era: 'miracles', setIn: '2013', note: 'Set in 2013, but Marvel’s official timeline lists it before Iron Man 3.' },
    { id: 'c12',     title: 'All Hail the King', date: '2014-02-04', type: 'short', phase: 2, main: false, chrono: 310, era: 'miracles', setIn: '2013' },
    { id: 'm5',      title: 'Captain America: The Winter Soldier', date: '2014-04-04', type: 'movie', phase: 2, main: true,  chrono: 330, era: 'miracles', setIn: '2014' },
    { id: 'm6',      title: 'Guardians of the Galaxy', date: '2014-08-01', type: 'movie', phase: 2, main: true,  chrono: 340, era: 'miracles', setIn: '2014' },
    { id: 'c16',     title: 'Daredevil (Season 1)', date: '2015-04-10', type: 'defenders', phase: 2, main: false, chrono: 365, era: 'miracles', setIn: '2015' },
    { id: 'm7',      title: 'Avengers: Age of Ultron', date: '2015-05-01', type: 'movie', phase: 2, main: true,  chrono: 370, era: 'miracles', setIn: '2015' },
    { id: 'm8',      title: 'Ant-Man', date: '2015-07-17', type: 'movie', phase: 2, main: true,  chrono: 375, era: 'miracles', setIn: '2015' },
    { id: 'c17',     title: 'Jessica Jones (Season 1)', date: '2015-11-20', type: 'defenders', phase: 2, main: false, chrono: 367, era: 'miracles', setIn: '2015' },

    /* ───────── Phase 3 ───────── */
    { id: 'c20',      title: 'Daredevil (Season 2)', date: '2016-03-18', type: 'defenders', phase: 2, main: false, chrono: 390, era: 'miracles', setIn: '2015 – 2016' },
    { id: 'm9',       title: 'Captain America: Civil War', date: '2016-05-06', type: 'movie', phase: 3, main: true,  chrono: 400, era: 'accords', setIn: '2016' },
    { id: 'c21',      title: 'Luke Cage (Season 1)', date: '2016-09-30', type: 'defenders', phase: 3, main: false, chrono: 395, era: 'miracles', setIn: '2015 – 2016' },
    { id: 'm11',      title: 'Doctor Strange', date: '2016-11-04', type: 'movie', phase: 3, main: true,  chrono: 450, era: 'accords', setIn: '2016 – 2017' },
    { id: 'c23',      title: 'Iron Fist (Season 1)', date: '2017-03-17', type: 'defenders', phase: 3, main: false, chrono: 397, era: 'accords', setIn: '2016' },
    { id: 'o2',       title: 'Guardians of the Galaxy Vol. 2', date: '2017-05-05', type: 'movie', phase: 3, main: false, chrono: 345, era: 'miracles', setIn: '2014' },
    { id: 'm10',      title: 'Spider-Man: Homecoming', date: '2017-07-07', type: 'movie', phase: 3, main: true,  chrono: 430, era: 'accords', setIn: '2016' },
    { id: 'c24',      title: 'The Defenders', date: '2017-08-18', type: 'defenders', phase: 3, main: false, chrono: 398, era: 'accords', setIn: '2016' },
    { id: 'm12',      title: 'Thor: Ragnarok', date: '2017-11-03', type: 'movie', phase: 3, main: true,  chrono: 471, era: 'accords', setIn: '2017' },
    { id: 'c28',      title: 'The Punisher (Season 1)', date: '2017-11-17', type: 'defenders', phase: 3, main: false, chrono: 440, era: 'accords', setIn: '2016 – 2017' },
    { id: 'm13',      title: 'Black Panther', date: '2018-02-16', type: 'movie', phase: 3, main: true,  chrono: 415, era: 'accords', setIn: '2016' },
    { id: 'c29',      title: 'Jessica Jones (Season 2)', date: '2018-03-08', type: 'defenders', phase: 3, main: false, chrono: 455, era: 'accords', setIn: '2017' },
    { id: 'm14',      title: 'Avengers: Infinity War', date: '2018-04-27', type: 'movie', phase: 3, main: true,  chrono: 500, era: 'accords', setIn: '2018' },
    { id: 'c30',      title: 'Luke Cage (Season 2)', date: '2018-06-22', type: 'defenders', phase: 3, main: false, chrono: 460, era: 'accords', setIn: '2017' },
    { id: 'o3',       title: 'Ant-Man and the Wasp', date: '2018-07-06', type: 'movie', phase: 3, main: true,  chrono: 490, era: 'accords', setIn: '2018' },
    { id: 'c31',      title: 'Iron Fist (Season 2)', date: '2018-09-07', type: 'defenders', phase: 3, main: false, chrono: 465, era: 'accords', setIn: '2017' },
    { id: 'c32',      title: 'Daredevil (Season 3)', date: '2018-10-19', type: 'defenders', phase: 3, main: false, chrono: 470, era: 'accords', setIn: '2017' },
    { id: 'c34',      title: 'The Punisher (Season 2)', date: '2019-01-18', type: 'defenders', phase: 3, main: false, chrono: 472, era: 'accords', setIn: '2017 – 2018' },
    { id: 'o_capmar', title: 'Captain Marvel', date: '2019-03-08', type: 'movie', phase: 3, main: true,  chrono: 130, era: 'past', setIn: '1995' },
    { id: 'm15',      title: 'Avengers: Endgame', date: '2019-04-26', type: 'movie', phase: 3, main: true,  chrono: 600, era: 'blip', setIn: '2018 / 2023' },
    { id: 'c35',      title: 'Jessica Jones (Season 3)', date: '2019-06-14', type: 'defenders', phase: 3, main: false, chrono: 475, era: 'accords', setIn: '2018' },
    { id: 'm16',      title: 'Spider-Man: Far From Home', date: '2019-07-02', type: 'movie', phase: 3, main: true,  chrono: 660, era: 'blip', setIn: '2024' },

    /* ───────── Phase 4 ───────── */
    { id: 's_wanda',    title: 'WandaVision', date: '2021-01-15', type: 'series', phase: 4, main: true,  chrono: 620, era: 'blip', setIn: '2023' },
    { id: 's_falcon',   title: 'The Falcon and the Winter Soldier', date: '2021-03-19', type: 'series', phase: 4, main: true,  chrono: 640, era: 'blip', setIn: '2024' },
    { id: 's_loki1',    title: 'Loki (Season 1)', date: '2021-06-09', type: 'series', phase: 4, main: true,  chrono: 610, era: 'blip', setIn: 'Outside time', note: 'Starts in 2012 — the branch Loki from Endgame.' },
    { id: 'o_bw',       title: 'Black Widow', date: '2021-07-09', type: 'movie', phase: 4, main: false, chrono: 410, era: 'accords', setIn: '2016' },
    { id: 'c46',        title: 'What If...? (Season 1)', date: '2021-08-11', type: 'animation', phase: 4, main: false, chrono: 900, era: 'alt', setIn: 'Multiverse' },
    { id: 'o_shang',    title: 'Shang-Chi and the Legend of the Ten Rings', date: '2021-09-03', type: 'movie', phase: 4, main: false, chrono: 630, era: 'blip', setIn: '2024' },
    { id: 'o_eternals', title: 'Eternals', date: '2021-11-05', type: 'movie', phase: 4, main: false, chrono: 670, era: 'blip', setIn: '2024' },
    { id: 's_hawkeye',  title: 'Hawkeye', date: '2021-11-24', type: 'series', phase: 4, main: false, chrono: 700, era: 'blip', setIn: 'Christmas 2024' },
    { id: 'm19_nwh',    title: 'Spider-Man: No Way Home', date: '2021-12-17', type: 'movie', phase: 4, main: true,  chrono: 680, era: 'blip', setIn: '2024' },
    { id: 's_moon',     title: 'Moon Knight', date: '2022-03-30', type: 'series', phase: 4, main: false, chrono: 710, era: 'blip', setIn: '2025' },
    { id: 'm20_doc2',   title: 'Doctor Strange in the Multiverse of Madness', date: '2022-05-06', type: 'movie', phase: 4, main: true,  chrono: 690, era: 'blip', setIn: '2024' },
    { id: 's_msmarvel', title: 'Ms. Marvel', date: '2022-06-08', type: 'series', phase: 4, main: false, chrono: 750, era: 'blip', setIn: '2025' },
    { id: 'o_thor4',    title: 'Thor: Love and Thunder', date: '2022-07-08', type: 'movie', phase: 4, main: false, chrono: 760, era: 'blip', setIn: '2025' },
    { id: 'c55',        title: 'I Am Groot (Season 1)', date: '2022-08-10', type: 'animation', phase: 4, main: false, chrono: 347, era: 'miracles', setIn: '2014 – 2017' },
    { id: 's_shehulk',  title: 'She-Hulk: Attorney at Law', date: '2022-08-18', type: 'series', phase: 4, main: false, chrono: 740, era: 'blip', setIn: '2025' },
    { id: 'x_wbn',      title: 'Werewolf by Night', date: '2022-10-07', type: 'special', phase: 4, main: false, chrono: 767, era: 'blip', setIn: 'Unknown', note: 'Year never stated; placed where Marvel’s official timeline puts it.' },
    { id: 'o_bp2',      title: 'Black Panther: Wakanda Forever', date: '2022-11-11', type: 'movie', phase: 4, main: false, chrono: 720, era: 'blip', setIn: '2025' },
    { id: 'c58',        title: 'The Guardians of the Galaxy Holiday Special', date: '2022-11-25', type: 'special', phase: 4, main: false, chrono: 770, era: 'blip', setIn: 'Christmas 2025' },

    /* ───────── Phase 5 ───────── */
    { id: 'm21_ant3',    title: 'Ant-Man and the Wasp: Quantumania', date: '2023-02-17', type: 'movie', phase: 5, main: true,  chrono: 780, era: 'blip', setIn: '2025' },
    { id: 'x_groot2',    title: 'I Am Groot (Season 2)', date: '2023-09-06', type: 'animation', phase: 5, main: false, chrono: 348, era: 'miracles', setIn: '2014 – 2017' },
    { id: 'o_gotg3',     title: 'Guardians of the Galaxy Vol. 3', date: '2023-05-05', type: 'movie', phase: 5, main: false, chrono: 790, era: 'blip', setIn: '2026' },
    { id: 's_secret',    title: 'Secret Invasion', date: '2023-06-21', type: 'series', phase: 5, main: false, chrono: 795, era: 'blip', setIn: '2025', note: 'Set in 2025, but Marvel’s official timeline lists it after Guardians Vol. 3.' },
    { id: 's_loki2',     title: 'Loki (Season 2)', date: '2023-10-05', type: 'series', phase: 5, main: true,  chrono: 802, era: 'blip', setIn: 'Outside time', note: 'Picks up right after Loki S1 at the TVA; Marvel places it after The Marvels.' },
    { id: 'o_marvels',   title: 'The Marvels', date: '2023-11-10', type: 'movie', phase: 5, main: false, chrono: 800, era: 'blip', setIn: '2026' },
    { id: 'c64',         title: 'What If...? (Season 2)', date: '2023-12-22', type: 'animation', phase: 5, main: false, chrono: 901, era: 'alt', setIn: 'Multiverse' },
    { id: 's_echo',      title: 'Echo', date: '2024-01-09', type: 'series', phase: 5, main: false, chrono: 730, era: 'blip', setIn: '2025' },
    { id: 'm23_dw',      title: 'Deadpool & Wolverine', date: '2024-07-26', type: 'movie', phase: 5, main: true,  chrono: 805, era: 'blip', setIn: '2024 (Earth-10005)', note: 'Multiverse crossover — leans on the TVA from Loki.' },
    { id: 's_agatha',    title: 'Agatha All Along', date: '2024-09-18', type: 'series', phase: 5, main: false, chrono: 810, era: 'blip', setIn: '2026' },
    { id: 'x_whatif3',   title: 'What If...? (Season 3)', date: '2024-12-22', type: 'animation', phase: 5, main: false, chrono: 902, era: 'alt', setIn: 'Multiverse' },
    { id: 'c69',         title: 'Your Friendly Neighborhood Spider-Man (Season 1)', date: '2025-01-29', type: 'animation', phase: 5, main: false, chrono: 910, era: 'alt', setIn: 'Alternate Earth' },
    { id: 'm24_cap4',    title: 'Captain America: Brave New World', date: '2025-02-14', type: 'movie', phase: 5, main: true,  chrono: 850, era: 'modern', setIn: 'c. 2027' },
    { id: 's_daredevil', title: 'Daredevil: Born Again (Season 1)', date: '2025-03-04', type: 'series', phase: 5, main: false, chrono: 845, era: 'modern', setIn: 'c. 2026' },
    { id: 'o_thunder',   title: 'Thunderbolts*', date: '2025-05-02', type: 'movie', phase: 5, main: true,  chrono: 860, era: 'modern', setIn: 'c. 2027' },
    { id: 'c74',         title: 'Ironheart', date: '2025-06-24', type: 'series', phase: 5, main: false, chrono: 765, era: 'blip', setIn: '2025 – 2026' },

    /* ───────── Phase 6 ───────── */
    { id: 'm25_ff',      title: 'The Fantastic Four: First Steps', date: '2025-07-25', type: 'movie', phase: 6, main: true,  chrono: 862, era: 'modern', setIn: '1964 (Earth-828)', note: 'Set on its own Earth. Thunderbolts* ends with its ship arriving on ours; its own end scene sets up Doomsday.' },
    { id: 'c68',         title: 'Eyes of Wakanda', date: '2025-08-01', type: 'animation', phase: 6, main: false, chrono: 100, era: 'past', setIn: '1260 BC – 1896' },
    { id: 'c70',         title: 'Marvel Zombies', date: '2025-09-24', type: 'animation', phase: 6, main: false, chrono: 903, era: 'alt', setIn: 'Zombie universe', note: 'Follows the What If...? zombie episode.' },
    { id: 'c76',         title: 'Wonder Man', date: '2026-01-27', type: 'series', phase: 6, main: false, chrono: 865, era: 'modern', setIn: 'Post-Blip' },
    { id: 's_dd2',       title: 'Daredevil: Born Again (Season 2)', date: '2026-03-24', type: 'series', phase: 6, main: false, chrono: 870, era: 'modern', setIn: 'After Born Again S1' },
    { id: 'x_punisher',  title: 'The Punisher: One Last Kill', date: '2026-05-12', type: 'special', phase: 6, main: false, chrono: 872, era: 'modern', setIn: 'Before and during Born Again S2' },
    { id: 'o_sp4',       title: 'Spider-Man: Brand New Day', date: '2026-07-31', type: 'movie', phase: 6, main: false, chrono: 875, era: 'modern', setIn: 'Years after No Way Home' },
    { id: 's_vision',    title: 'VisionQuest', date: '2026-10-13', type: 'series', phase: 6, main: false, chrono: 880, era: 'modern', setIn: 'c. 2028' },
    { id: 'm26_dd',      title: 'Avengers: Doomsday', date: '2026-12-18', type: 'movie', phase: 6, main: true,  chrono: 895, era: 'modern', setIn: 'c. 2028 – 2029', note: 'Part one of the two-film finale of the Multiverse Saga; Avengers: Secret Wars follows. It picks up after Thunderbolts*; Marvel hasn’t given its year.' },
    { id: 'x_yfns2',     title: 'Your Friendly Neighborhood Spider-Man (Season 2)', date: '2027-01-13', type: 'animation', phase: 6, main: false, chrono: 911, era: 'alt', setIn: 'Alternate Earth' },
    { id: 'x_dd3',       title: 'Daredevil: Born Again (Season 3)', date: '2027', type: 'series', phase: 6, main: false, chrono: 897, era: 'modern', setIn: 'TBA', note: 'The third and final season.' },
    { id: 'x_mz_ws',     title: 'Marvel Zombies: The Winter Soldier', date: '2027-10', type: 'animation', phase: 6, main: false, chrono: 904, era: 'alt', setIn: 'Zombie universe', note: 'Special; Marvel plans it for Halloween 2027.' },
    { id: 'm27_sw',      title: 'Avengers: Secret Wars', date: '2027-12-17', type: 'movie', phase: 6, main: true,  chrono: 899, era: 'modern', setIn: 'TBA' },

    /* ───────── Announced after Secret Wars (dates can still move) ───────── */
    { id: 'x_xmen28',    title: 'X-Men (title to come)', date: '2028-05-05', type: 'movie', phase: 7, main: false, chrono: 899.1, era: 'modern', setIn: 'TBA', note: 'Directed by Jake Schreier.' },
    { id: 'x_gr28',      title: 'Ghost Rider (2028)', date: '2028-07-28', type: 'movie', phase: 7, main: false, chrono: 899.2, era: 'modern', setIn: 'TBA', note: 'Ryan Gosling stars; directed by Shawn Levy.' },
    { id: 'x_mz_fk',     title: 'Marvel Zombies: The Fist of Khonshu', date: '2028-10', type: 'animation', phase: 7, main: false, chrono: 908, era: 'alt', setIn: 'Zombie universe', note: 'Special with Moon Knight; reported for Halloween 2028.' },
    { id: 'x_bp3',       title: 'Black Panther 3 (working title)', date: '2028-12-15', type: 'movie', phase: 7, main: false, chrono: 899.3, era: 'modern', setIn: 'TBA', note: 'Directed by Ryan Coogler.' },
    { id: 'x_mz_lg',     title: 'Marvel Zombies: The Last Guardian', date: '2029-10', type: 'animation', phase: 7, main: false, chrono: 909, era: 'alt', setIn: 'Zombie universe', note: 'Special; reported for Halloween 2029.' }
];

/*
 * Older page versions stored some *combined* rows under a single id. Each entry maps that
 * old id to every title it stood for. Most of these old ids are titles of their own again,
 * so a mark on one of them means that title only. Only an old id that is no longer a title
 * (c38) is spread, once per browser: its mark is copied to the titles it stood for (where
 * they have no mark of their own yet), then removed.
 *   c38      "The Punisher S2 / Jessica Jones S3"                (old Chronological page)
 *   c23      "Iron Fist (Season 1) & The Defenders"              (old Chronological page)
 *   c35      "Jessica Jones S2 / Luke Cage S2 / Iron Fist S2"    (old Chronological page)
 *   c64      "What If...? / Marvel Zombies"                      (old Chronological page)
 *   s_loki2  "Loki (Seasons 1 & 2)"                              (old Chronological page)
 *   s_shehulk "Echo / She-Hulk / Ms. Marvel"                     (old Chronological page)
 *   c74      "Ironheart / Wonder Man / GotG Holiday Special"     (old Chronological page)
 *   s_secret "Secret Invasion / Agatha All Along"                (old Chronological page)
 *   m24_cap4 "Captain America: Brave New World / Thunderbolts*"  (old Chronological page)
 *   c55      "I Am Groot (Seasons 1 – 2)"                        (before Season 2 got its own row)
 */
window.MCU_LEGACY_IDS = {
    c38: ['c34', 'c35'],
    c23: ['c23', 'c24'],
    c35: ['c29', 'c30', 'c31'],
    c64: ['c46', 'c64', 'x_whatif3', 'c70'],
    s_loki2: ['s_loki1', 's_loki2'],
    s_shehulk: ['s_echo', 's_shehulk', 's_msmarvel'],
    c74: ['c74', 'c76', 'c58'],
    s_secret: ['s_secret', 's_agatha'],
    m24_cap4: ['m24_cap4', 'o_thunder'],
    c55: ['c55', 'x_groot2']
};

/*
 * The very first version (March 2026) kept marks for each page on their own, as `mcu-<page>-<id>-<dl|wt>`,
 * and two pages numbered their rows. What each old id stood for, so those marks can be brought over once
 * (app.js). In a numbered list, row 1 is `cr1` (or `c1`), and "+" joins the titles of a combined row.
 */
window.MCU_FIRST_KEYS = {
    'mcu-ultimate-': {},
    'mcu-movies-': {
        m17_nwh: 'm19_nwh', m18_dw: 'm23_dw', m19_ff: 'm25_ff', m20_dd: 'm26_dd', m21_sw: 'm27_sw',
        o_ant3: 'm21_ant3', o_cap4: 'm24_cap4', o_doc2: 'm20_doc2'
    },
    'mcu-chrono2-': { row: 'cr', rows: 'c68 m1 c8 m25_ff o_capmar m2 o_im2 o_hulk c5 m3 c4 m4 c10 o_thor2 o1 c12 m5 m6 c55+x_groot2 o2 c16 ' +
        'c17 m7 m8 c20 c21 c23+c24 m9 c69 o_bw m13 m10 c28 m11 c29+c30+c31 c32 m12 c34+c35 o3 m14 m15 ' +
        's_loki1+s_loki2 c46+c64+x_whatif3+c70 s_wanda m23_dw o_shang s_falcon m16 o_eternals m19_nwh ' +
        'm20_doc2 s_hawkeye s_moon o_bp2 s_echo+s_shehulk+s_msmarvel o_thor4 c74+c76+c58 m21_ant3 o_gotg3 ' +
        's_secret+s_agatha o_marvels s_daredevil m24_cap4+o_thunder m26_dd m27_sw' },
    'mcu-comp-': { row: 'c', rows: 'm2 o_hulk o_im2 c4 c5 m3 m1 c8 m4 c10 o1 c12 o_thor2 m5 m6 c16 c17 m7 m8 c20 c21 m9 c23 c24 m11 m10 ' +
        'o2 c28 c29 c30 c31 c32 m12 c34 c35 m13 m14 o3 o_capmar m15 m16 s_wanda s_falcon s_loki1 o_bw c46 ' +
        'o_shang o_eternals s_hawkeye m19_nwh s_moon m20_doc2 s_msmarvel o_thor4 c55+x_groot2 s_shehulk o_bp2 ' +
        'c58 m21_ant3 o_gotg3 s_secret s_loki2 o_marvels c64 s_echo m23_dw s_agatha c68 c69 c70 s_daredevil ' +
        'm24_cap4 o_thunder c74 m25_ff c76 m26_dd o_sp4 m27_sw' }
};

/*
 * Share links ("Copy share link") store watched marks as one bit per title, in this order.
 * The order must never change: add new ids at the END only. An id left out still works,
 * because share links spell out any id that isn't in this list.
 */
window.MCU_SHARE_ORDER = [
    'm2', 'o_hulk', 'o_im2', 'c4', 'm3', 'c5', 'm1', 'm4', 'c10', 'o1', 'c8', 'o_thor2', 'c12',
    'm5', 'm6', 'c16', 'm7', 'm8', 'c17', 'c20', 'm9', 'c21', 'm11', 'c23', 'o2', 'm10', 'c24',
    'm12', 'c28', 'm13', 'c29', 'm14', 'c30', 'o3', 'c31', 'c32', 'c34', 'o_capmar', 'm15', 'c35',
    'm16', 's_wanda', 's_falcon', 's_loki1', 'o_bw', 'c46', 'o_shang', 'o_eternals', 's_hawkeye',
    'm19_nwh', 's_moon', 'm20_doc2', 's_msmarvel', 'o_thor4', 'c55', 's_shehulk', 'x_wbn', 'o_bp2',
    'c58', 'm21_ant3', 'x_groot2', 'o_gotg3', 's_secret', 's_loki2', 'o_marvels', 'c64', 's_echo',
    'm23_dw', 's_agatha', 'x_whatif3', 'c69', 'm24_cap4', 's_daredevil', 'o_thunder', 'c74', 'c68',
    'c70', 'm25_ff', 'c76', 's_dd2', 'x_punisher', 'o_sp4', 's_vision', 'm26_dd', 'x_yfns2',
    'x_dd3', 'x_mz_ws', 'm27_sw', 'x_xmen28', 'x_gr28', 'x_mz_fk', 'x_bp3', 'x_mz_lg', 'xm_x1',
    'xm_x2', 'xm_x3', 'xm_wolv1', 'xm_fc', 'xm_wolv2', 'xm_dofp', 'xm_dp1', 'xm_apoc', 'xm_logan',
    'xm_dp2', 'xm_dp', 'xm_nm', 'xm_tas', 'xm_97_1', 'xm_97_2', 'xm_97_3', 'xm_legion1',
    'xm_legion2', 'xm_legion3', 'xm_gifted1', 'xm_gifted2', 'sp_raimi1', 'sp_raimi2', 'sp_raimi3',
    'sp_tasm1', 'sp_tasm2', 'sp_venom1', 'sp_venom2', 'sp_morbius', 'sp_mweb', 'sp_venom3',
    'sp_kraven', 'sp_noir1', 'sp_verse1', 'sp_verse2', 'sp_verse3', 'sp_tv67', 'sp_tv81', 'sp_tas',
    'sp_unl', 'sp_mtv', 'sp_spec', 'sp_usm', 'sp_msm', 'sp_spidey', 'lg_ff1', 'lg_ff2', 'lg_ff3',
    'lg_blade1', 'lg_blade2', 'lg_blade3', 'lg_dd', 'lg_elektra', 'lg_hulk', 'lg_pun1', 'lg_gr1',
    'lg_pun2', 'lg_gr2', 'tv_aos1', 'tv_aos2', 'tv_aos3', 'tv_aos4', 'tv_aos5', 'tv_aos6',
    'tv_aos7', 'tv_carter1', 'tv_carter2', 'tv_inhumans', 'tv_run1', 'tv_run2', 'tv_run3',
    'tv_cloak1', 'tv_cloak2', 'tv_helstrom', 'xm_pryde', 'xm_genx', 'xm_evo', 'xm_wxm', 'sp_tv77',
    'sp_tv81s', 'lg_hulk77', 'lg_howard', 'lg_pun89', 'lg_cap90', 'lg_fury98', 'lg_manthing',
    'lg_bladetv', 'lg_emh', 'lg_modok', 'lg_hitmonkey', 'tv_whih', 'tv_teamthor', 'tv_slingshot',
    'xm_97_4'
];
