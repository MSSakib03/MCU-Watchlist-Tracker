/*
 * MCU Watchlist Tracker — related Marvel universes outside the official MCU timeline.
 *
 * Same fields as data.js (but `date` is the first release: a few older films that opened
 * abroad first, like The Punisher (1989) and Captain America (1990), use that date and give
 * the later US date in their note), plus:
 *   universe  xmen | spider | legacy | tv  (see MCU_UNIVERSES; MCU titles have no universe field)
 *   group     Section on that universe's own page (see MCU_UNIVERSES[...].groups)
 *             A universe or group with `multi` is a collection of several worlds, not one
 *             world; the group's `multi` says how, and the site marks it as a group.
 *   chrono    Story order. For a universe with sharedTimeline (Marvel TV) it uses the same
 *             scale as data.js and slots into the MCU eras; otherwise it only orders the
 *             titles inside their own section.
 *   era       Only for sharedTimeline universes: the MCU era the title belongs to.
 *   setIn     Short in-universe setting label.
 *   link      How the title connects to the MCU:
 *               needed  an MCU title brings back its characters or story (watch it first)
 *               linked  set in the MCU, or an MCU title nods to it, but nothing depends on it
 *               (none)  no link: safe to skip if you only follow the MCU
 *   to        MCU ids (data.js) the link points to.
 *   why       One line on the link, or on why it can be skipped.
 *
 * A group with `deep` holds older, rarer or tiny titles that nothing else needs. They stay out
 * of the way: the section starts folded on its universe's page and leaves that page's progress
 * and Up next alone, no quick pick or whole-universe tick turns it on (only its own tick under
 * "Showing" does), and the maps, timelines and the Connections page leave it out. Search
 * still finds them.
 *
 * In the Completionist these titles sit next to the MCU phase that was running when they
 * came out. "Essential only" keeps the ones marked needed.
 * NEVER change an existing id: saved progress is keyed on it.
 *
 * Last reviewed: December 2026.
 */
window.MCU_UNIVERSES = {
    mcu:    { label: 'MCU', page: 'index.html', color: 'var(--u-mcu)' },
    xmen:   { label: 'X-Men', page: 'x-men.html', color: 'var(--u-xmen)', groups: [
        { key: 'fox',      label: 'Fox films',     title: 'Fox’s X-Men Films (2000 – 2020)' },
        { key: 'animated', label: 'Animation', title: 'X-Men: The Animated Series & X-Men ’97', multi: 'Cartoons with worlds of their own, apart from the films' },
        { key: 'foxtv',    label: 'Legion & Gifted',        title: 'Legion & The Gifted (2017 – 2019)', multi: 'Two shows, each in a world of its own' },
        { key: 'deep',     label: 'More X-Men', title: 'More X-Men TV & Cartoons (1989 – 2009)', multi: 'Each one is a world of its own', deep: true }
    ] },
    spider: { label: 'Spider-Man', page: 'spider-man.html', color: 'var(--u-spider)', groups: [
        { key: 'raimi',  label: 'Tobey Maguire',  title: 'Tobey Maguire’s Spider-Man: the Sam Raimi films (2002 – 2007)' },
        { key: 'webb',   label: 'Andrew Garfield',   title: 'Andrew Garfield’s Spider-Man: The Amazing films (2012 – 2014)' },
        { key: 'sony',   label: 'Venom, villains & Noir', title: 'Sony’s Spider-Man worlds: Venom, the villains & Spider-Noir (2018 – 2026)', multi: 'The Venom and villain films share one world; Spider-Noir is a 1930s world of its own' },
        { key: 'verse',  label: 'Miles Morales',  title: 'Miles Morales’ Spider-Man: the Spider-Verse films (2018 – 2027)', multi: 'Miles on Earth-1610, Gwen on Earth-65 and many more Earths' },
        { key: 'toons',  label: 'Animated series', title: 'Spider-Man Animated Series (1967 – 2021)', multi: 'Every cartoon is its own world' },
        { key: 'deep',   label: 'Older TV', title: 'Older Spider-Man TV (1977 – 1981)', multi: 'Two shows, each in a world of its own', deep: true }
    ] },
    legacy: { label: 'Classic Marvel', page: 'classic-marvel.html', color: 'var(--u-legacy)', multi: true, groups: [
        { key: 'ff',    label: 'Fantastic Four', title: 'Fantastic Four Films (2005 – 2015)', multi: 'The 2005 – 2007 films and the 2015 film are two separate worlds' },
        { key: 'blade', label: 'Blade',          title: 'Blade Trilogy (1998 – 2004)' },
        { key: 'dd',    label: 'Daredevil & Elektra', title: 'Daredevil & Elektra (2003 – 2005)' },
        { key: 'more',  label: 'Hulk, Punisher & Ghost Rider', title: 'Hulk, Punisher & Ghost Rider (2003 – 2012)', multi: 'Unrelated films, each in its own world' },
        { key: 'deep',  label: 'Rarer films & TV', title: 'Rarer Films, TV & Cartoons (1977 – 2024)', multi: 'Unrelated titles, each in its own world', deep: true }
    ] },
    tv:     { label: 'Marvel TV', page: 'marvel-tv.html', color: 'var(--u-tv)', sharedTimeline: true, multi: true, groups: [
        { key: 'abc',   label: 'ABC',   title: 'ABC Series (2013 – 2020)' },
        { key: 'young', label: 'Hulu & Freeform',  title: 'Hulu & Freeform Series (2017 – 2020)' },
        { key: 'web',   label: 'Web shorts', title: 'Web Shorts (2015 – 2018)', deep: true }
    ] }
};

