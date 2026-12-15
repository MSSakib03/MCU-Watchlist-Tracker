/*
 * MCU Watchlist Tracker — data for the X-Men timeline and the Spider-Man flowchart.
 *
 *   lanes  Columns, left to right.
 *   rows   Rows, top to bottom (years for the timeline, release years for the flowchart).
 *   nodes  { key, id, lane, row, label?, sub? }  id = a title id from data.js or
 *          data-extended.js (its title and watched mark come from there). key defaults to id;
 *          give a key when the same title appears twice.
 *   edges  [from, to, kind]  kind: story (same story continues), cross (a character or story
 *          crosses into another universe), cameo (a nod or brief appearance), jump (time travel).
 */
window.MCU_CHARTS = {
    xmen: {
        title: 'X-Men Timeline',
        lanes: [
            { key: 'past', label: 'Shared past', sub: 'Before the timeline splits', color: '#9aa6bd' },
            { key: 'orig', label: 'Original timeline', sub: 'Erased in Days of Future Past', color: '#f2c94c' },
            { key: 'new', label: 'Changed timeline', sub: 'After Wolverine changes 1973', color: '#5b9bf0' },
            { key: 'mcu', label: 'MCU', sub: 'Where the X-Men cross over', color: '#d4b05a' }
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
            { id: 'o_marvels', lane: 'mcu', row: 'm1', sub: "End scene: Kelsey Grammer's Beast" },
            { id: 'm23_dw', lane: 'mcu', row: 'm2', sub: "Deadpool's world, Logan's grave, Laura, Pyro" },
            { id: 'm26_dd', lane: 'mcu', row: 'm3', sub: 'The original X-Men cast returns' }
        ],
        edges: [
            ['xm_wolv1', 'xm_x1', 'story'], ['xm_x1', 'xm_x2', 'story'], ['xm_x2', 'xm_x3', 'story'],
            ['xm_x3', 'xm_wolv2', 'story'], ['xm_wolv2', 'dofp23', 'story'],
            ['dofp23', 'dofp73', 'jump'],
            ['xm_fc', 'dofp73', 'story'], ['dofp73', 'xm_apoc', 'story'], ['xm_apoc', 'xm_dp', 'story'],
            ['xm_dp1', 'xm_dp2', 'story'],
            ['xm_dp2', 'm23_dw', 'cross'], ['xm_logan', 'm23_dw', 'cross'],
            ['xm_x3', 'o_marvels', 'cameo'], ['xm_x3', 'm26_dd', 'cross'],
            ['o_marvels', 'm23_dw', 'story'], ['m23_dw', 'm26_dd', 'story']
        ],
        notes: [
            'X-Men: The Animated Series and X-Men ’97 are their own universe, and so are Legion and The Gifted, so they are not on this chart.',
            'The year of the first three X-Men films is never given on screen; they are set in “the not-too-distant future” of their release.'
        ]
    },

    spider: {
        title: 'Spider-Man Flowchart',
        lanes: [
            { key: 'raimi', label: 'Sam Raimi', sub: 'Tobey Maguire', color: '#e0484b' },
            { key: 'webb', label: 'The Amazing', sub: 'Andrew Garfield', color: '#5b9bf0' },
            { key: 'mcu', label: 'MCU', sub: 'Tom Holland', color: '#d4b05a' },
            { key: 'sony', label: "Sony's universe", sub: 'Venom and friends', color: '#a07bff' },
            { key: 'verse', label: 'Spider-Verse', sub: 'Animated', color: '#ff5fa2' }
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
            { id: 'sp_morbius', lane: 'sony', row: 'r2022', sub: "End scene: the MCU's Vulture arrives" },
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
            ['m19_nwh', 'sp_venom3', 'cross'], ['m10', 'sp_morbius', 'cameo'], ['m10', 'sp_verse2', 'cameo']
        ],
        notes: [
            'No Way Home is where the three live-action Spider-Man worlds meet, so the Raimi and Amazing films are the ones worth watching first.',
            'Madame Web, Kraven the Hunter and Spider-Noir have no MCU links.'
        ]
    }
};
