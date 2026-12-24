/*
 * MCU Watchlist Tracker — episode counts, for ticking a series episode by episode.
 * One entry per series row: a number for a single season, or a list of episode counts, one
 * per season, for a row that holds several seasons (like X-Men: The Animated Series).
 * Rows with no entry here (films, specials, unreleased or still-running shows) are ticked as
 * a whole. Episode ticks are saved as `mcu-global-<id>-ep`, a string of 0s and 1s, one per
 * episode in order; a title marked watched counts every episode as seen.
 */
window.MCU_EPISODES = {
    /* ── Defenders Saga (Netflix) ── */
    c16: 13, c20: 13, c32: 13,          // Daredevil 1 – 3
    c17: 13, c29: 13, c35: 13,          // Jessica Jones 1 – 3
    c21: 13, c30: 13,                   // Luke Cage 1 – 2
    c23: 13, c31: 10,                   // Iron Fist 1 – 2
    c24: 8,                             // The Defenders
    c28: 13, c34: 13,                   // The Punisher 1 – 2

    /* ── Disney+ series ── */
    s_wanda: 9, s_falcon: 6, s_loki1: 6, s_loki2: 6, s_hawkeye: 6, s_moon: 6, s_msmarvel: 6,
    s_shehulk: 9, s_secret: 6, s_echo: 5, s_agatha: 9, s_daredevil: 9, s_dd2: 8, c74: 6,
    c76: 8, s_vision: 8,

    /* ── Animation ── */
    c46: 9, c64: 9, x_whatif3: 8,       // What If...? 1 – 3
    c55: 5, x_groot2: 5,                // I Am Groot 1 – 2
    c69: 10, c68: 4, c70: 4,            // Spider-Man (YFNSM), Eyes of Wakanda, Marvel Zombies

    /* ── X-Men ── */
    xm_tas: [13, 13, 19, 21, 10],
    xm_97_1: 10, xm_97_2: 9,
    xm_legion1: 8, xm_legion2: 11, xm_legion3: 8,
    xm_gifted1: 13, xm_gifted2: 16,

    /* ── Spider-Man ── */
    sp_noir1: 8,
    sp_tv67: [20, 19, 13],
    sp_tv81: [13, 3, 8],
    sp_tas: [13, 14, 14, 11, 13],
    sp_unl: 13, sp_mtv: 13,
    sp_spec: [13, 13],
    sp_usm: [26, 26, 26, 26],
    sp_msm: [26, 19, 13],

    /* ── Marvel Television ── */
    tv_aos1: 22, tv_aos2: 22, tv_aos3: 22, tv_aos4: 22, tv_aos5: 22, tv_aos6: 13, tv_aos7: 13,
    tv_carter1: 8, tv_carter2: 10, tv_inhumans: 8,
    tv_run1: 10, tv_run2: 13, tv_run3: 10,
    tv_cloak1: 10, tv_cloak2: 10, tv_helstrom: 10,

    /* ── Rarer titles (folded "deep" sections) ── */
    xm_evo: [13, 17, 13, 9], xm_wxm: 26,  // Evolution: 52 episodes (app.js moves ticks saved as 13/17/8/13)
    sp_tv77: [6, 8],                    // the TV film, then 13 episodes
    sp_tv81s: 26,
    lg_hulk77: [10, 22, 23, 18, 7],     // the weekly series, without the TV films
    lg_bladetv: 13, lg_emh: [26, 26], lg_modok: 10, lg_hitmonkey: [10, 10],
    tv_whih: 10, tv_teamthor: 3, tv_slingshot: 6
};
