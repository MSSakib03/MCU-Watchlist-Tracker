/*
 * MCU Watchlist Tracker — data for the line maps: timelines drawn as a main line with
 * branches, jumps and crossovers (assets/lines.js draws them).
 *
 *   multiverse  The Multiverse Timeline page: every Marvel screen universe as parallel lines,
 *               in release order, with a chooser at the top.
 *   mcuStory    The MCU Timeline page: the MCU in story order.
 *   mcuFlow     The Line view of the MCU Flowchart: the essential path in release order.
 *   xmen        The Line view of the X-Men Timeline, in story order.
 *   spider      The Line view of the Spider-Man Flowchart, in release order.
 *
 * Each map
 *   axis     'release' (by release date) or 'story' (by when it happens: chrono in data.js,
 *            or `at` on the stop).
 *   tick     How the axis is labelled: 'year' or 'era' (the MCU eras in data.js).
 *   essential  true: start with only essential MCU titles on lines that have `filter`.
 *   groups   Optional chooser chips: { key, label, family, lines: [line keys], on, locked }.
 *            A line with no group is always shown. family groups the chips in rows.
 *   presets  Optional one-tap choices for the chooser: { label, groups: [group keys] }.
 *   lines    One per line, drawn from the middle outwards in the order given on each side.
 *     key, name, short (name on the line itself), color
 *     multi     true: the line collects several worlds, not one; it is drawn as a double line
 *     side      0 = the main line, -1 = above it (or left of it), 1 = below it (or right)
 *     src       Which titles it holds: 'mcu' (MCU titles on the main timeline that are not
 *               Defenders Saga shows), 'mcu:alt' (era 'alt'), 'mcu:defenders' (Defenders
 *               Saga shows), 'mcu:main' (essential MCU titles) or 'universe:group' from
 *               data-extended.js.
 *     ids       Titles to add, or stops written out: { key, id, at, label, tick }. key is
 *               needed when one title stops twice on a map; at places a stop on a story axis.
 *     not       Title ids to leave off.
 *     filter    true: "Essential only" applies to this line.
 *     colorBy   'phase': each stretch takes the colour of its MCU phase.
 *     fork      { from: stop key or 'auto', label }: the line splits off another line there.
 *               'auto' splits off the main line just before the line's first stop.
 *     origin    The line starts on its own, labelled with this (an Earth or a studio).
 *     end       { merge: stop key, label }: the line runs into that stop and ends there.
 *               { stop: label }: the line ends here.
 *     gaps      { stop key: label }: a dashed stretch before that stop, such as a long break.
 *   events   [from, to, kind, label]   kind: cross (a character crosses between lines),
 *            nod (a cameo, a shared setting or a reference), jump (time travel).
 *
 * A stop that is left out by "Essential only" stays when a crossing or a jump needs it.
 */
