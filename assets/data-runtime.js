/*
 * Running times in minutes, keyed by title id (see data.js and data-extended.js).
 *   126     a film's or special's running time
 *   '~350'  a whole season or series, added up from its episodes; shown with a "~" because
 *           episode lengths vary a little and some include recaps or credits
 * A title with no entry has no known running time yet (most unreleased titles). It is left
 * out of the time totals, and the totals say how many titles they don't include.
 * Times for 2025 – 2026 releases come from reported episode lengths and may be revised.
 */
window.MCU_RUNTIME = {
    /* ── MCU films ── */
    m2: 126, o_hulk: 112, o_im2: 124, m3: 115, m1: 124, m4: 143,
    o1: 130, o_thor2: 112, m5: 136, m6: 121, m7: 141, m8: 117,
    m9: 147, m11: 115, o2: 136, m10: 133, m12: 130, m13: 134, m14: 149, o3: 118,
    o_capmar: 123, m15: 181, m16: 129,
    o_bw: 134, o_shang: 132, o_eternals: 156, m19_nwh: 148, m20_doc2: 126, o_thor4: 119,
    o_bp2: 161, m21_ant3: 124, o_gotg3: 150, o_marvels: 105, m23_dw: 128,
    m24_cap4: 118, o_thunder: 127, m25_ff: 114, o_sp4: 150, m26_dd: 151,

    /* ── One-Shots & specials ── */
    c4: 4, c5: 4, c10: 12, c8: 15, c12: 14,
    x_wbn: 53, c58: 44, x_punisher: 48,

    /* ── Disney+ series ── */
    s_wanda: '~350', s_falcon: '~300', s_loki1: '~290', s_hawkeye: '~290', s_moon: '~280',
    s_msmarvel: '~280', s_shehulk: '~300', s_secret: '~280', s_loki2: '~290', s_echo: '~210',
    s_agatha: '~330', s_daredevil: '~420', c74: '~260', c76: '~248', s_dd2: '~389', s_vision: '~428',

    /* ── Defenders Saga ── */
    c16: '~690', c17: '~680', c20: '~690', c21: '~715', c23: '~715', c24: '~400', c28: '~690',
    c29: '~680', c30: '~715', c31: '~500', c32: '~715', c34: '~690', c35: '~680',

    /* ── Animation ── */
    c46: '~290', c64: '~290', x_whatif3: '~240', c55: '~20', x_groot2: '~20',
    c69: '~300', c68: '~120', c70: '~150',

    /* ── X-Men ── */
    xm_x1: 104, xm_x2: 134, xm_x3: 104, xm_wolv1: 107, xm_fc: 132, xm_wolv2: 126, xm_dofp: 132,
    xm_dp1: 108, xm_apoc: 144, xm_logan: 137, xm_dp2: 119, xm_dp: 113, xm_nm: 94,
    xm_tas: '~1670', xm_97_1: '~320', xm_97_2: '~270',
    xm_legion1: '~440', xm_legion2: '~550', xm_legion3: '~360', xm_gifted1: '~560', xm_gifted2: '~690',

    /* ── Spider-Man ── */
    sp_raimi1: 121, sp_raimi2: 127, sp_raimi3: 139, sp_tasm1: 136, sp_tasm2: 142,
    sp_venom1: 112, sp_venom2: 97, sp_morbius: 104, sp_mweb: 116, sp_venom3: 109, sp_kraven: 127,
    sp_noir1: '~349', sp_verse1: 117, sp_verse2: 140,
    sp_tv67: '~1140', sp_tv81: '~530', sp_tas: '~1430', sp_unl: '~290', sp_mtv: '~290',
    sp_spec: '~570', sp_usm: '~2290', sp_msm: '~1280',
    sp_spidey: '~2400',   // 103 episodes of about 23 minutes (seasons 1 – 4, to May 2026)

    /* ── Classic Marvel ── */
    lg_ff1: 106, lg_ff2: 92, lg_ff3: 100, lg_blade1: 120, lg_blade2: 117, lg_blade3: 113,
    lg_dd: 103, lg_elektra: 97, lg_hulk: 138, lg_pun1: 124, lg_gr1: 110, lg_pun2: 103, lg_gr2: 96,

    /* ── Marvel Television ── */
    tv_aos1: '~950', tv_aos2: '~950', tv_aos3: '~950', tv_aos4: '~950', tv_aos5: '~950',
    tv_aos6: '~560', tv_aos7: '~560', tv_carter1: '~340', tv_carter2: '~420', tv_inhumans: '~345',
    tv_run1: '~500', tv_run2: '~650', tv_run3: '~450', tv_cloak1: '~430', tv_cloak2: '~430', tv_helstrom: '~450',

    /* ── Rarer titles (folded "deep" sections) ── */
    xm_pryde: 22, xm_genx: 87, xm_evo: '~1110', xm_wxm: '~600',
    sp_tv77: '~670', sp_tv81s: '~570',
    lg_hulk77: '~4030', lg_howard: 111, lg_pun89: 89, lg_cap90: 97, lg_fury98: 90, lg_manthing: 97,
    lg_bladetv: '~640', lg_emh: '~1140', lg_modok: '~240', lg_hitmonkey: '~490',
    tv_whih: '~23', tv_teamthor: '~14', tv_slingshot: '~25'
};
