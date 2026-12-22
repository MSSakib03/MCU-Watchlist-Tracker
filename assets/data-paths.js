/*
 * Ready-made paths: short, picked lists of titles for one goal. Picking one in the
 * Watchlist's or Story Order's "Showing" menu lists only its titles (in that page's order),
 * and My Orders can start a list of your own from one.
 *   key    saved as `mcu-path` while the path is shown
 *   label  the path's name (short: the same in a few words, for the Showing button)
 *   tip    what it is for, in a line
 *   ids    title ids from data.js and data-extended.js, in watching order
 * These are picks, not Marvel's lists. The Doomsday path was built from the cast Marvel
 * announced in March 2025 and ends with the film itself (out 18 December 2026); the "Ready for
 * Doomsday" badge (badges.js) counts every title in it before the film.
 */
window.MCU_PATHS = [
    { key: 'infinity', short: 'Infinity shortcut', label: 'Infinity Saga shortcut',
      tip: 'The 14 films you need to follow the story up to Endgame',
      ids: ['m2', 'm3', 'm1', 'm4', 'm5', 'm6', 'm7', 'm9', 'm11', 'm12', 'm13', 'm14', 'o_capmar', 'm15'] },
    { key: 'multiverse', short: 'Multiverse essentials', label: 'Multiverse Saga essentials',
      tip: 'The films and series the Multiverse Saga is built on, up to Doomsday',
      ids: ['s_wanda', 's_loki1', 'm19_nwh', 'm20_doc2', 'm21_ant3', 's_loki2', 'm23_dw', 'm24_cap4', 'o_thunder', 'm25_ff', 'm26_dd'] },
    { key: 'doomsday', short: 'Before Doomsday', label: 'Before Avengers: Doomsday',
      tip: 'Where the Doomsday cast was last seen, plus the X-Men films that bring Fox’s team in, then the film itself',
      ids: ['m15', 's_falcon', 's_loki1', 'o_shang', 'o_bp2', 'o_thor4', 'm21_ant3', 's_loki2', 'o_marvels', 'xm_x1', 'xm_x2', 'xm_x3', 'm23_dw', 'm24_cap4', 'o_thunder', 'm25_ff', 'm26_dd'] },
    { key: 'peters', short: 'Three Spider-Men', label: 'The three Spider-Men',
      tip: 'Tobey Maguire’s and Andrew Garfield’s films, then Tom Holland’s up to No Way Home and Brand New Day',
      ids: ['sp_raimi1', 'sp_raimi2', 'sp_raimi3', 'sp_tasm1', 'sp_tasm2', 'm9', 'm10', 'm14', 'm15', 'm16', 'm19_nwh', 'o_sp4'] },
    { key: 'wolverine', short: 'Wolverine & Deadpool', label: 'Wolverine & Deadpool',
      tip: 'Hugh Jackman’s Wolverine and Ryan Reynolds’ Deadpool, up to Deadpool & Wolverine',
      ids: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_wolv1', 'xm_wolv2', 'xm_dp1', 'xm_logan', 'xm_dp2', 'm23_dw'] }
];
