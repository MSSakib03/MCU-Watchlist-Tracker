/*
 * MCU Watchlist Tracker — data for the lane charts: the MCU flowchart, the X-Men timeline
 * and the Spider-Man flowchart.
 *
 *   lanes  Columns, left to right.
 *   rows   Rows, top to bottom (years for the timeline, release years for the flowcharts).
 *          { key, label, sub?, soon? }  sub is a small second line under the label; with
 *          soon: true it shows only while a title in the row is still to come.
 *   phases true: the rows follow the MCU's phases. Each row is marked with the phases of the
 *          MCU titles in it (one row can hold the end of one phase and the start of the next),
 *          and each card shows its own phase's colour. A row's sub is added after the phase.
 *   nodes  { key, id, lane, row, label?, sub? }  id = a title id from data.js or
 *          data-extended.js (its title and watched mark come from there). key defaults to id;
 *          give a key when the same title appears twice.
 *   edges  [from, to, kind, route?]  kind: story (same story continues), cross (a character or story
 *          crosses into another universe), cameo (a nod or brief appearance), jump (time travel).
 *          route (optional) draws a line between columns as right angles instead of a curve:
 *          'v' goes down from the card first, 'h' goes sideways first. Use it where a curve
 *          would run behind other cards.
 *   legend Optional labels that replace the default legend text, by edge kind.
 *   dense  Narrower columns for a chart with many lanes.
 *   simple Optional simple version, shown with a Simple / Full chart switch:
 *          { essential: true, intro, note? }  the MCU's essential titles, one column per phase;
 *          { intro, cols: [{ label, sub, color, stops: [{ id, label?, sub? }] }], note? }.
 *          {n} in intro becomes the number of titles.
 *   Cards in one cell are listed in the order given. An edge between two cards in the same
 *   column that would run through another card is drawn around it, along the column's edge.
 */