window.MCU_EXTENDED = [
    /* ── X-Men ── */
    { id: 'xm_x1',      universe: 'xmen', group: 'fox', title: 'X-Men', date: '2000-07-14', type: 'movie', chrono: 30, setIn: 'Near future', link: 'needed', to: ['m26_dd'], why: 'Patrick Stewart, Ian McKellen, James Marsden and Rebecca Romijn return as Professor X, Magneto, Cyclops and Mystique in Avengers: Doomsday.' },
    { id: 'xm_x2',      universe: 'xmen', group: 'fox', title: 'X2', date: '2003-05-02', type: 'movie', chrono: 40, setIn: 'Months after X-Men', link: 'needed', to: ['m26_dd', 'm23_dw'], why: 'Alan Cumming’s Nightcrawler, introduced here, returns in Avengers: Doomsday. Pyro (Aaron Stanford) shows up in Deadpool & Wolverine.' },
    { id: 'xm_x3',      universe: 'xmen', group: 'fox', title: 'X-Men: The Last Stand', date: '2006-05-26', type: 'movie', chrono: 50, setIn: 'Years after X2', link: 'needed', to: ['o_marvels', 'm26_dd'], why: 'Kelsey Grammer first plays Beast here. He plays Beast again at the end of The Marvels and in Avengers: Doomsday.' },
    { id: 'xm_wolv1',   universe: 'xmen', group: 'fox', title: 'X-Men Origins: Wolverine', date: '2009-05-01', type: 'movie', chrono: 20, setIn: '1845 – 1979', why: 'Not needed: the Deadpool films only joke about this version of Wade.' },
    { id: 'xm_fc',      universe: 'xmen', group: 'fox', title: 'X-Men: First Class', date: '2011-06-03', type: 'movie', chrono: 10, setIn: '1962', why: 'Not needed: the younger cast has not appeared in the MCU.', note: 'Set in 1962, with younger Charles and Erik.' },
    { id: 'xm_wolv2',   universe: 'xmen', group: 'fox', title: 'The Wolverine', date: '2013-07-26', type: 'movie', chrono: 60, setIn: 'After The Last Stand', why: 'Not needed for the MCU.' },
    { id: 'xm_dofp',    universe: 'xmen', group: 'fox', title: 'X-Men: Days of Future Past', date: '2014-05-23', type: 'movie', chrono: 70, setIn: '2023 / 1973', why: 'Optional background: it brings both X-Men casts together, but no MCU title refers to it.', note: 'Brings the original and First Class casts together.' },
    { id: 'xm_dp1',     universe: 'xmen', group: 'fox', title: 'Deadpool', date: '2016-02-12', type: 'movie', chrono: 110, setIn: '2016', link: 'needed', to: ['m23_dw'], why: 'Wade Wilson’s story continues in Deadpool & Wolverine.' },
    { id: 'xm_apoc',    universe: 'xmen', group: 'fox', title: 'X-Men: Apocalypse', date: '2016-05-27', type: 'movie', chrono: 80, setIn: '1983', why: 'Not needed for the MCU.' },
    { id: 'xm_logan',   universe: 'xmen', group: 'fox', title: 'Logan', date: '2017-03-03', type: 'movie', chrono: 130, setIn: '2029', link: 'needed', to: ['m23_dw'], why: 'Deadpool & Wolverine opens at this Logan’s grave, and Dafne Keen’s Laura returns in it.' },
    { id: 'xm_dp2',     universe: 'xmen', group: 'fox', title: 'Deadpool 2', date: '2018-05-18', type: 'movie', chrono: 120, setIn: '2018', link: 'needed', to: ['m23_dw'], why: 'Vanessa, Peter, Blind Al and the rest of Wade’s world carry straight into Deadpool & Wolverine.' },
    { id: 'xm_dp',      universe: 'xmen', group: 'fox', title: 'Dark Phoenix', date: '2019-06-07', type: 'movie', chrono: 90, setIn: '1992', why: 'Not needed: the MCU has not used this film.' },
    { id: 'xm_nm',      universe: 'xmen', group: 'fox', title: 'The New Mutants', date: '2020-08-28', type: 'movie', chrono: 100, setIn: 'Year not given', why: 'Not needed: no links to the MCU or to the other X-Men films.' },
    { id: 'xm_tas',     universe: 'xmen', group: 'animated', title: 'X-Men: The Animated Series (Seasons 1–5)', date: '1992-10-31', type: 'animation', chrono: 10, setIn: '1990s', link: 'linked', to: ['m20_doc2', 's_msmarvel'], why: 'Multiverse of Madness gives Professor X this show’s yellow hover-chair and theme tune, and Ms. Marvel plays the theme too.', note: 'X-Men ’97 picks up right where it ends.' },
    { id: 'xm_97_1',    universe: 'xmen', group: 'animated', title: 'X-Men ’97 (Season 1)', date: '2024-03-20', type: 'animation', chrono: 20, setIn: 'Right after the 1997 finale', why: 'Its own universe, made by Marvel Studios Animation; no MCU links so far.' },
    { id: 'xm_97_2',    universe: 'xmen', group: 'animated', title: 'X-Men ’97 (Season 2)', date: '2026-07-01', type: 'animation', chrono: 30, setIn: 'After Season 1', why: 'Its own universe; no MCU links so far.' },
    { id: 'xm_97_3',    universe: 'xmen', group: 'animated', title: 'X-Men ’97 (Season 3)', date: '2027', type: 'animation', chrono: 40, setIn: 'After Season 2', why: 'Its own universe; no MCU links so far.' },
    { id: 'xm_97_4',    universe: 'xmen', group: 'animated', title: 'X-Men ’97 (Season 4)', date: '2028', type: 'animation', chrono: 50, setIn: 'After Season 3', why: 'Its own universe; no MCU links so far.', note: 'Marvel plans it for the year after Season 3.' },
    { id: 'xm_legion1', universe: 'xmen', group: 'foxtv', title: 'Legion (Season 1)', date: '2017-02-08', type: 'series', chrono: 10, setIn: 'Its own continuity', why: 'Not needed: a separate continuity.' },
    { id: 'xm_legion2', universe: 'xmen', group: 'foxtv', title: 'Legion (Season 2)', date: '2018-04-03', type: 'series', chrono: 11, setIn: 'Its own continuity', why: 'Not needed: a separate continuity.' },
    { id: 'xm_legion3', universe: 'xmen', group: 'foxtv', title: 'Legion (Season 3)', date: '2019-06-24', type: 'series', chrono: 12, setIn: 'Its own continuity', why: 'Not needed: a separate continuity.' },
    { id: 'xm_gifted1', universe: 'xmen', group: 'foxtv', title: 'The Gifted (Season 1)', date: '2017-10-02', type: 'series', chrono: 20, setIn: 'Its own continuity', why: 'Not needed: a separate continuity.' },
    { id: 'xm_gifted2', universe: 'xmen', group: 'foxtv', title: 'The Gifted (Season 2)', date: '2018-09-25', type: 'series', chrono: 21, setIn: 'Its own continuity', why: 'Not needed: a separate continuity.' },

    { id: 'xm_pryde',   universe: 'xmen', group: 'deep', title: 'Pryde of the X-Men', date: '1989', type: 'animation', chrono: 10, setIn: 'Its own continuity', why: 'Not needed: a one-off cartoon pilot.', note: 'Kitty Pryde joins the X-Men to stop Magneto steering a comet into Earth.' },
    { id: 'xm_genx',    universe: 'xmen', group: 'deep', title: 'Generation X', date: '1996-02-20', type: 'movie', chrono: 20, setIn: '1990s', why: 'Not needed: a TV film with no links to the MCU or the X-Men films.', note: 'Emma Frost and Banshee train teenage mutants. A TV pilot that never became a series.' },
    { id: 'xm_evo',     universe: 'xmen', group: 'deep', title: 'X-Men: Evolution', date: '2000-11-04', type: 'animation', chrono: 30, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.', note: 'Four seasons with the X-Men as high-school teens.' },
    { id: 'xm_wxm',     universe: 'xmen', group: 'deep', title: 'Wolverine and the X-Men', date: '2009-01-23', type: 'animation', chrono: 40, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.', note: 'Wolverine leads the X-Men after Professor X and Jean go missing.' },

    /* ── Spider-Man ── */
    { id: 'sp_raimi1',  universe: 'spider', group: 'raimi', title: 'Spider-Man', date: '2002-05-03', type: 'movie', chrono: 10, setIn: '2002', link: 'needed', to: ['m19_nwh', 'm26_dd'], why: 'Tobey Maguire’s Peter Parker and Willem Dafoe’s Green Goblin return in No Way Home, and Tobey Maguire’s Spider-Man is back in Avengers: Doomsday.' },
    { id: 'sp_raimi2',  universe: 'spider', group: 'raimi', title: 'Spider-Man 2', date: '2004-06-30', type: 'movie', chrono: 20, setIn: '2004', link: 'needed', to: ['m19_nwh'], why: 'Alfred Molina’s Doctor Octopus returns in No Way Home.' },
    { id: 'sp_raimi3',  universe: 'spider', group: 'raimi', title: 'Spider-Man 3', date: '2007-05-04', type: 'movie', chrono: 30, setIn: '2007', link: 'needed', to: ['m19_nwh'], why: 'Thomas Haden Church’s Sandman returns in No Way Home.' },
    { id: 'sp_tasm1',   universe: 'spider', group: 'webb', title: 'The Amazing Spider-Man', date: '2012-07-03', type: 'movie', chrono: 10, setIn: '2012', link: 'needed', to: ['m19_nwh'], why: 'Andrew Garfield’s Peter Parker and Rhys Ifans’ Lizard return in No Way Home.' },
    { id: 'sp_tasm2',   universe: 'spider', group: 'webb', title: 'The Amazing Spider-Man 2', date: '2014-05-02', type: 'movie', chrono: 20, setIn: '2014', link: 'needed', to: ['m19_nwh'], why: 'Jamie Foxx’s Electro returns in No Way Home, and Gwen’s fate shapes Andrew’s Peter there.' },
    { id: 'sp_venom1',  universe: 'spider', group: 'sony', title: 'Venom', date: '2018-10-05', type: 'movie', chrono: 20, setIn: 'Present day', link: 'linked', to: ['m19_nwh'], why: 'Introduces Tom Hardy’s Eddie Brock, who lands in the MCU at the end of Let There Be Carnage.' },
    { id: 'sp_venom2',  universe: 'spider', group: 'sony', title: 'Venom: Let There Be Carnage', date: '2021-10-01', type: 'movie', chrono: 30, setIn: 'About a year later', link: 'linked', to: ['m19_nwh'], why: 'Its end scene pulls Eddie into the MCU; No Way Home’s end scene sends him back with a piece of the symbiote.' },
    { id: 'sp_morbius', universe: 'spider', group: 'sony', title: 'Morbius', date: '2022-04-01', type: 'movie', chrono: 40, setIn: 'Present day', link: 'linked', to: ['m10', 'm19_nwh'], why: 'Michael Keaton’s Vulture from Spider-Man: Homecoming lands in this world after No Way Home.' },
    { id: 'sp_mweb',    universe: 'spider', group: 'sony', title: 'Madame Web', date: '2024-02-14', type: 'movie', chrono: 10, setIn: '2003', why: 'Not needed for the MCU.' },
    { id: 'sp_venom3',  universe: 'spider', group: 'sony', title: 'Venom: The Last Dance', date: '2024-10-25', type: 'movie', chrono: 60, setIn: 'After No Way Home', link: 'linked', to: ['m19_nwh'], why: 'Opens with Eddie back in his own world right after No Way Home’s end scene.' },
    { id: 'sp_kraven',  universe: 'spider', group: 'sony', title: 'Kraven the Hunter', date: '2024-12-13', type: 'movie', chrono: 50, setIn: 'Present day', why: 'Not needed for the MCU.' },
    { id: 'sp_noir1',   universe: 'spider', group: 'sony', title: 'Spider-Noir (Season 1)', date: '2026-05-25', type: 'series', chrono: 0, setIn: '1930s', why: 'Not needed: a 1930s world of its own.', note: 'All episodes aired first on MGM+ on May 25; Prime Video streamed them from May 27.' },
    { id: 'sp_verse1',  universe: 'spider', group: 'verse', title: 'Spider-Man: Into the Spider-Verse', date: '2018-12-14', type: 'movie', chrono: 10, setIn: 'Present day', why: 'Not needed: its own multiverse.', note: 'Animated film.' },
    { id: 'sp_verse2',  universe: 'spider', group: 'verse', title: 'Spider-Man: Across the Spider-Verse', date: '2023-06-02', type: 'movie', chrono: 20, setIn: 'About a year later', link: 'linked', to: ['m10', 'm19_nwh'], why: 'Donald Glover makes a live-action cameo as the Prowler, a version of his Homecoming character, and Miguel brings up No Way Home’s events.', note: 'Animated film.' },
    { id: 'sp_verse3',  universe: 'spider', group: 'verse', title: 'Spider-Man: Beyond the Spider-Verse', date: '2027-06-18', type: 'movie', chrono: 30, setIn: 'After Across', why: 'Not out yet; no MCU links announced.', note: 'Animated film.' },
    { id: 'sp_tv67',    universe: 'spider', group: 'toons', title: 'Spider-Man (1967)', date: '1967-09-09', type: 'animation', chrono: 10, setIn: 'Its own continuity', link: 'linked', to: ['m19_nwh'], why: 'The three Spider-Men in No Way Home copy this show’s famous pointing scene; nothing depends on it.' },
    { id: 'sp_tv81',    universe: 'spider', group: 'toons', title: 'Spider-Man and His Amazing Friends', date: '1981-09-12', type: 'animation', chrono: 20, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.', note: 'Peter teams up with Iceman and Firestar.' },
    { id: 'sp_tas',     universe: 'spider', group: 'toons', title: 'Spider-Man: The Animated Series', date: '1994-11-19', type: 'animation', chrono: 30, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.', note: 'Five seasons; the best-known Spider-Man cartoon.' },
    { id: 'sp_unl',     universe: 'spider', group: 'toons', title: 'Spider-Man Unlimited', date: '1999-10-02', type: 'animation', chrono: 40, setIn: 'Counter-Earth', why: 'Not needed: its own cartoon world.' },
    { id: 'sp_mtv',     universe: 'spider', group: 'toons', title: 'Spider-Man: The New Animated Series', date: '2003-07-11', type: 'animation', chrono: 50, setIn: 'After Raimi’s first film', why: 'Not needed: loosely follows the 2002 film, with no MCU links.' },
    { id: 'sp_spec',    universe: 'spider', group: 'toons', title: 'The Spectacular Spider-Man', date: '2008-03-08', type: 'animation', chrono: 60, setIn: 'Peter’s high school years', why: 'Not needed: its own cartoon world.' },
    { id: 'sp_usm',     universe: 'spider', group: 'toons', title: 'Ultimate Spider-Man', date: '2012-04-01', type: 'animation', chrono: 70, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.', note: 'Peter trains with S.H.I.E.L.D.' },
    { id: 'sp_msm',     universe: 'spider', group: 'toons', title: 'Marvel’s Spider-Man', date: '2017-08-19', type: 'animation', chrono: 80, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.' },
    { id: 'sp_spidey',  universe: 'spider', group: 'toons', title: 'Spidey and His Amazing Friends', date: '2021-08-06', type: 'animation', chrono: 90, setIn: 'Its own continuity', why: 'Not needed: a show for young children.' },

    { id: 'sp_tv77',    universe: 'spider', group: 'deep', title: 'The Amazing Spider-Man (1977 TV series)', date: '1977-09-14', type: 'series', chrono: 10, setIn: 'Late 1970s', why: 'Not needed: its own world.', note: 'Nicholas Hammond as Peter Parker: a TV film, then 13 episodes.' },
    { id: 'sp_tv81s',   universe: 'spider', group: 'deep', title: 'Spider-Man (1981)', date: '1981', type: 'animation', chrono: 20, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.', note: 'Peter on his own, without the Amazing Friends. Its first air date isn’t on record.' },

    /* ── Classic Marvel films (Fox, New Line, Sony and Lionsgate, before or beside the MCU) ── */
    { id: 'lg_ff1',    universe: 'legacy', group: 'ff', title: 'Fantastic Four', date: '2005-07-08', type: 'movie', chrono: 10, setIn: '2005', link: 'linked', to: ['m23_dw'], why: 'Chris Evans plays this film’s Johnny Storm again in Deadpool & Wolverine; it makes the joke land, but it isn’t needed.' },
    { id: 'lg_ff2',    universe: 'legacy', group: 'ff', title: 'Fantastic Four: Rise of the Silver Surfer', date: '2007-06-15', type: 'movie', chrono: 20, setIn: 'After Fantastic Four', why: 'Not needed: Deadpool & Wolverine only needs you to know who this Johnny Storm is.' },
    { id: 'lg_ff3',    universe: 'legacy', group: 'ff', title: 'Fantastic Four (2015)', date: '2015-08-07', type: 'movie', chrono: 30, setIn: '2015', why: 'Not needed: a separate reboot that the MCU has never referred to.' },
    { id: 'lg_blade1', universe: 'legacy', group: 'blade', title: 'Blade', date: '1998-08-21', type: 'movie', chrono: 10, setIn: '1998', link: 'linked', to: ['m23_dw'], why: 'Wesley Snipes plays this Blade again in Deadpool & Wolverine.' },
    { id: 'lg_blade2', universe: 'legacy', group: 'blade', title: 'Blade II', date: '2002-03-22', type: 'movie', chrono: 20, setIn: 'Two years after Blade', why: 'Not needed for the MCU.' },
    { id: 'lg_blade3', universe: 'legacy', group: 'blade', title: 'Blade: Trinity', date: '2004-12-08', type: 'movie', chrono: 30, setIn: 'After Blade II', why: 'Not needed for the MCU.' },
    { id: 'lg_dd',     universe: 'legacy', group: 'dd', title: 'Daredevil', date: '2003-02-14', type: 'movie', chrono: 10, setIn: '2003', why: 'Not needed: Elektra starts here, but the MCU’s Daredevil is the Netflix one with Charlie Cox.' },
    { id: 'lg_elektra', universe: 'legacy', group: 'dd', title: 'Elektra', date: '2005-01-14', type: 'movie', chrono: 20, setIn: 'After Daredevil', link: 'linked', to: ['m23_dw'], why: 'Jennifer Garner plays this Elektra again in Deadpool & Wolverine.' },
    { id: 'lg_hulk',   universe: 'legacy', group: 'more', title: 'Hulk', date: '2003-06-20', type: 'movie', chrono: 10, setIn: '2003', why: 'Not needed: The Incredible Hulk (2008) starts the MCU’s Hulk over from scratch.' },
    { id: 'lg_pun1',   universe: 'legacy', group: 'more', title: 'The Punisher', date: '2004-04-16', type: 'movie', chrono: 20, setIn: '2004', why: 'Not needed: the MCU’s Punisher is Jon Bernthal’s, from the Netflix shows.' },
    { id: 'lg_gr1',    universe: 'legacy', group: 'more', title: 'Ghost Rider', date: '2007-02-16', type: 'movie', chrono: 30, setIn: '2007', why: 'Not needed for the MCU.' },
    { id: 'lg_pun2',   universe: 'legacy', group: 'more', title: 'Punisher: War Zone', date: '2008-12-05', type: 'movie', chrono: 40, setIn: '2008', why: 'Not needed for the MCU.' },
    { id: 'lg_gr2',    universe: 'legacy', group: 'more', title: 'Ghost Rider: Spirit of Vengeance', date: '2012-02-17', type: 'movie', chrono: 50, setIn: 'Eight years after Ghost Rider', why: 'Not needed for the MCU.' },

    { id: 'lg_hulk77',  universe: 'legacy', group: 'deep', title: 'The Incredible Hulk (1977 TV series)', date: '1977-11-04', type: 'series', chrono: 10, setIn: 'Late 1970s – 1982', link: 'linked', to: ['o_hulk'], why: 'The Incredible Hulk (2008) gives Lou Ferrigno, this show’s Hulk, a cameo and plays its piano theme; nothing depends on it.', note: 'Bill Bixby and Lou Ferrigno. Two TV films open it and three more (1988 – 1990) follow it.' },
    { id: 'lg_howard',  universe: 'legacy', group: 'deep', title: 'Howard the Duck', date: '1986-08-01', type: 'movie', chrono: 20, setIn: '1986', why: 'Not needed: the MCU’s Howard, from Guardians of the Galaxy, is a new take.' },
    { id: 'lg_pun89',   universe: 'legacy', group: 'deep', title: 'The Punisher (1989)', date: '1989-10-05', type: 'movie', chrono: 30, setIn: '1989', why: 'Not needed: the MCU’s Punisher is Jon Bernthal’s.', note: 'Dolph Lundgren. Shown in cinemas abroad; in the US it came out on video in 1991.' },
    { id: 'lg_cap90',   universe: 'legacy', group: 'deep', title: 'Captain America (1990)', date: '1990-12-14', type: 'movie', chrono: 40, setIn: '1936 – 1943 / 1992', why: 'Not needed: the MCU’s Steve Rogers starts over in The First Avenger.', note: 'Matt Salinger. Shown in UK cinemas; in the US it came out on video in 1992.' },
    { id: 'lg_fury98',  universe: 'legacy', group: 'deep', title: 'Nick Fury: Agent of S.H.I.E.L.D.', date: '1998-05-26', type: 'movie', chrono: 50, setIn: '1990s', why: 'Not needed: Samuel L. Jackson’s Fury is a new take.', note: 'A TV film with David Hasselhoff as Fury.' },
    { id: 'lg_manthing', universe: 'legacy', group: 'deep', title: 'Man-Thing', date: '2005-04-30', type: 'movie', chrono: 60, setIn: '2005', why: 'Not needed: the MCU’s Man-Thing, from Werewolf by Night, is a new take.', note: 'Premiered on the Sci Fi Channel in the US.' },
    { id: 'lg_bladetv', universe: 'legacy', group: 'deep', title: 'Blade: The Series', date: '2006-06-28', type: 'series', chrono: 70, setIn: '2006', why: 'Not needed: it follows on loosely from the Blade films, with a new Blade.', note: 'Kirk “Sticky Fingaz” Jones as Blade. One season.' },
    { id: 'lg_emh',     universe: 'legacy', group: 'deep', title: 'The Avengers: Earth’s Mightiest Heroes', date: '2010-10-20', type: 'animation', chrono: 80, setIn: 'Its own continuity', why: 'Not needed: its own cartoon world.', note: 'Two seasons; the Avengers form after a mass prison breakout.' },
    { id: 'lg_modok',   universe: 'legacy', group: 'deep', title: 'M.O.D.O.K.', date: '2021-05-21', type: 'animation', chrono: 90, setIn: 'Its own continuity', why: 'Not needed: its own world, made for adults.', note: 'Stop-motion comedy on Hulu, with Patton Oswalt as M.O.D.O.K.' },
    { id: 'lg_hitmonkey', universe: 'legacy', group: 'deep', title: 'Hit-Monkey', date: '2021-11-17', type: 'animation', chrono: 100, setIn: 'Its own continuity', why: 'Not needed: its own world, made for adults.', note: 'Two seasons on Hulu: a snow monkey turns assassin.' },

    /* ── Marvel Television ── */
    { id: 'tv_aos1',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 1)', date: '2013-09-24', type: 'series', chrono: 320, setIn: '2013 – 2014', era: 'miracles', link: 'linked', to: ['m4', 'o_thor2', 'm5'], why: 'Set in the MCU: Coulson is alive after The Avengers, one episode cleans up after Thor: The Dark World, and The Winter Soldier’s fall of S.H.I.E.L.D. turns the season around.' },
    { id: 'tv_aos2',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 2)', date: '2014-09-23', type: 'series', chrono: 360, setIn: '2014 – 2015', era: 'miracles', link: 'linked', to: ['m7'], why: 'Sets up the helicarrier that Fury brings to Avengers: Age of Ultron.' },
    { id: 'tv_aos3',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 3)', date: '2015-09-29', type: 'series', chrono: 392, setIn: '2015 – 2016', era: 'miracles', link: 'linked', to: ['m7', 'm9'], why: 'Follows Age of Ultron and ends as the Sokovia Accords arrive.' },
    { id: 'tv_aos4',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 4)', date: '2016-09-20', type: 'series', chrono: 445, setIn: '2016 – 2017', era: 'accords', link: 'linked', to: ['m9'], why: 'The Sokovia Accords from Civil War hang over the season.' },
    { id: 'tv_aos5',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 5)', date: '2017-12-01', type: 'series', chrono: 498, setIn: '2018 / 2091', era: 'accords', link: 'linked', to: ['m14'], why: 'Set in 2018 around Infinity War; the films never mention it.' },
    { id: 'tv_aos6',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 6)', date: '2019-05-10', type: 'series', chrono: 501, setIn: '2019', era: 'accords', why: 'Not needed: set a year later but never mentions the Snap.' },
    { id: 'tv_aos7',     universe: 'tv', group: 'abc', title: 'Agents of S.H.I.E.L.D. (Season 7)', date: '2020-05-27', type: 'series', chrono: 502, setIn: '1931 – 2019', era: 'accords', why: 'Not needed: a time-travel season with no film links.' },
    { id: 'tv_carter1',  universe: 'tv', group: 'abc', title: 'Agent Carter (Season 1)', date: '2015-01-06', type: 'series', chrono: 121, setIn: '1946', era: 'past', link: 'linked', to: ['m1', 'c8'], why: 'Peggy’s story after The First Avenger, with Howard Stark and Jarvis.' },
    { id: 'tv_carter2',  universe: 'tv', group: 'abc', title: 'Agent Carter (Season 2)', date: '2016-01-19', type: 'series', chrono: 122, setIn: '1947', era: 'past', link: 'linked', to: ['m1'], why: 'Peggy’s story continues in Los Angeles.' },
    { id: 'tv_inhumans', universe: 'tv', group: 'abc', title: 'Inhumans', date: '2017-09-29', type: 'series', chrono: 466, setIn: '2017', era: 'accords', link: 'linked', to: ['m20_doc2'], why: 'Anson Mount’s Black Bolt returns as a different version in Multiverse of Madness.' },
    { id: 'tv_run1',     universe: 'tv', group: 'young', title: 'Runaways (Season 1)', date: '2017-11-21', type: 'series', chrono: 461, setIn: '2017', era: 'accords', why: 'Not needed for the MCU.' },
    { id: 'tv_run2',     universe: 'tv', group: 'young', title: 'Runaways (Season 2)', date: '2018-12-21', type: 'series', chrono: 463, setIn: '2017 – 2018', era: 'accords', why: 'Not needed for the MCU.' },
    { id: 'tv_run3',     universe: 'tv', group: 'young', title: 'Runaways (Season 3)', date: '2019-12-13', type: 'series', chrono: 478, setIn: '2018', era: 'accords', why: 'Not needed: crosses over with Cloak & Dagger only.' },
    { id: 'tv_cloak1',   universe: 'tv', group: 'young', title: 'Cloak & Dagger (Season 1)', date: '2018-06-07', type: 'series', chrono: 476, setIn: '2018', era: 'accords', why: 'Not needed for the MCU.' },
    { id: 'tv_cloak2',   universe: 'tv', group: 'young', title: 'Cloak & Dagger (Season 2)', date: '2019-04-04', type: 'series', chrono: 477, setIn: '2018 – 2019', era: 'accords', why: 'Not needed for the MCU.' },
    { id: 'tv_helstrom', universe: 'tv', group: 'young', title: 'Helstrom', date: '2020-10-16', type: 'series', chrono: 485, setIn: 'Year not given', era: 'accords', why: 'Not needed for the MCU.' },
    { id: 'tv_whih',     universe: 'tv', group: 'web', title: 'WHIH Newsfront', date: '2015-07-02', type: 'series', chrono: 398, setIn: '2015 – 2016', era: 'accords', link: 'linked', to: ['m8', 'm9'], why: 'In-world news clips around Ant-Man and Civil War, with Christine Everhart and President Ellis.', note: 'Ten short videos made to promote the two films.' },
    { id: 'tv_teamthor', universe: 'tv', group: 'web', title: 'Team Thor (3 shorts)', date: '2016-08-28', type: 'short', chrono: 405, setIn: '2016 – 2017', era: 'accords', link: 'linked', to: ['m9', 'm12'], why: 'A comedy about what Thor was doing during Civil War; Darryl turns up again with the Grandmaster after Ragnarok.', note: 'Team Thor, Team Thor: Part 2 and Team Darryl, by Taika Waititi.' },
    { id: 'tv_slingshot', universe: 'tv', group: 'web', title: 'Agents of S.H.I.E.L.D.: Slingshot', date: '2016-12-13', type: 'series', chrono: 446, setIn: '2016', era: 'accords', link: 'linked', to: ['m9'], why: 'Yo-Yo has to sign the Sokovia Accords from Civil War.', note: 'Six short web episodes, set during Agents of S.H.I.E.L.D. Season 4.' },
];
