/*
 * MCU Watchlist Tracker — major characters, for the site search and the Characters filter.
 *   label   the name shown
 *   names   other names a search should find (real names, hero names, team members)
 *   lead    titles where the character has a main or large part
 *   small   titles where they only appear briefly: a cameo, a credits scene, a short return.
 *           In spoiler-free mode these are left out until the title is watched.
 * Titles not out yet are listed only where Marvel has announced the actor. Released titles
 * (Avengers: Doomsday included, out December 18, 2026) list who is in the film.
 */
window.MCU_CHARACTERS = {
    'iron-man': {
        label: 'Iron Man', names: ['Tony Stark'],
        lead: ['m2', 'o_im2', 'm4', 'o1', 'm7', 'm9', 'm10', 'm14', 'm15', 'lg_emh'],
        small: ['o_hulk', 'c46', 'm26_dd']
    },
    'pepper-potts': {
        label: 'Pepper Potts', names: ['Rescue', 'Virginia Potts'],
        lead: ['m2', 'o_im2', 'o1'],
        small: ['m4', 'm10', 'm14', 'm15']
    },
    'war-machine': {
        label: 'War Machine (James Rhodes)', names: ['Rhodey', 'James Rhodes', 'Iron Patriot'],
        lead: ['o_im2', 'o1', 'm9', 'm15', 's_secret'],
        small: ['m2', 'm7', 'm14', 's_falcon', 'o_capmar']
    },
    'captain-america': {
        label: 'Captain America (Steve Rogers)', names: ['Steve Rogers', 'Cap'],
        lead: ['m1', 'm4', 'm5', 'm7', 'm9', 'm14', 'm15', 'm26_dd', 'lg_cap90', 'lg_emh'],
        small: ['o_thor2', 'm8', 'm10', 'c46', 'o_capmar']
    },
    'red-skull': {
        label: 'Red Skull', names: ['Johann Schmidt', 'Hydra'],
        lead: ['m1', 'lg_cap90'],
        small: ['m14', 'm15', 'c46']
    },
    'sam-wilson': {
        label: 'Sam Wilson (Falcon)', names: ['Falcon', 'Captain America'],
        lead: ['m5', 'm9', 's_falcon', 'm24_cap4', 'm26_dd'],
        small: ['m8', 'm14', 'm15', 'm7']
    },
    'bucky': {
        label: 'Bucky Barnes (Winter Soldier)', names: ['Winter Soldier', 'White Wolf', 'James Barnes'],
        lead: ['m1', 'm5', 'm9', 's_falcon', 'o_thunder', 'm26_dd'],
        small: ['m8', 'm13', 'm14', 'm15']
    },
    'thor': {
        label: 'Thor', names: ['Thor Odinson'],
        lead: ['m3', 'm4', 'o_thor2', 'm7', 'm12', 'm14', 'm15', 'o_thor4', 'm26_dd', 'lg_emh'],
        small: ['m11', 'c46', 'c70']
    },
    'valkyrie': {
        label: 'Valkyrie', names: ['Brunnhilde', 'King Valkyrie'],
        lead: ['m12', 'o_thor4'],
        small: ['m15', 'o_marvels', 'c70']
    },
    'hela': {
        label: 'Hela', names: ['Goddess of Death'],
        lead: ['m12'],
        small: []
    },
    'loki': {
        label: 'Loki', names: ['Loki Laufeyson'],
        lead: ['m3', 'm4', 'o_thor2', 'm12', 's_loki1', 's_loki2', 'm26_dd'],
        small: ['m14', 'm15']
    },
    'sylvie': {
        label: 'Sylvie', names: ['Lady Loki', 'Variant'],
        lead: ['s_loki1', 's_loki2'],
        small: []
    },
    'mobius': {
        label: 'Mobius', names: ['Mobius M. Mobius', 'TVA'],
        lead: ['s_loki1', 's_loki2'],
        small: []
    },
    'hulk': {
        label: 'Hulk (Bruce Banner)', names: ['Bruce Banner', 'Smart Hulk'],
        lead: ['o_hulk', 'm4', 'm7', 'm12', 'm14', 'm15', 'lg_hulk', 'lg_hulk77', 'lg_emh'],
        small: ['o1', 'o_shang', 's_shehulk', 'o_sp4', 'o_capmar', 'm26_dd', 'c70']
    },
    'black-widow': {
        label: 'Black Widow (Natasha Romanoff)', names: ['Natasha Romanoff', 'Natasha'],
        lead: ['o_im2', 'm4', 'm5', 'm7', 'm9', 'm14', 'm15', 'o_bw'],
        small: ['o_capmar']
    },
    'yelena': {
        label: 'Yelena Belova', names: ['Black Widow', 'Thunderbolts'],
        lead: ['o_bw', 's_hawkeye', 'o_thunder', 'm26_dd', 'c70'],
        small: ['o_sp4']
    },
    'red-guardian': {
        label: 'Red Guardian', names: ['Alexei Shostakov'],
        lead: ['o_bw', 'o_thunder', 'm26_dd', 'c70'],
        small: []
    },
    'us-agent': {
        label: 'U.S. Agent (John Walker)', names: ['John Walker', 'US Agent'],
        lead: ['s_falcon', 'o_thunder', 'm26_dd'],
        small: []
    },
    'ghost': {
        label: 'Ghost (Ava Starr)', names: ['Ava Starr'],
        lead: ['o3', 'o_thunder', 'm26_dd'],
        small: []
    },
    'sentry': {
        label: 'Sentry (Bob)', names: ['Bob Reynolds', 'The Void', 'Robert Reynolds'],
        lead: ['o_thunder', 'm26_dd'],
        small: []
    },
    'thunderbolts': {
        label: 'Thunderbolts', names: ['New Avengers', 'Thunderbolts*'],
        lead: ['o_thunder', 'm26_dd'],
        small: []
    },
    'hawkeye': {
        label: 'Hawkeye (Clint Barton)', names: ['Clint Barton', 'Kate Bishop', 'Ronin'],
        lead: ['m4', 'm7', 'm9', 'm15', 's_hawkeye', 'lg_emh'],
        small: ['m3']
    },
    'kate-bishop': {
        label: 'Kate Bishop', names: ['Hawkeye'],
        lead: ['s_hawkeye'],
        small: ['o_marvels', 'c70']
    },
    'nick-fury': {
        label: 'Nick Fury', names: ['Fury'],
        lead: ['m4', 'm5', 'o_capmar', 'm16', 's_secret', 'o_marvels', 'lg_fury98'],
        small: ['m2', 'o_im2', 'm3', 'm1', 'm7', 'm14', 'm15']
    },
    'maria-hill': {
        label: 'Maria Hill', names: [],
        lead: ['s_secret'],
        small: ['m4', 'm5', 'm7', 'm14', 'm15', 'm16']
    },
    'coulson': {
        label: 'Phil Coulson', names: ['Agent Coulson', 'S.H.I.E.L.D.', 'Agents of SHIELD'],
        lead: ['c5', 'm4', 'o_capmar', 'tv_aos1', 'tv_aos2', 'tv_aos3', 'tv_aos4', 'tv_aos5', 'tv_aos7'],
        small: ['m2', 'o_im2', 'm3', 'c4']
    },
    'daisy-johnson': {
        label: 'Daisy Johnson (Quake)', names: ['Quake', 'Skye', 'Daisy'],
        lead: ['tv_aos1', 'tv_aos2', 'tv_aos3', 'tv_aos4', 'tv_aos5', 'tv_aos6', 'tv_aos7'],
        small: []
    },
    'peggy-carter': {
        label: 'Peggy Carter', names: ['Agent Carter', 'Captain Carter'],
        lead: ['m1', 'c8', 'tv_carter1', 'tv_carter2', 'c46', 'c64', 'x_whatif3'],
        small: ['m5', 'm8', 'm15', 'm20_doc2', 'm7']
    },
    'spider-man': {
        label: 'Spider-Man', names: ['Peter Parker', 'Miles Morales', 'Spidey', 'Spider-Verse'],
        lead: ['m9', 'm10', 'm14', 'm16', 'm19_nwh', 'c69', 'o_sp4',
            'sp_raimi1', 'sp_raimi2', 'sp_raimi3', 'sp_tasm1', 'sp_tasm2', 'sp_verse1', 'sp_verse2', 'sp_noir1',
            'sp_tv67', 'sp_tv81', 'sp_tas', 'sp_unl', 'sp_mtv', 'sp_spec', 'sp_usm', 'sp_msm', 'sp_spidey', 'c70', 'x_yfns2', 'sp_verse3', 'sp_tv77', 'sp_tv81s'],
        small: ['m15', 'm26_dd', 'sp_venom2']
    },
    'miles-morales': {
        label: 'Miles Morales', names: ['Spider-Man', 'Miles'],
        lead: ['sp_verse1', 'sp_verse2', 'sp_spidey', 'sp_verse3'],
        small: ['sp_usm']
    },
    'gwen-stacy': {
        label: 'Gwen Stacy (Spider-Gwen)', names: ['Spider-Gwen', 'Spider-Woman', 'Ghost-Spider', 'Gwen'],
        lead: ['sp_tasm1', 'sp_tasm2', 'sp_verse1', 'sp_verse2', 'sp_spidey', 'sp_verse3'],
        small: ['sp_raimi3']
    },
    'green-goblin': {
        label: 'Green Goblin', names: ['Norman Osborn', 'Harry Osborn', 'New Goblin', 'Goblin'],
        lead: ['sp_raimi1', 'sp_raimi3', 'sp_tasm2', 'sp_spec', 'm19_nwh'],
        small: ['sp_raimi2']
    },
    'doctor-octopus': {
        label: 'Doctor Octopus', names: ['Doc Ock', 'Otto Octavius'],
        lead: ['sp_raimi2', 'm19_nwh'],
        small: []
    },
    'electro': {
        label: 'Electro', names: ['Max Dillon'],
        lead: ['sp_tasm2', 'm19_nwh'],
        small: []
    },
    'venom': {
        label: 'Venom (Eddie Brock)', names: ['Eddie Brock', 'Symbiote'],
        lead: ['sp_raimi3', 'sp_venom1', 'sp_venom2', 'sp_venom3'],
        small: ['m19_nwh']
    },
    'doctor-strange': {
        label: 'Doctor Strange', names: ['Stephen Strange', 'Strange Supreme'],
        lead: ['m11', 'm14', 'm19_nwh', 'm20_doc2', 'c46'],
        small: ['m12', 'm15', 'm26_dd']
    },
    'wong': {
        label: 'Wong', names: ['Sorcerer Supreme'],
        lead: ['m11', 'm20_doc2'],
        small: ['m14', 'm15', 'm19_nwh', 'o_shang', 's_shehulk', 'm26_dd']
    },
    'america-chavez': {
        label: 'America Chavez', names: ['Miss America'],
        lead: ['m20_doc2'],
        small: []
    },
    'scarlet-witch': {
        label: 'Scarlet Witch (Wanda Maximoff)', names: ['Wanda Maximoff', 'Wanda'],
        lead: ['m7', 'm9', 'm14', 's_wanda', 'm20_doc2', 'c70'],
        small: ['m5', 'm15', 'm26_dd']
    },
    'vision': {
        label: 'Vision', names: ['White Vision'],
        lead: ['m7', 'm9', 'm14', 's_wanda', 's_vision'],
        small: []
    },
    'ultron': {
        label: 'Ultron', names: ['Infinity Ultron'],
        lead: ['m7', 'c46', 's_vision'],
        small: []
    },
    'agatha': {
        label: 'Agatha Harkness', names: ['Agatha'],
        lead: ['s_wanda', 's_agatha'],
        small: []
    },
    'black-panther': {
        label: 'Black Panther (T’Challa & Shuri)', names: ['T’Challa', 'TChalla', 'Shuri', 'Wakanda'],
        lead: ['m9', 'm13', 'm14', 'o_bp2', 'lg_emh'],
        small: ['m15', 'c46', 'm26_dd']
    },
    'shuri': {
        label: 'Shuri', names: ['Black Panther'],
        lead: ['m13', 'o_bp2', 'm26_dd'],
        small: ['m14', 'm15']
    },
    'okoye': {
        label: 'Okoye', names: ['Dora Milaje'],
        lead: ['m13', 'o_bp2'],
        small: ['m14', 'm15']
    },
    'namor': {
        label: 'Namor', names: ['K\'uk\'ulkan', 'Talokan'],
        lead: ['o_bp2', 'm26_dd'],
        small: []
    },
    'ironheart': {
        label: 'Ironheart (Riri Williams)', names: ['Riri Williams'],
        lead: ['o_bp2', 'c74', 'c70'],
        small: []
    },
    'captain-marvel': {
        label: 'Captain Marvel (Carol Danvers)', names: ['Carol Danvers'],
        lead: ['o_capmar', 'o_marvels'],
        small: ['m15', 's_msmarvel', 'o_shang', 'm26_dd', 'c70']
    },
    'monica-rambeau': {
        label: 'Monica Rambeau', names: ['Photon', 'Spectrum'],
        lead: ['s_wanda', 'o_marvels'],
        small: ['o_capmar', 'm26_dd']
    },
    'ms-marvel': {
        label: 'Ms. Marvel (Kamala Khan)', names: ['Kamala Khan', 'Ms Marvel'],
        lead: ['s_msmarvel', 'o_marvels', 'c70'],
        small: []
    },
    'guardians': {
        label: 'Guardians of the Galaxy', names: ['Star-Lord', 'Peter Quill', 'Gamora', 'Drax', 'Rocket', 'Groot', 'Mantis', 'Nebula'],
        lead: ['m6', 'o2', 'm14', 'm15', 'c58', 'o_gotg3', 'c55', 'x_groot2'],
        small: ['o_thor4']
    },
    'star-lord': {
        label: 'Star-Lord (Peter Quill)', names: ['Peter Quill', 'Star Lord', 'Quill'],
        lead: ['m6', 'o2', 'm14', 'm15', 'c58', 'o_gotg3'],
        small: ['o_thor4']
    },
    'gamora': {
        label: 'Gamora', names: ['Daughter of Thanos'],
        lead: ['m6', 'o2', 'm14', 'o_gotg3'],
        small: ['m15', 'c46']
    },
    'rocket': {
        label: 'Rocket', names: ['Rocket Raccoon', '89P13'],
        lead: ['m6', 'o2', 'm14', 'm15', 'o_gotg3'],
        small: ['c58', 'o_thor4']
    },
    'groot': {
        label: 'Groot', names: ['Baby Groot', 'I Am Groot'],
        lead: ['m6', 'o2', 'm14', 'o_gotg3', 'c55', 'x_groot2'],
        small: ['m15', 'c58', 'o_thor4']
    },
    'drax': {
        label: 'Drax the Destroyer', names: ['Drax'],
        lead: ['m6', 'o2', 'm14', 'c58', 'o_gotg3'],
        small: ['m15', 'o_thor4']
    },
    'nebula': {
        label: 'Nebula', names: ['Daughter of Thanos'],
        lead: ['m6', 'o2', 'm14', 'm15', 'o_gotg3'],
        small: ['c58', 'o_thor4']
    },
    'mantis': {
        label: 'Mantis', names: [],
        lead: ['o2', 'm14', 'c58', 'o_gotg3'],
        small: ['m15', 'o_thor4']
    },
    'yondu': {
        label: 'Yondu', names: ['Ravagers'],
        lead: ['m6', 'o2'],
        small: []
    },
    'ant-man': {
        label: 'Ant-Man & the Wasp', names: ['Scott Lang', 'Hope van Dyne', 'Wasp', 'Hank Pym'],
        lead: ['m8', 'o3', 'm15', 'm21_ant3', 'm26_dd', 'lg_emh'],
        small: ['m9', 'c70']
    },
    'wasp': {
        label: 'The Wasp (Hope van Dyne)', names: ['Hope van Dyne', 'Wasp'],
        lead: ['m8', 'o3', 'm21_ant3', 'lg_emh'],
        small: ['m15']
    },
    'shang-chi': {
        label: 'Shang-Chi', names: ['Ten Rings'],
        lead: ['o_shang', 'm26_dd', 'c70'],
        small: []
    },
    'eternals': {
        label: 'The Eternals', names: ['Sersi', 'Ikaris', 'Thena', 'Kingo', 'Druig', 'Makkari', 'Phastos', 'Gilgamesh', 'Ajak', 'Sprite'],
        lead: ['o_eternals'],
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
        lead: ['c16', 'c20', 'c32', 'c24', 's_daredevil', 's_dd2', 'lg_dd', 'x_dd3'],
        small: ['m19_nwh', 's_shehulk', 's_echo', 'c69']
    },
    'elektra': {
        label: 'Elektra', names: ['Elektra Natchios'],
        lead: ['lg_dd', 'lg_elektra', 'c20', 'c24'],
        small: ['m23_dw']
    },
    'bullseye': {
        label: 'Bullseye', names: ['Dex', 'Benjamin Poindexter'],
        lead: ['lg_dd', 'c32', 's_daredevil', 's_dd2', 'x_dd3'],
        small: []
    },
    'kingpin': {
        label: 'Kingpin (Wilson Fisk)', names: ['Wilson Fisk'],
        lead: ['c16', 'c32', 's_daredevil', 's_dd2', 'lg_dd', 's_echo', 'x_dd3'],
        small: ['c20', 's_hawkeye']
    },
    'punisher': {
        label: 'Punisher (Frank Castle)', names: ['Frank Castle'],
        lead: ['c20', 'c28', 'c34', 'x_punisher', 'lg_pun1', 'lg_pun2', 'o_sp4', 'lg_pun89'],
        small: ['s_daredevil']
    },
    'jessica-jones': {
        label: 'Jessica Jones', names: ['Jessica'],
        lead: ['c17', 'c29', 'c35', 'c24'],
        small: ['s_dd2']
    },
    'luke-cage': {
        label: 'Luke Cage', names: ['Power Man'],
        lead: ['c21', 'c30', 'c24', 'c17'],
        small: ['c35']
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
        small: ['xm_wolv1', 'm26_dd']
    },
    'wolverine': {
        label: 'Wolverine (Logan)', names: ['Logan', 'X-Men'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_wolv1', 'xm_wolv2', 'xm_dofp', 'xm_logan', 'm23_dw', 'xm_tas', 'xm_97_1', 'xm_97_2', 'xm_pryde', 'xm_evo', 'xm_wxm'],
        small: ['xm_fc', 'xm_apoc', 'm26_dd']
    },
    'professor-x': {
        label: 'Professor X (Charles Xavier)', names: ['Charles Xavier', 'X-Men'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_fc', 'xm_dofp', 'xm_apoc', 'xm_dp', 'xm_logan', 'xm_tas', 'm26_dd', 'xm_97_2', 'xm_pryde', 'xm_evo', 'xm_wxm'],
        small: ['xm_wolv1', 'm20_doc2', 'xm_97_1']
    },
    'magneto': {
        label: 'Magneto (Erik Lehnsherr)', names: ['Erik Lehnsherr', 'X-Men'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_fc', 'xm_dofp', 'xm_apoc', 'xm_dp', 'xm_97_1', 'xm_97_2', 'm26_dd', 'xm_pryde', 'xm_evo', 'xm_wxm'],
        small: ['xm_tas']
    },
    'storm': {
        label: 'Storm', names: ['Ororo Munroe'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_apoc', 'xm_tas', 'xm_97_1', 'xm_97_2', 'xm_pryde', 'xm_evo', 'xm_wxm'],
        small: ['xm_dofp', 'xm_dp']
    },
    'cyclops': {
        label: 'Cyclops', names: ['Scott Summers'],
        lead: ['xm_x1', 'xm_x2', 'xm_apoc', 'xm_dp', 'xm_tas', 'xm_97_1', 'm26_dd', 'xm_97_2', 'xm_pryde', 'xm_evo', 'xm_wxm'],
        small: ['xm_x3', 'xm_wolv1', 'xm_dofp']
    },
    'jean-grey': {
        label: 'Jean Grey (Phoenix)', names: ['Phoenix', 'Dark Phoenix', 'Jean'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_apoc', 'xm_dp', 'xm_tas', 'xm_97_1', 'o_sp4', 'xm_97_2', 'xm_evo'],
        small: ['xm_dofp', 'xm_wxm']
    },
    'mystique': {
        label: 'Mystique', names: ['Raven Darkholme', 'Raven'],
        lead: ['xm_x1', 'xm_x2', 'xm_fc', 'xm_dofp', 'xm_apoc', 'xm_dp', 'm26_dd', 'xm_evo'],
        small: ['xm_x3', 'xm_tas', 'xm_97_1', 'xm_wxm']
    },
    'beast': {
        label: 'Beast', names: ['Hank McCoy'],
        lead: ['xm_x3', 'xm_fc', 'xm_dofp', 'xm_apoc', 'xm_dp', 'xm_tas', 'xm_97_1', 'm26_dd', 'xm_97_2', 'xm_evo', 'xm_wxm'],
        small: ['xm_x2', 'o_marvels']
    },
    'rogue': {
        label: 'Rogue', names: ['Anna Marie'],
        lead: ['xm_x1', 'xm_x2', 'xm_x3', 'xm_tas', 'xm_97_1', 'xm_97_2', 'xm_evo', 'xm_wxm'],
        small: ['xm_dofp']
    },
    'gambit': {
        label: 'Gambit', names: ['Remy LeBeau'],
        lead: ['xm_tas', 'xm_97_1', 'm23_dw', 'm26_dd', 'xm_97_2'],
        small: ['xm_wolv1', 'xm_evo', 'xm_wxm']
    },
    'nightcrawler': {
        label: 'Nightcrawler', names: ['Kurt Wagner'],
        lead: ['xm_x2', 'xm_apoc', 'm26_dd', 'xm_97_2', 'xm_pryde', 'xm_evo', 'xm_wxm'],
        small: ['xm_dp', 'xm_tas', 'xm_97_1']
    },
    'fantastic-four': {
        label: 'Fantastic Four', names: ['Reed Richards', 'Mister Fantastic', 'Sue Storm', 'Invisible Woman', 'Johnny Storm', 'Human Torch', 'Ben Grimm', 'The Thing'],
        lead: ['lg_ff1', 'lg_ff2', 'lg_ff3', 'm25_ff', 'm26_dd'],
        small: ['m20_doc2', 'm23_dw']
    },
    'silver-surfer': {
        label: 'Silver Surfer', names: ['Norrin Radd', 'Shalla-Bal'],
        lead: ['lg_ff2', 'm25_ff'],
        small: []
    },
    'galactus': {
        label: 'Galactus', names: ['Devourer of Worlds'],
        lead: ['m25_ff'],
        small: ['lg_ff2']
    },
    'doctor-doom': {
        label: 'Doctor Doom', names: ['Victor von Doom', 'Doom'],
        lead: ['lg_ff1', 'lg_ff2', 'lg_ff3', 'm26_dd'],
        small: ['m25_ff']
    },
    'blade': {
        label: 'Blade', names: ['Eric Brooks'],
        lead: ['lg_blade1', 'lg_blade2', 'lg_blade3', 'lg_bladetv'],
        small: ['o_eternals', 'm23_dw', 'c70']
    },
    'ghost-rider': {
        label: 'Ghost Rider', names: ['Johnny Blaze', 'Robbie Reyes'],
        lead: ['lg_gr1', 'lg_gr2', 'tv_aos4', 'x_gr28'],
        small: []
    }
};