window.MCU_LINES = {
    multiverse: {
        axis: 'release', tick: 'year', essential: false,
        groups: [
            { key: 'mcu', label: 'MCU', family: 'MCU', lines: ['mcu', 'e828'], on: true, locked: true },
            { key: 'street', label: 'Defenders & street level', family: 'MCU', lines: ['street'], on: true },
            { key: 'alt', label: 'What If & other worlds', family: 'MCU', lines: ['alt'], on: true },
            { key: 'tv', label: 'Marvel TV', family: 'MCU', lines: ['tv'] },
            { key: 'raimi', label: 'Raimi', family: 'Spider-Man', lines: ['raimi'], on: true },
            { key: 'webb', label: 'Amazing', family: 'Spider-Man', lines: ['webb'], on: true },
            { key: 'sony', label: 'Sony', family: 'Spider-Man', lines: ['sony'], on: true },
            { key: 'verse', label: 'Spider-Verse', family: 'Spider-Man', lines: ['verse'] },
            { key: 'sptoons', label: 'Cartoons', family: 'Spider-Man', lines: ['sptoons'] },
            { key: 'xfox', label: 'Fox films', family: 'X-Men', lines: ['xorig', 'xnew', 'xdp'], on: true },
            { key: 'xanim', label: 'Animated', family: 'X-Men', lines: ['xanim'] },
            { key: 'xtv', label: 'Legion & Gifted', family: 'X-Men', lines: ['xtv'] },
            { key: 'classic', label: 'Blade, Fantastic Four & more', family: 'Classic', lines: ['blade', 'ff', 'dd', 'classic'] }
        ],
        presets: [
            { label: 'Only the MCU', groups: ['mcu', 'street', 'alt', 'tv'] },
            { label: 'Crossovers', groups: ['mcu', 'street', 'alt', 'raimi', 'webb', 'sony', 'xfox', 'classic'] },
            { label: 'Spider-Man', groups: ['mcu', 'raimi', 'webb', 'sony', 'verse', 'sptoons'] },
            { label: 'X-Men', groups: ['mcu', 'xfox', 'xanim', 'xtv'] },
            { label: 'Everything', groups: ['mcu', 'street', 'alt', 'tv', 'raimi', 'webb', 'sony', 'verse', 'sptoons', 'xfox', 'xanim', 'xtv', 'classic'] }
        ],
        lines: [
            { key: 'mcu', name: 'The MCU', short: 'MCU · Sacred Timeline', color: 'var(--u-mcu)', side: 0, src: ['mcu'],
              not: ['s_daredevil', 's_dd2', 'x_punisher', 'x_dd3', 'm25_ff'], filter: true, origin: 'Earth-616' },

            /* Above the main line */
            { key: 'street', name: 'Defenders & street level', short: 'Street level', color: 'var(--hue-slate)', side: -1,
              src: ['mcu:defenders'], ids: ['s_daredevil', 's_dd2', 'x_punisher', 'x_dd3'],
              fork: { from: 'auto', label: 'Netflix' }, gaps: { s_daredevil: 'Back in the MCU' } },
            { key: 'alt', multi: true, name: 'What If & other worlds', short: 'Branches', color: 'var(--hue-cyan)', side: -1, src: ['mcu:alt'],
              fork: { from: 's_loki1', label: 'The timeline branches' } },
            { key: 'sony', name: 'Sony’s Spider-Man Universe', short: 'Sony', color: 'var(--hue-violet)', side: -1, src: ['spider:sony'],
              origin: 'Sony’s Earth' },
            { key: 'webb', name: 'The Amazing Spider-Man', short: 'Amazing', color: 'var(--hue-orange)', side: -1, src: ['spider:webb'],
              origin: 'Earth-120703', end: { merge: 'm19_nwh', label: 'Andrew’s Peter crosses over' } },
            { key: 'raimi', name: 'Raimi Spider-Man', short: 'Raimi', color: 'var(--hue-red)', side: -1, src: ['spider:raimi'],
              origin: 'Earth-96283', end: { merge: 'm19_nwh', label: 'Tobey’s Peter crosses over' } },
            { key: 'verse', multi: true, name: 'The Spider-Verse', short: 'Spider-Verse', color: 'var(--hue-pink)', side: -1, src: ['spider:verse'],
              origin: 'Earth-1610 & more' },
            { key: 'sptoons', multi: true, name: 'Spider-Man cartoons', short: 'Cartoons', color: 'var(--hue-amber)', side: -1, src: ['spider:toons'],
              origin: 'Many Earths' },

            /* Below the main line */
            { key: 'e828', name: 'Earth-828', short: 'Earth-828', color: 'var(--hue-sky)', side: 1, ids: ['m25_ff'],
              origin: 'Earth-828', end: { merge: 'm26_dd', label: 'The Fantastic Four arrive' } },
            { key: 'tv', multi: true, name: 'Marvel Television', short: 'Marvel TV', color: 'var(--hue-teal)', side: 1, src: ['tv:abc', 'tv:young'],
              fork: { from: 'm4', label: 'Coulson survives' }, end: { stop: 'No longer counted' } },
            { key: 'xdp', name: 'Wade & Logan', short: 'Deadpool & Logan', color: 'var(--hue-magenta)', side: 1, ids: ['xm_dp1', 'xm_logan', 'xm_dp2'],
              fork: { from: 'xm_dofp', label: 'The new timeline' }, end: { merge: 'm23_dw', label: 'The TVA takes Wade' } },
            { key: 'xnew', name: 'X-Men: the new timeline', short: 'X-Men · First Class cast', color: 'var(--hue-indigo)', side: 1,
              ids: ['xm_fc', 'xm_dofp', 'xm_apoc', 'xm_dp', 'xm_nm'],
              fork: { from: 'xm_wolv1', label: 'Back to 1962' }, end: { stop: 'Fox era ends' } },
            { key: 'xorig', name: 'X-Men: the original timeline', short: 'X-Men · original cast', color: 'var(--hue-yellow)', side: 1,
              ids: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_wolv1', 'xm_wolv2'],
              origin: 'Earth-10005', end: { merge: 'xm_dofp', label: 'Rewritten by Days of Future Past' } },
            { key: 'xanim', multi: true, name: 'X-Men: The Animated Series & ’97', short: 'X-Men animated', color: 'var(--hue-blue)', side: 1,
              src: ['xmen:animated'], origin: 'Earth-92131', gaps: { xm_97_1: 'Picks up right after 1997' } },
            { key: 'xtv', multi: true, name: 'Legion & The Gifted', short: 'Legion & Gifted', color: 'var(--hue-lime)', side: 1, src: ['xmen:foxtv'],
              origin: 'Their own Earths', end: { stop: 'Ended' } },
            { key: 'ff', multi: true, name: 'Fantastic Four films', short: 'Fantastic Four', color: 'var(--hue-sky)', side: 1, src: ['legacy:ff'],
              origin: 'Fox' },
            { key: 'blade', name: 'Blade films', short: 'Blade', color: 'var(--hue-green)', side: 1, src: ['legacy:blade'],
              origin: 'New Line', end: { merge: 'm23_dw', label: 'Blade in the Void' } },
            { key: 'dd', name: 'Daredevil & Elektra', short: 'Daredevil & Elektra', color: 'var(--hue-red)', side: 1, src: ['legacy:dd'],
              origin: 'Fox', end: { merge: 'm23_dw', label: 'Elektra in the Void' } },
            { key: 'classic', multi: true, name: 'More classic films', short: 'Hulk, Punisher & Ghost Rider', color: 'var(--hue-slate)', side: 1,
              src: ['legacy:more'], origin: 'Each its own', end: { stop: 'No links' } }
        ],
        events: [
            ['m15', 'm4', 'jump', 'Time heist: New York, 2012'],
            ['m15', 'o_thor2', 'jump', 'Asgard, 2013'],
            ['m15', 'm6', 'jump', 'Morag, 2014'],
            ['m15', 'm1', 'jump', 'Steve goes back to Peggy'],
            ['c32', 's_hawkeye', 'cross', 'Kingpin turns up in Hawkeye'],
            ['c32', 'm19_nwh', 'nod', 'Matt Murdock is Peter’s lawyer'],
            ['s_echo', 's_daredevil', 'cross', 'Kingpin heads home'],
            ['m1', 'tv_carter1', 'nod', 'Peggy Carter after the war'],
            ['tv_aos1', 'm5', 'nod', 'Lives through the fall of S.H.I.E.L.D.'],
            ['c46', 'm20_doc2', 'cross', 'Captain Carter in live action'],
            ['sp_venom2', 'm19_nwh', 'cross', 'Eddie is pulled into the MCU'],
            ['m19_nwh', 'sp_venom3', 'cross', 'Eddie is sent home'],
            ['m19_nwh', 'sp_morbius', 'cross', 'The Vulture lands here'],
            ['m10', 'sp_verse2', 'nod', 'Donald Glover’s Prowler'],
            ['sp_tv67', 'm19_nwh', 'nod', 'The pointing meme, live'],
            ['xm_dofp', 'xm_fc', 'jump', 'Logan is sent back to 1973'],
            ['xm_x3', 'o_marvels', 'cross', 'Beast greets Monica'],
            ['xm_x3', 'm26_dd', 'cross', 'The original cast returns'],
            ['xm_logan', 'm23_dw', 'nod', 'Logan’s grave, and Laura'],
            ['xm_tas', 'm20_doc2', 'nod', 'Professor X’s theme'],
            ['lg_ff2', 'm23_dw', 'cross', 'Johnny Storm in the Void']
        ]
    },

    mcuStory: {
        axis: 'story', tick: 'era', essential: false,
        lines: [
            { key: 'main', name: 'The Sacred Timeline', short: 'Sacred Timeline', color: 'var(--u-mcu)', side: 0, src: ['mcu'],
              not: ['s_daredevil', 's_dd2', 'x_punisher', 'x_dd3', 'm25_ff', 's_loki1', 's_loki2'], filter: true, colorBy: 'era',
              gaps: { m15: 'The Blip: five years pass' } },
            { key: 'street', name: 'Street level', short: 'Street level', color: 'var(--hue-slate)', side: -1,
              src: ['mcu:defenders'], ids: ['s_daredevil', 's_dd2', 'x_punisher', 'x_dd3'], filter: true,
              fork: { from: 'auto', label: 'Hell’s Kitchen' } },
            { key: 'loki', name: 'Loki’s branch', short: 'Loki', color: 'var(--hue-green)', side: 1, ids: ['s_loki1', 's_loki2'],
              fork: { from: 'm4', label: '2012: Loki escapes with the Tesseract' }, end: { stop: 'Loki holds the timelines together' } },
            { key: 'alt', multi: true, name: 'Other branches', short: 'What If & more', color: 'var(--hue-cyan)', side: 1, src: ['mcu:alt'],
              fork: { from: 's_loki1', label: 'The timeline branches' } },
            { key: 'e828', name: 'Earth-828', short: 'Earth-828', color: 'var(--hue-sky)', side: -1, ids: ['m25_ff'],
              origin: 'Earth-828', end: { merge: 'm26_dd', label: 'The Fantastic Four arrive' } }
        ],
        events: [
            ['m15', 'm4', 'jump', 'Time heist: New York, 2012'],
            ['m15', 'o_thor2', 'jump', 'Asgard, 2013'],
            ['m15', 'm6', 'jump', 'Morag, 2014'],
            ['m15', 'm1', 'jump', 'Steve goes back to Peggy']
        ]
    },

    mcuFlow: {
        axis: 'release', tick: 'year', essential: true,
        lines: [
            { key: 'main', name: 'The essential path', short: 'Essential path', color: 'var(--u-mcu)', side: 0, src: ['mcu:main'], colorBy: 'phase' },
            { key: 'alt', multi: true, name: 'What If & other worlds', short: 'Branches', color: 'var(--hue-cyan)', side: -1, src: ['mcu:alt'],
              fork: { from: 's_loki1', label: 'The timeline branches' } },
            { key: 'street', name: 'Defenders & street level', short: 'Street level', color: 'var(--hue-slate)', side: 1,
              src: ['mcu:defenders'], ids: ['s_daredevil', 's_dd2', 'x_punisher', 'x_dd3'],
              fork: { from: 'auto', label: 'Netflix' }, gaps: { s_daredevil: 'Back in the MCU' } }
        ],
        events: [
            ['m15', 'm4', 'jump', 'Time heist: 2012'],
            ['m15', 'm6', 'jump', '2014'],
            ['m15', 'm1', 'jump', 'Steve goes back to Peggy'],
            ['c46', 'm20_doc2', 'cross', 'Captain Carter in live action']
        ]
    },

    xmen: {
        axis: 'story', tick: 'year', essential: false,
        lines: [
            { key: 'new', name: 'The changed timeline', short: 'Changed timeline', color: 'var(--hue-indigo)', side: 0, ids: [
                { id: 'xm_fc', at: 1962 },
                { key: 'dofp73', id: 'xm_dofp', at: 1973, label: 'Days of Future Past (1973)' },
                { id: 'xm_apoc', at: 1983 }, { id: 'xm_dp', at: 1992 },
                { id: 'xm_nm', at: 1995, tick: 'Year not given' },
                { id: 'xm_dp1', at: 2016 }, { id: 'xm_dp2', at: 2018 }, { id: 'xm_logan', at: 2029 }
              ], origin: '1962', end: { stop: 'Logan, 2029' } },
            { key: 'orig', name: 'The original timeline', short: 'Original timeline', color: 'var(--hue-yellow)', side: -1, ids: [
                { id: 'xm_wolv1', at: 1979 },
                { id: 'xm_x1', at: 2000.1, tick: 'Near future' }, { id: 'xm_x2', at: 2000.2, tick: 'Near future' },
                { id: 'xm_x3', at: 2003, tick: 'Years later' }, { id: 'xm_wolv2', at: 2004, tick: 'Years later' },
                { key: 'dofp23', id: 'xm_dofp', at: 2023, label: 'Days of Future Past (2023)' }
              ], fork: { from: 'dofp73', label: 'Before Logan changes 1973' }, end: { stop: 'Erased' } },
            { key: 'mcu', name: 'The MCU', short: 'MCU', color: 'var(--u-mcu)', side: 1, ids: [
                { id: 'o_marvels', at: 2023.8 }, { id: 'm23_dw', at: 2024.5 }, { id: 'm26_dd', at: 2026.9, tick: '2026 and on' }
              ], origin: 'Earth-616' }
        ],
        events: [
            ['dofp23', 'dofp73', 'jump', 'Logan’s mind goes back to 1973'],
            ['xm_x3', 'o_marvels', 'cross', 'Beast greets Monica'],
            ['xm_x3', 'm26_dd', 'cross', 'The original cast returns'],
            ['xm_dp2', 'm23_dw', 'cross', 'The TVA takes Wade'],
            ['xm_logan', 'm23_dw', 'nod', 'Logan’s grave, and Laura']
        ]
    },

    spider: {
        axis: 'release', tick: 'year', essential: false,
        lines: [
            { key: 'mcu', name: 'MCU Spider-Man', short: 'MCU · Tom Holland', color: 'var(--u-mcu)', side: 0,
              ids: ['m9', 'm10', 'm14', 'm15', 'm16', 'm19_nwh', 'o_sp4', 'm26_dd'], fork: null, origin: 'Earth-616' },
            { key: 'raimi', name: 'Raimi Spider-Man', short: 'Raimi', color: 'var(--hue-red)', side: -1, src: ['spider:raimi'],
              origin: 'Earth-96283', end: { merge: 'm19_nwh', label: 'Tobey’s Peter crosses over' } },
            { key: 'webb', name: 'The Amazing Spider-Man', short: 'Amazing', color: 'var(--hue-orange)', side: -1, src: ['spider:webb'],
              origin: 'Earth-120703', end: { merge: 'm19_nwh', label: 'Andrew’s Peter crosses over' } },
            { key: 'sony', name: 'Sony’s Spider-Man Universe', short: 'Sony', color: 'var(--hue-violet)', side: 1, src: ['spider:sony'],
              origin: 'Sony’s Earth' },
            { key: 'verse', multi: true, name: 'The Spider-Verse', short: 'Spider-Verse', color: 'var(--hue-pink)', side: 1, src: ['spider:verse'],
              origin: 'Earth-1610 & more' }
        ],
        events: [
            ['sp_venom2', 'm19_nwh', 'cross', 'Eddie is pulled into the MCU'],
            ['m19_nwh', 'sp_venom3', 'cross', 'Eddie is sent home'],
            ['m19_nwh', 'sp_morbius', 'cross', 'The Vulture lands here'],
            ['m10', 'sp_verse2', 'nod', 'Donald Glover’s Prowler']
        ]
    }
};