window.MCU_CHARTS = {
    mcu: {
        title: 'MCU Flowchart',
        dense: true,
        phases: true,
        legend: { story: 'Same hero or team continues', cross: 'Leads into another column' },
        simple: {
            essential: true,
            intro: 'The essential path: {n} titles in release order, one column per phase. Watch these and you can follow the Avengers films.',
            note: 'Phase colours follow the Infinity Stones: Space, Mind, Reality, Power, Time and Soul. The full chart adds every series and side story.'
        },
        lanes: [
            { key: 'street', label: 'Street level', sub: 'Netflix Defenders, Hawkeye & Born Again', color: 'var(--hue-lime)' },
            { key: 'heroes', label: 'New heroes', sub: 'Ant-Man, Wakanda & more', color: 'var(--hue-green)' },
            { key: 'spider', label: 'Spider-Man', sub: 'Tom Holland', color: 'var(--hue-red)' },
            { key: 'cap', label: 'Captain America', sub: 'Steve, Sam, Bucky & the Thunderbolts', color: 'var(--hue-blue)' },
            { key: 'avengers', label: 'Avengers', sub: 'Iron Man, Hulk & the team-ups', color: 'var(--hue-yellow)' },
            { key: 'magic', label: 'Magic', sub: 'Doctor Strange, Wanda & Agatha', color: 'var(--hue-violet)' },
            { key: 'cosmic', label: 'Cosmic', sub: 'Guardians, Captain Marvel & the Fantastic Four', color: 'var(--hue-teal)' },
            { key: 'thor', label: 'Thor & Loki', sub: 'Asgard and the TVA', color: 'var(--hue-orange)' }
        ],
        rows: [
            { key: 'r2008', label: '2008' }, { key: 'r2010', label: '2010' }, { key: 'r2011', label: '2011' },
            { key: 'r2012', label: '2012' }, { key: 'r2013', label: '2013' }, { key: 'r2014', label: '2014' },
            { key: 'r2015', label: '2015' }, { key: 'r2016', label: '2016' }, { key: 'r2017', label: '2017' },
            { key: 'r2018', label: '2018' }, { key: 'r2019', label: '2019' }, { key: 'r2021', label: '2021' },
            { key: 'r2022', label: '2022' }, { key: 'r2023', label: '2023' }, { key: 'r2024', label: '2024' },
            { key: 'r2025', label: '2025' }, { key: 'r2026', label: '2026' }, { key: 'r2027', label: '2027' },
            { key: 'r2028', label: '2028', sub: 'Announced', soon: true }
        ],
        nodes: [
            { id: 'm2', lane: 'avengers', row: 'r2008' },
            { id: 'o_hulk', lane: 'avengers', row: 'r2008', sub: 'Ross returns in Brave New World' },
            { id: 'o_im2', lane: 'avengers', row: 'r2010' },
            { id: 'm3', lane: 'thor', row: 'r2011' },
            { id: 'm1', lane: 'cap', row: 'r2011' },
            { id: 'm4', lane: 'avengers', row: 'r2012' },
            { id: 'o1', lane: 'avengers', row: 'r2013' },
            { id: 'o_thor2', lane: 'thor', row: 'r2013' },
            { id: 'm5', lane: 'cap', row: 'r2014' },
            { id: 'm6', lane: 'cosmic', row: 'r2014' },
            { id: 'c16', lane: 'street', row: 'r2015' },
            { id: 'c17', lane: 'street', row: 'r2015' },
            { id: 'm7', lane: 'avengers', row: 'r2015' },
            { id: 'm8', lane: 'heroes', row: 'r2015' },
            { id: 'c20', lane: 'street', row: 'r2016' },
            { id: 'c21', lane: 'street', row: 'r2016' },
            { id: 'm9', lane: 'cap', row: 'r2016' },
            { id: 'm11', lane: 'magic', row: 'r2016' },
            { id: 'c23', lane: 'street', row: 'r2017' },
            { id: 'c24', lane: 'street', row: 'r2017', sub: 'The four Netflix heroes team up' },
            { id: 'c28', lane: 'street', row: 'r2017' },
            { id: 'o2', lane: 'cosmic', row: 'r2017' },
            { id: 'm10', lane: 'spider', row: 'r2017' },
            { id: 'm12', lane: 'thor', row: 'r2017' },
            { id: 'c29', lane: 'street', row: 'r2018' },
            { id: 'c30', lane: 'street', row: 'r2018' },
            { id: 'c31', lane: 'street', row: 'r2018' },
            { id: 'c32', lane: 'street', row: 'r2018' },
            { id: 'm13', lane: 'heroes', row: 'r2018' },
            { id: 'o3', lane: 'heroes', row: 'r2018' },
            { id: 'm14', lane: 'avengers', row: 'r2018', sub: 'Nearly every hero so far' },
            { id: 'c34', lane: 'street', row: 'r2019' },
            { id: 'c35', lane: 'street', row: 'r2019' },
            { id: 'o_capmar', lane: 'cosmic', row: 'r2019', sub: 'Set in 1995' },
            { id: 'm15', lane: 'avengers', row: 'r2019' },
            { id: 'm16', lane: 'spider', row: 'r2019', sub: 'Right after Endgame' },
            { id: 's_wanda', lane: 'magic', row: 'r2021' },
            { id: 's_falcon', lane: 'cap', row: 'r2021' },
            { id: 'o_bw', lane: 'cap', row: 'r2021', sub: 'Set right after Civil War' },
            { id: 's_loki1', lane: 'thor', row: 'r2021', sub: 'The Loki who escapes in Endgame' },
            { id: 'o_shang', lane: 'heroes', row: 'r2021' },
            { id: 'o_eternals', lane: 'cosmic', row: 'r2021' },
            { id: 's_hawkeye', lane: 'street', row: 'r2021' },
            { id: 'm19_nwh', lane: 'spider', row: 'r2021' },
            { id: 's_moon', lane: 'heroes', row: 'r2022' },
            { id: 's_shehulk', lane: 'heroes', row: 'r2022' },
            { id: 'o_bp2', lane: 'heroes', row: 'r2022' },
            { id: 'm20_doc2', lane: 'magic', row: 'r2022', sub: 'After WandaVision and No Way Home' },
            { id: 'x_wbn', lane: 'magic', row: 'r2022', sub: 'Stands on its own' },
            { id: 's_msmarvel', lane: 'cosmic', row: 'r2022' },
            { id: 'o_thor4', lane: 'thor', row: 'r2022' },
            { id: 'c58', lane: 'cosmic', row: 'r2022', sub: 'Leads into Vol. 3' },
            { id: 'm21_ant3', lane: 'heroes', row: 'r2023' },
            { id: 'o_gotg3', lane: 'cosmic', row: 'r2023' },
            { id: 's_secret', lane: 'cosmic', row: 'r2023', sub: 'The Skrulls from Captain Marvel' },
            { id: 's_loki2', lane: 'thor', row: 'r2023' },
            { id: 'o_marvels', lane: 'cosmic', row: 'r2023' },
            { id: 's_echo', lane: 'street', row: 'r2024', sub: 'Kingpin, after Hawkeye' },
            { id: 'm23_dw', lane: 'thor', row: 'r2024', sub: 'The TVA from Loki' },
            { id: 's_agatha', lane: 'magic', row: 'r2024', sub: 'After WandaVision' },
            { id: 'm24_cap4', lane: 'cap', row: 'r2025' },
            { id: 'o_thunder', lane: 'cap', row: 'r2025', sub: 'The New Avengers' },
            { id: 's_daredevil', lane: 'street', row: 'r2025', sub: 'Continues the Netflix Daredevil' },
            { id: 'c74', lane: 'heroes', row: 'r2025', sub: 'After Wakanda Forever' },
            { id: 'm25_ff', lane: 'cosmic', row: 'r2025', sub: 'Its own Earth, until the end scene' },
            { id: 'c76', lane: 'heroes', row: 'r2026' },
            { id: 's_dd2', lane: 'street', row: 'r2026' },
            { id: 'x_punisher', lane: 'street', row: 'r2026' },
            { id: 'o_sp4', lane: 'spider', row: 'r2026' },
            { id: 's_vision', lane: 'magic', row: 'r2026', sub: 'Vision, after WandaVision' },
            { id: 'm26_dd', lane: 'avengers', row: 'r2026' },
            { id: 'x_dd3', lane: 'street', row: 'r2027' },
            { id: 'm27_sw', lane: 'avengers', row: 'r2027' },
            { id: 'x_xmen28', lane: 'heroes', row: 'r2028', label: 'X-Men' },
            { id: 'x_bp3', lane: 'heroes', row: 'r2028', label: 'Black Panther 3' },
            { id: 'x_gr28', lane: 'magic', row: 'r2028' }
        ],
        edges: [
            // Avengers: the team-ups, and the solo stories that feed them
            ['m2', 'o_im2', 'story'], ['o_im2', 'm4', 'story'], ['o_hulk', 'm4', 'story'], ['m4', 'o1', 'story'],
            ['o1', 'm7', 'story'], ['m7', 'm14', 'story'], ['m14', 'm15', 'story'], ['m15', 'm26_dd', 'story'],
            ['m26_dd', 'm27_sw', 'story'],
            ['m1', 'm4', 'cross'], ['m3', 'm4', 'cross'], ['m7', 'm9', 'cross'],
            ['m9', 'm14', 'cross'], ['m11', 'm14', 'cross'], ['m12', 'm14', 'cross', 'v'], ['m13', 'm14', 'cross'], ['o2', 'm14', 'cross'],
            ['o3', 'm15', 'cross'], ['o_capmar', 'm15', 'cross'],
            ['m15', 'm16', 'cross'], ['m15', 's_wanda', 'cross'], ['m15', 's_falcon', 'cross'],
            ['m9', 'm10', 'cross'], ['m25_ff', 'm26_dd', 'cross', 'h'], ['o_thunder', 'm26_dd', 'cross'],
            // Cameos that tie the newer heroes in: Banner and Carol Danvers in Shang-Chi's end scene,
            // Bruce Banner as Jen's cousin in She-Hulk, Trevor Slattery from Iron Man 3 in Wonder Man
            ['m15', 'o_shang', 'cameo'], ['o_capmar', 'o_shang', 'cameo'], ['m15', 's_shehulk', 'cross'], ['o1', 'c76', 'cross', 'h'],
            // Captain America
            ['m1', 'm5', 'story'], ['m5', 'm9', 'story'], ['m9', 'o_bw', 'story'], ['o_bw', 'o_thunder', 'story'],
            // Yelena, from Black Widow's end scene, hunts Clint in Hawkeye
            ['o_bw', 's_hawkeye', 'cross'],
            ['s_falcon', 'm24_cap4', 'story'],
            // Ross and the Leader return from The Incredible Hulk; the Celestial from Eternals is what they fight over
            ['o_hulk', 'm24_cap4', 'cross'], ['o_eternals', 'm24_cap4', 'cross'], ['m24_cap4', 'o_thunder', 'story'],
            // Spider-Man
            ['m10', 'm16', 'story'], ['m16', 'm19_nwh', 'story'], ['m19_nwh', 'o_sp4', 'story'],
            // Jean Grey, first seen in Brand New Day, goes on to the X-Men film
            ['o_sp4', 'x_xmen28', 'cross', 'v'],
            // Magic
            ['m11', 'm20_doc2', 'story'], ['m19_nwh', 'm20_doc2', 'cross'], ['s_wanda', 'm20_doc2', 'story'], ['m11', 'o_shang', 'cross'], ['s_wanda', 's_agatha', 'story'], ['s_wanda', 's_vision', 'story'], ['s_agatha', 's_vision', 'story'],
            // Thor, Loki and the TVA
            ['m3', 'o_thor2', 'story'], ['o_thor2', 'm12', 'story'], ['m12', 'o_thor4', 'story'],
            ['m15', 's_loki1', 'cross'], ['s_loki1', 's_loki2', 'story'], ['s_loki2', 'm23_dw', 'story'],
            // Cosmic
            ['m6', 'o2', 'story'], ['o2', 'c58', 'story'], ['c58', 'o_gotg3', 'story'],
            ['o_capmar', 'o_marvels', 'story'], ['s_msmarvel', 'o_marvels', 'story'], ['o_capmar', 's_secret', 'story'],
            // New heroes
            ['m8', 'o3', 'story'], ['o3', 'm21_ant3', 'story'], ['o_shang', 's_shehulk', 'cameo'], ['m13', 'o_bp2', 'story'], ['o_bp2', 'c74', 'story'], ['o_bp2', 'x_bp3', 'story'],
            // Street level
            ['c16', 'c20', 'story'], ['c20', 'c24', 'story'], ['c17', 'c24', 'story'], ['c21', 'c24', 'story'], ['c23', 'c24', 'story'], ['c24', 'c32', 'story'],
            ['c17', 'c29', 'story'], ['c29', 'c35', 'story'], ['c21', 'c30', 'story'], ['c23', 'c31', 'story'],
            ['c20', 'c28', 'story'], ['c28', 'c34', 'story'], ['c34', 'x_punisher', 'story'],
            ['c32', 's_daredevil', 'story'], ['c32', 's_hawkeye', 'story'], ['s_hawkeye', 's_echo', 'story'], ['s_echo', 's_daredevil', 'story'],
            ['s_daredevil', 's_dd2', 'story'], ['s_dd2', 'x_dd3', 'story'],
            // Frank breaks out of Fisk's jail at the end of Born Again Season 1; the special goes on from there
            ['s_daredevil', 'x_punisher', 'story'],
            // Frank Castle is next in Spider-Man: Brand New Day
            ['x_punisher', 'o_sp4', 'cross', 'h'],
            // Matt Murdock meets Jen Walters in She-Hulk
            ['c32', 's_shehulk', 'cross']
        ],
        notes: [
            'Each column follows one group of heroes, by release year. The coloured dot on a card shows its phase; a year that holds the end of one phase and the start of the next is marked with both. The thick accent-coloured lines show where one column leads into another, and the team-up films in the middle are where the columns meet.',
            'Essential titles have a glowing edge. Cards with a dashed edge are not out yet.',
            'Moon Knight, Werewolf by Night and Ghost Rider have no link to another title on this chart yet.',
            'Animation and the One-Shots are left off to keep the chart readable. You can track them in the Watchlist under “Complete MCU”.',
            'Crossovers with other Marvel universes are on the X-Men Timeline, the Spider-Man Flowchart and MCU Connections.'
        ]
    },

    xmen: {
        title: 'X-Men Timeline',
        simple: {
            intro: 'The Fox X-Men films in five steps, {n} titles in all. Read each column top to bottom.',
            cols: [
                { label: 'Where it starts', sub: 'Young Charles, Erik and Logan', color: 'var(--hue-slate)', stops: [
                    { id: 'xm_fc', sub: 'set in 1962' }, { id: 'xm_wolv1', sub: 'Logan’s past' }] },
                { label: 'Original timeline', sub: 'The first X-Men cast', color: 'var(--hue-yellow)', stops: [
                    { id: 'xm_x1' }, { id: 'xm_x2' }, { id: 'xm_x3' }, { id: 'xm_wolv2' },
                    { id: 'xm_dofp', sub: 'Logan changes 1973' }] },
                { label: 'Changed timeline', sub: 'After Days of Future Past', color: 'var(--hue-blue)', stops: [
                    { id: 'xm_apoc' }, { id: 'xm_dp' }] },
                { label: 'Wade and Logan', sub: 'Their own stories', color: 'var(--hue-magenta)', stops: [
                    { id: 'xm_dp1' }, { id: 'xm_dp2' }, { id: 'xm_logan', sub: 'set in 2029' }] },
                { label: 'Into the MCU', sub: 'Where the X-Men cross over', color: 'var(--u-mcu)', stops: [
                    { id: 'o_marvels', sub: 'Beast in the end scene' }, { id: 'm23_dw' }, { id: 'm26_dd' }] }
            ],
            note: 'The New Mutants, the animated shows, Legion and The Gifted stand on their own, so they are left out.'
        },
        lanes: [
            { key: 'past', label: 'Shared past', sub: 'Before the timeline splits', color: 'var(--hue-slate)' },
            { key: 'orig', label: 'Original timeline', sub: 'Erased in Days of Future Past', color: 'var(--hue-yellow)' },
            { key: 'new', label: 'Changed timeline', sub: 'After Wolverine changes 1973', color: 'var(--hue-blue)' },
            { key: 'mcu', label: 'MCU', sub: 'Where the X-Men cross over', color: 'var(--u-mcu)' }
        ],
        rows: [
            { key: 'y1962', label: '1962' },
            { key: 'y1973', label: '1973' },
            { key: 'y1979', label: '1979' },
            { key: 'y1983', label: '1983' },
            { key: 'y1992', label: '1992' },
            { key: 'nm', label: 'Year not given' },
            { key: 'x1', label: 'Near future' },
            { key: 'x2', label: 'Months later' },
            { key: 'x3', label: 'Years later' },
            { key: 'w2', label: 'After The Last Stand' },
            { key: 'y2016', label: '2016' },
            { key: 'y2018', label: '2018' },
            { key: 'y2023', label: '2023' },
            { key: 'y2029', label: '2029' },
            { key: 'm1', label: 'MCU · 2023 film' },
            { key: 'm2', label: 'MCU · 2024 film' },
            { key: 'm3', label: 'MCU · 2026 film' }
        ],
        nodes: [
            { id: 'xm_fc', lane: 'past', row: 'y1962', sub: 'Charles and Erik meet' },
            { key: 'dofp73', id: 'xm_dofp', lane: 'past', row: 'y1973', label: 'Days of Future Past (1973)', sub: 'Mystique is stopped: history splits' },
            { id: 'xm_wolv1', lane: 'orig', row: 'y1979', sub: 'Logan gets his adamantium' },
            { id: 'xm_x1', lane: 'orig', row: 'x1' },
            { id: 'xm_x2', lane: 'orig', row: 'x2' },
            { id: 'xm_x3', lane: 'orig', row: 'x3' },
            { id: 'xm_wolv2', lane: 'orig', row: 'w2' },
            { key: 'dofp23', id: 'xm_dofp', lane: 'orig', row: 'y2023', label: 'Days of Future Past (2023)', sub: 'Sentinel war; Logan is sent back' },
            { id: 'xm_apoc', lane: 'new', row: 'y1983' },
            { id: 'xm_dp', lane: 'new', row: 'y1992' },
            { id: 'xm_nm', lane: 'new', row: 'nm', sub: 'Stands on its own' },
            { id: 'xm_dp1', lane: 'new', row: 'y2016' },
            { id: 'xm_dp2', lane: 'new', row: 'y2018', sub: 'Cameo by the newer X-Men' },
            { id: 'xm_logan', lane: 'new', row: 'y2029', sub: 'Which timeline it sits in is debated' },
            { id: 'o_marvels', lane: 'mcu', row: 'm1', sub: 'End scene: Kelsey Grammer’s Beast' },
            { id: 'm23_dw', lane: 'mcu', row: 'm2', sub: 'Deadpool’s world, Logan’s grave, Laura, Pyro' },
            { id: 'm26_dd', lane: 'mcu', row: 'm3', sub: 'The original X-Men cast returns' }
        ],
        edges: [
            ['xm_wolv1', 'xm_x1', 'story'], ['xm_x1', 'xm_x2', 'story'], ['xm_x2', 'xm_x3', 'story'],
            ['xm_x3', 'xm_wolv2', 'story'], ['xm_wolv2', 'dofp23', 'story'],
            ['dofp23', 'dofp73', 'jump'],
            ['xm_fc', 'dofp73', 'story'], ['dofp73', 'xm_apoc', 'story'], ['xm_apoc', 'xm_dp', 'story'],
            ['xm_dp1', 'xm_dp2', 'story'],
            ['xm_dp2', 'm23_dw', 'cross'], ['xm_logan', 'm23_dw', 'cross'],
            ['xm_x3', 'o_marvels', 'cross'], ['xm_x3', 'm26_dd', 'cross'],
            ['m23_dw', 'm26_dd', 'story']
        ],
        notes: [
            'X-Men: The Animated Series and X-Men ’97 are their own universe, and so are Legion and The Gifted, so they are not on this chart.',
            'The year of the first three X-Men films is never given on screen; they are set in “the not-too-distant future” of their release.'
        ]
    },

    spider: {
        title: 'Spider-Man Flowchart',
        lanes: [
            { key: 'raimi', label: 'Tobey Maguire', sub: 'Sam Raimi’s films', color: 'color-mix(in srgb, var(--hue-red) 55%, var(--hue-slate))' },
            { key: 'webb', label: 'Andrew Garfield', sub: 'The Amazing films', color: 'var(--hue-orange)' },
            { key: 'mcu', label: 'Tom Holland', sub: 'The MCU films', color: 'var(--u-mcu)' },
            { key: 'sony', label: 'Venom, villains & Noir', sub: 'Sony’s films', color: 'var(--hue-violet)' },
            { key: 'verse', label: 'Miles Morales', sub: 'The Spider-Verse films', color: 'var(--hue-pink)' }
        ],
        rows: [
            { key: 'r2002', label: '2002' }, { key: 'r2004', label: '2004' }, { key: 'r2007', label: '2007' },
            { key: 'r2012', label: '2012' }, { key: 'r2014', label: '2014' }, { key: 'r2016', label: '2016' },
            { key: 'r2017', label: '2017' }, { key: 'r2018', label: '2018' }, { key: 'r2019', label: '2019' },
            { key: 'r2021', label: '2021' }, { key: 'r2022', label: '2022' }, { key: 'r2023', label: '2023' },
            { key: 'r2024', label: '2024' }, { key: 'r2026', label: '2026' }, { key: 'r2027', label: '2027' }
        ],
        nodes: [
            { id: 'sp_raimi1', lane: 'raimi', row: 'r2002' },
            { id: 'sp_raimi2', lane: 'raimi', row: 'r2004' },
            { id: 'sp_raimi3', lane: 'raimi', row: 'r2007' },
            { id: 'sp_tasm1', lane: 'webb', row: 'r2012' },
            { id: 'sp_tasm2', lane: 'webb', row: 'r2014' },
            { id: 'm9', lane: 'mcu', row: 'r2016', sub: 'Peter joins the MCU' },
            { id: 'm10', lane: 'mcu', row: 'r2017' },
            { id: 'm14', lane: 'mcu', row: 'r2018' },
            { id: 'm15', lane: 'mcu', row: 'r2019' },
            { id: 'm16', lane: 'mcu', row: 'r2019' },
            { id: 'm19_nwh', lane: 'mcu', row: 'r2021', sub: 'Three Spider-Men and their villains meet' },
            { id: 'o_sp4', lane: 'mcu', row: 'r2026' },
            { id: 'sp_venom1', lane: 'sony', row: 'r2018' },
            { id: 'sp_venom2', lane: 'sony', row: 'r2021', sub: 'End scene: Eddie lands in the MCU' },
            { id: 'sp_morbius', lane: 'sony', row: 'r2022', sub: 'End scene: the MCU’s Vulture arrives' },
            { id: 'sp_mweb', lane: 'sony', row: 'r2024' },
            { id: 'sp_venom3', lane: 'sony', row: 'r2024', sub: 'Eddie is back home' },
            { id: 'sp_kraven', lane: 'sony', row: 'r2024' },
            { id: 'sp_noir1', lane: 'sony', row: 'r2026', sub: 'Its own 1930s world' },
            { id: 'sp_verse1', lane: 'verse', row: 'r2018' },
            { id: 'sp_verse2', lane: 'verse', row: 'r2023', sub: 'Live-action Prowler cameo' },
            { id: 'sp_verse3', lane: 'verse', row: 'r2027' }
        ],
        edges: [
            ['sp_raimi1', 'sp_raimi2', 'story'], ['sp_raimi2', 'sp_raimi3', 'story'],
            ['sp_tasm1', 'sp_tasm2', 'story'],
            ['m9', 'm10', 'story'], ['m10', 'm14', 'story'], ['m14', 'm15', 'story'], ['m15', 'm16', 'story'],
            ['m16', 'm19_nwh', 'story'], ['m19_nwh', 'o_sp4', 'story'],
            ['sp_venom1', 'sp_venom2', 'story'], ['sp_venom2', 'sp_venom3', 'story'],
            ['sp_verse1', 'sp_verse2', 'story'], ['sp_verse2', 'sp_verse3', 'story'],
            ['sp_raimi3', 'm19_nwh', 'cross'], ['sp_tasm2', 'm19_nwh', 'cross'], ['sp_venom2', 'm19_nwh', 'cross'],
            ['m19_nwh', 'sp_venom3', 'cross'], ['m19_nwh', 'sp_morbius', 'cross'], ['m10', 'sp_verse2', 'cameo']
        ],
        notes: [
            'No Way Home is where the three live-action Spider-Man worlds meet, so Tobey Maguire’s and Andrew Garfield’s films are the ones worth watching first.',
            'Madame Web, Kraven the Hunter and Spider-Noir have no MCU links.'
        ]
    }
};

