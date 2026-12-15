/*
 * MCU Watchlist Tracker — major characters, for the site search and the Characters filter.
 *   label   the name shown
 *   names   other names a search should find (real names, hero names, team members)
 *   lead    titles where the character has a main or large part
 *   small   titles where they only appear briefly: a cameo, a credits scene, a short return.
 *           In spoiler-free mode these are left out until the title is watched.
 * Titles not out yet are listed only where Marvel has announced the actor.
 */
window.MCU_CHARACTERS = {
    'iron-man': {
        label: 'Iron Man', names: ['Tony Stark'],
        lead: ['m2', 'o_im2', 'm4', 'o1', 'm7', 'm9', 'm10', 'm14', 'm15'],
        small: ['o_hulk', 'c46']
    },
    'captain-america': {
        label: 'Captain America (Steve Rogers)', names: ['Steve Rogers', 'Cap'],
        lead: ['m1', 'm4', 'm5', 'm7', 'm9', 'm14', 'm15'],
        small: ['o_thor2', 'm8', 'm10', 'c46']
    },
    'sam-wilson': {
        label: 'Sam Wilson (Falcon)', names: ['Falcon', 'Captain America'],
        lead: ['m5', 'm9', 's_falcon', 'm24_cap4', 'm26_dd'],
        small: ['m8', 'm14', 'm15']
    },
    'bucky': {
        label: 'Bucky Barnes (Winter Soldier)', names: ['Winter Soldier', 'White Wolf', 'James Barnes'],
        lead: ['m1', 'm5', 'm9', 's_falcon', 'o_thunder', 'm26_dd'],
        small: ['m8', 'm13', 'm14', 'm15']
    },
    'thor': {
        label: 'Thor', names: ['Thor Odinson'],
        lead: ['m3', 'm4', 'o_thor2', 'm7', 'm12', 'm14', 'm15', 'o_thor4', 'm26_dd'],
        small: ['m11', 'c46']
    },
    'loki': {
        label: 'Loki', names: ['Loki Laufeyson'],
        lead: ['m3', 'm4', 'o_thor2', 'm12', 's_loki1', 's_loki2', 'm26_dd'],
        small: ['m14', 'm15']
    },
    'hulk': {
        label: 'Hulk (Bruce Banner)', names: ['Bruce Banner', 'Smart Hulk'],
        lead: ['o_hulk', 'm4', 'm7', 'm12', 'm14', 'm15'],
        small: ['o1', 'o_shang', 's_shehulk', 'o_sp4']
    },
    'black-widow': {
        label: 'Black Widow (Natasha Romanoff)', names: ['Natasha Romanoff', 'Natasha'],
        lead: ['o_im2', 'm4', 'm5', 'm7', 'm9', 'm14', 'm15', 'o_bw'],
        small: []
    },
    'yelena': {
        label: 'Yelena Belova', names: ['Black Widow', 'Thunderbolts'],
        lead: ['o_bw', 's_hawkeye', 'o_thunder', 'm26_dd'],
        small: ['c70']
    },
    'hawkeye': {
        label: 'Hawkeye (Clint Barton)', names: ['Clint Barton', 'Kate Bishop', 'Ronin'],
        lead: ['m4', 'm7', 'm9', 'm15', 's_hawkeye'],
        small: ['m3']
    },
    'nick-fury': {
        label: 'Nick Fury', names: ['Fury'],
        lead: ['m4', 'm5', 'o_capmar', 'm16', 's_secret', 'o_marvels'],
        small: ['m2', 'o_im2', 'm3', 'm1', 'm7', 'm14', 'm15']
    },
    'coulson': {
        label: 'Phil Coulson', names: ['Agent Coulson', 'S.H.I.E.L.D.', 'Agents of SHIELD'],
        lead: ['c5', 'm4', 'o_capmar', 'tv_aos1', 'tv_aos2', 'tv_aos3', 'tv_aos4', 'tv_aos5', 'tv_aos7'],
        small: ['m2', 'o_im2', 'm3', 'c4']
    },
    'peggy-carter': {
        label: 'Peggy Carter', names: ['Agent Carter', 'Captain Carter'],
        lead: ['m1', 'c8', 'tv_carter1', 'tv_carter2', 'c46'],
        small: ['m5', 'm8', 'm15']
    },
    'spider-man': {
        label: 'Spider-Man', names: ['Peter Parker', 'Miles Morales', 'Spidey', 'Spider-Verse'],
        lead: ['m9', 'm10', 'm14', 'm16', 'm19_nwh', 'c69', 'o_sp4',
            'sp_raimi1', 'sp_raimi2', 'sp_raimi3', 'sp_tasm1', 'sp_tasm2', 'sp_verse1', 'sp_verse2', 'sp_noir1',
            'sp_tv67', 'sp_tv81', 'sp_tas', 'sp_unl', 'sp_mtv', 'sp_spec', 'sp_usm', 'sp_msm', 'sp_spidey'],
        small: ['m15']
    },
    'venom': {
        label: 'Venom (Eddie Brock)', names: ['Eddie Brock', 'Symbiote'],
        lead: ['sp_raimi3', 'sp_venom1', 'sp_venom2', 'sp_venom3'],
        small: ['m19_nwh']
    },
    'doctor-strange': {
        label: 'Doctor Strange', names: ['Stephen Strange', 'Strange Supreme'],
        lead: ['m11', 'm14', 'm19_nwh', 'm20_doc2', 'c46'],
        small: ['m12', 'm15']
    },
    'scarlet-witch': {
        label: 'Scarlet Witch (Wanda Maximoff)', names: ['Wanda Maximoff', 'Wanda'],
        lead: ['m7', 'm9', 'm14', 's_wanda', 'm20_doc2'],
        small: ['m5', 'm15', 'c70']
    },
    'vision': {
        label: 'Vision', names: ['White Vision'],
        lead: ['m7', 'm9', 'm14', 's_wanda', 's_vision'],
        small: []
    },
    'agatha': {
        label: 'Agatha Harkness', names: ['Agatha'],
        lead: ['s_wanda', 's_agatha'],
        small: []
    },
    'black-panther': {
        label: 'Black Panther (T’Challa & Shuri)', names: ['T’Challa', 'TChalla', 'Shuri', 'Wakanda'],
        lead: ['m9', 'm13', 'm14', 'o_bp2'],
        small: ['m15', 'c46', 'm26_dd']
    },
    'ironheart': {
        label: 'Ironheart (Riri Williams)', names: ['Riri Williams'],
        lead: ['o_bp2', 'c74'],
        small: ['c70']
    },
    'captain-marvel': {
        label: 'Captain Marvel (Carol Danvers)', names: ['Carol Danvers'],
        lead: ['o_capmar', 'o_marvels'],
        small: ['m15', 's_msmarvel']
    },
    'ms-marvel': {
        label: 'Ms. Marvel (Kamala Khan)', names: ['Kamala Khan', 'Ms Marvel'],
        lead: ['s_msmarvel', 'o_marvels'],
        small: ['c70']
    },
    'guardians': {
        label: 'Guardians of the Galaxy', names: ['Star-Lord', 'Peter Quill', 'Gamora', 'Drax', 'Rocket', 'Groot', 'Mantis', 'Nebula'],
        lead: ['m6', 'o2', 'm14', 'm15', 'c58', 'o_gotg3', 'c55', 'x_groot2'],
        small: ['o_thor4']
    },
    'ant-man': {
        label: 'Ant-Man & the Wasp', names: ['Scott Lang', 'Hope van Dyne', 'Wasp', 'Hank Pym'],
        lead: ['m8', 'o3', 'm15', 'm21_ant3', 'm26_dd'],
        small: ['m9']
    },
    'shang-chi': {
        label: 'Shang-Chi', names: ['Ten Rings'],
        lead: ['o_shang', 'm26_dd'],
        small: []
    },
    'thanos': {
        label: 'Thanos', names: ['Mad Titan', 'Infinity Stones'],
        lead: ['m14', 'm15'],
        small: ['m4', 'm6', 'm7', 'c46']
    },
    'kang': {
        label: 'Kang (He Who Remains)', names: ['He Who Remains', 'Victor Timely'],
        lead: ['s_loki2', 'm21_ant3'],
        small: ['s_loki1']
    },
    'daredevil': {
        label: 'Daredevil (Matt Murdock)', names: ['Matt Murdock'],
        lead: ['c16', 'c20', 'c32', 'c24', 's_daredevil', 's_dd2', 'lg_dd'],
        small: ['m19_nwh', 's_shehulk', 's_echo']
    },
    'kingpin': {
        label: 'Kingpin (Wilson Fisk)', names: ['Wilson Fisk'],
        lead: ['c16', 'c32', 's_daredevil', 's_dd2'],
        small: ['c20', 's_hawkeye', 's_echo', 'lg_dd']
    },
    'punisher': {
        label: 'Punisher (Frank Castle)', names: ['Frank Castle'],
        lead: ['c20', 'c28', 'c34', 'x_punisher', 'lg_pun1', 'lg_pun2'],
        small: ['s_daredevil', 'o_sp4']
    },
    'jessica-jones': {
        label: 'Jessica Jones', names: ['Jessica'],
        lead: ['c17', 'c29', 'c35', 'c24'],
        small: ['s_dd2']
    },
    'luke-cage': {
        label: 'Luke Cage', names: ['Power Man'],
        lead: ['c21', 'c30', 'c24'],
        small: ['c17', 'c35']
    },
    'iron-fist': {
        label: 'Iron Fist (Danny Rand)', names: ['Danny Rand'],
        lead: ['c23', 'c31', 'c24'],
        small: ['c30']
    },
    'she-hulk': {
        label: 'She-Hulk (Jennifer Walters)', names: ['Jennifer Walters', 'Jen Walters'],
        lead: ['s_shehulk'],
        small: []
    },
    'moon-knight': {
        label: 'Moon Knight', names: ['Marc Spector', 'Steven Grant', 'Khonshu'],
        lead: ['s_moon'],
        small: []
    },
    'echo': {
        label: 'Echo (Maya Lopez)', names: ['Maya Lopez'],
        lead: ['s_hawkeye', 's_echo'],
        small: []
    },
    'deadpool': {
        label: 'Deadpool', names: ['Wade Wilson'],
        lead: ['xm_dp1', 'xm_dp2', 'm23_dw'],
        small: ['xm_wolv1']
    },
    'wolverine': {
        label: 'Wolverine (Logan)', names: ['Logan', 'X-Men'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_wolv1', 'xm_wolv2', 'xm_dofp', 'xm_logan', 'm23_dw', 'xm_tas', 'xm_97_1', 'xm_97_2'],
        small: ['xm_fc', 'xm_apoc']
    },
    'professor-x': {
        label: 'Professor X (Charles Xavier)', names: ['Charles Xavier', 'X-Men'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_fc', 'xm_dofp', 'xm_apoc', 'xm_dp', 'xm_logan', 'xm_tas', 'm26_dd'],
        small: ['xm_wolv1', 'm20_doc2', 'xm_97_1']
    },
    'magneto': {
        label: 'Magneto (Erik Lehnsherr)', names: ['Erik Lehnsherr', 'X-Men'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_fc', 'xm_dofp', 'xm_apoc', 'xm_dp', 'xm_97_1', 'xm_97_2', 'm26_dd'],
        small: ['xm_tas']
    },
    'fantastic-four': {
        label: 'Fantastic Four', names: ['Reed Richards', 'Mister Fantastic', 'Sue Storm', 'Invisible Woman', 'Johnny Storm', 'Human Torch', 'Ben Grimm', 'The Thing'],
        lead: ['lg_ff1', 'lg_ff2', 'lg_ff3', 'm25_ff', 'm26_dd'],
        small: ['m20_doc2', 'm23_dw']
    },
    'doctor-doom': {
        label: 'Doctor Doom', names: ['Victor von Doom', 'Doom'],
        lead: ['lg_ff1', 'lg_ff2', 'lg_ff3', 'm26_dd'],
        small: []
    },
    'blade': {
        label: 'Blade', names: ['Eric Brooks'],
        lead: ['lg_blade1', 'lg_blade2', 'lg_blade3'],
        small: ['o_eternals', 'm23_dw']
    },
    'ghost-rider': {
        label: 'Ghost Rider', names: ['Johnny Blaze', 'Robbie Reyes'],
        lead: ['lg_gr1', 'lg_gr2', 'tv_aos4'],
        small: []
    }
};