/*
 * The multiverse map (multiverse.html): the MCU in the middle and the worlds around it.
 *   center   the MCU itself, with `visits`: other worlds that MCU stories travel to
 *   worlds   one per circle, clockwise from the top
 *     src    which titles belong to it: 'universe:group', or 'mcu:alt' for MCU titles set
 *            outside the main timeline (era 'alt')
 *     short, mini  the name and the small second line inside its circle (mini defaults to earth)
 *     multi  true for a group of several worlds (an anthology, a set of unrelated films), not
 *            one universe: it is drawn as a cluster and marked as a group everywhere
 *     kind   how it meets the MCU: 'crossover' (characters cross over), 'nod' (cameos,
 *            footage or a shared setting), 'branch' (a branch of the MCU's own multiverse)
 *            or 'apart' (no link)
 *     meets  [title id, what happens]: where the two meet, in release order
 */
window.MCU_MULTIVERSE = {
    center: {
        name: 'The MCU', earth: 'Earth-616', page: 'index.html',
        about: 'Marvel Studios’ films and series and the Defenders Saga, on what Loki calls the Sacred Timeline. Every other circle here is measured against it.',
        // [title, what the MCU visits there, short name for the map]
        visits: [
            ['s_loki1', 'The TVA and the end of time', 'The TVA'],
            ['m20_doc2', 'Earth-838, home of the Illuminati', 'Earth-838'],
            ['m21_ant3', 'The Quantum Realm', 'Quantum Realm'],
            ['m23_dw', 'The Void, where the TVA dumps what it prunes', 'The Void'],
            ['m25_ff', 'Earth-828, home of the Fantastic Four', 'Earth-828']
        ]
    },
    worlds: [
        { key: 'fox', name: 'Fox X-Men', short: 'X-Men', earth: 'Earth-10005', color: 'var(--u-xmen)', page: 'x-men.html',
          src: ['xmen:fox'], kind: 'crossover',
          about: 'Fox’s X-Men and Deadpool films. Deadpool & Wolverine names the films’ world Earth-10005.',
          meets: [
              ['o_marvels', 'Monica Rambeau wakes up in the X-Men’s world, where Kelsey Grammer’s Beast greets her.'],
              ['m23_dw', 'The TVA brings Deadpool into the MCU, with a Wolverine from another world.'],
              ['m26_dd', 'Professor X, Magneto, Cyclops, Mystique, Nightcrawler and Beast return from the original films.']
          ] },
        { key: 'raimi', name: 'Tobey Maguire’s Spider-Man', short: 'Tobey Maguire', earth: 'Earth-96283', color: 'color-mix(in srgb, var(--hue-red) 55%, var(--hue-slate))', page: 'spider-man.html',
          src: ['spider:raimi'], kind: 'crossover',
          about: 'Sam Raimi’s three films with Tobey Maguire.',
          meets: [['m19_nwh', 'Tobey Maguire’s Peter Parker crosses over, with Doc Ock, the Green Goblin and Sandman.']] },
        { key: 'webb', name: 'Andrew Garfield’s Spider-Man', short: 'Andrew Garfield', earth: 'Earth-120703', color: 'var(--hue-orange)', page: 'spider-man.html',
          src: ['spider:webb'], kind: 'crossover',
          about: 'Marc Webb’s two films with Andrew Garfield.',
          meets: [['m19_nwh', 'Andrew Garfield’s Peter Parker crosses over, with Electro and the Lizard.']] },
        { key: 'sony', multi: true, name: 'Venom, villains & Noir', short: 'Venom', earth: 'Sony’s own Earths', mini: 'Own Earths',  color: 'var(--hue-violet)', page: 'spider-man.html',
          src: ['spider:sony'], kind: 'crossover',
          about: 'The Venom films, Morbius, Madame Web and Kraven share one world; Spider-Noir is a 1930s world of its own.',
          meets: [
              ['sp_venom2', 'The end scene pulls Eddie Brock into the MCU’s world.'],
              ['m19_nwh', 'Eddie is sent home and leaves a bit of the symbiote behind.'],
              ['sp_morbius', 'The end scene drops the MCU’s Vulture into Morbius’s world.']
          ] },
        { key: 'verse', multi: true, name: 'Miles Morales’ Spider-Man', short: 'Miles Morales', earth: 'Earth-1610 & more', color: 'var(--hue-pink)', page: 'spider-man.html',
          src: ['spider:verse'], kind: 'nod',
          about: 'The animated Spider-Verse films with Miles Morales and Gwen Stacy.',
          meets: [['sp_verse2', 'A live-action Prowler turns up: Donald Glover, Aaron Davis in Homecoming.']] },
        { key: 'cartoons', multi: true, name: 'Animated series', short: 'Cartoons', earth: 'Many Earths', color: 'var(--hue-amber)', page: 'spider-man.html',
          src: ['xmen:animated', 'spider:toons'], kind: 'nod',
          about: 'X-Men: The Animated Series, X-Men ’97 and the Spider-Man cartoons from 1967 on. Each is its own world.',
          meets: [
              ['m19_nwh', 'The three Spider-Men copy the pointing scene from the 1967 cartoon.'],
              ['m20_doc2', 'Professor X has the yellow hover-chair and theme tune of X-Men: The Animated Series.'],
              ['s_msmarvel', 'The same X-Men theme plays in the finale.']
          ] },
        { key: 'foxtv', multi: true, name: 'Legion & The Gifted', short: 'Legion', earth: 'Their own Earths', mini: 'Own Earths', color: 'color-mix(in srgb, var(--hue-violet) 50%, var(--hue-slate))', page: 'x-men.html',
          src: ['xmen:foxtv'], kind: 'apart',
          about: 'Fox’s two X-Men series. Each is set in a world of its own, apart from the films.',
          meets: [] },
        { key: 'legacy', multi: true, name: 'Classic Marvel films', short: 'Classic', earth: 'Many Earths', color: 'var(--hue-green)', page: 'classic-marvel.html',
          src: ['legacy:ff', 'legacy:blade', 'legacy:dd', 'legacy:more'], kind: 'crossover',
          about: 'Fantastic Four, Blade, Daredevil, Elektra, Hulk, the Punisher and Ghost Rider, before the MCU.',
          meets: [['m23_dw', 'In the Void, Blade, Elektra and Johnny Storm return, played by Wesley Snipes, Jennifer Garner and Chris Evans.']] },
        { key: 'tv', multi: true, name: 'Marvel Television', short: 'Marvel TV', earth: 'Close to the MCU', mini: 'ABC & more',  color: 'var(--u-tv)', page: 'marvel-tv.html',
          src: ['tv:abc', 'tv:young'], kind: 'nod',
          about: 'Agents of S.H.I.E.L.D., Agent Carter and the Hulu and Freeform shows. They began in the MCU’s world, but Marvel no longer counts them.',
          meets: [
              ['o_thor2', 'Agents of S.H.I.E.L.D. cleans up after the battle in London.'],
              ['m5', 'Agents of S.H.I.E.L.D. lives through the fall of S.H.I.E.L.D. from this film.'],
              ['m7', 'Fury’s helicarrier comes from Coulson’s secret project in Agents of S.H.I.E.L.D.'],
              ['m20_doc2', 'Anson Mount, Black Bolt in Inhumans, plays another version of him on Earth-838.']
          ] },
        { key: 'alt', multi: true, name: 'What If & other worlds', short: 'What If', earth: 'MCU branches', mini: 'Branches',  color: 'var(--hue-cyan)', page: 'chronological.html',
          src: ['mcu:alt'], kind: 'branch',
          about: 'What If...?, Marvel Zombies and Your Friendly Neighborhood Spider-Man: Marvel Studios shows set in other branches of the MCU’s own multiverse.',
          meets: [
              ['s_loki1', 'The finale breaks the Sacred Timeline open, and the multiverse starts to branch.'],
              ['m20_doc2', 'Captain Carter from What If...? appears in live action on Earth-838.']
          ] }
    ]
};
