/* ===== Sound: contextual music and generated effects with immediate fallback ===== */
const Sound = (() => {
  /* MP3 location themes end in silence. Only looping tracks carry a decoder
     safety tail beyond b. The two short PCM cues can also use the effects bus. */
  const MUSIC = {
    "m_barrows": {
      "a": 0,
      "b": 71.64,
      "v": 0.62,
      "loop": false
    },
    "m_tanglewarren": {
      "a": 0,
      "b": 61.24,
      "v": 0.62,
      "loop": false
    },
    "m_slagdeep": {
      "a": 0,
      "b": 67.14,
      "v": 0.62,
      "loop": false
    },
    "m_crystal": {
      "a": 0,
      "b": 71.94,
      "v": 0.62,
      "loop": false
    },
    "m_ice": {
      "a": 0,
      "b": 67.99,
      "v": 0.62,
      "loop": false
    },
    "m_stacks": {
      "a": 0,
      "b": 62.24,
      "v": 0.62,
      "loop": false
    },
    "m_examiner": {
      "a": 0,
      "b": 49.75,
      "v": 0.62,
      "loop": true
    },
    "m_tavern": {
      "a": 0,
      "b": 63.44,
      "v": 0.62,
      "loop": false
    },
    "m_dojo": {
      "a": 0,
      "b": 62.34,
      "v": 0.62,
      "loop": false
    },
    "m_cards": {
      "a": 0,
      "b": 67.94,
      "v": 0.62,
      "loop": false
    },
    "m_title": {
      "a": 0,
      "b": 42.8,
      "v": 0.62,
      "loop": true
    },
    "m_victory": {
      "a": 0,
      "b": 5.92,
      "v": 0.62,
      "loop": false
    },
    "m_death": {
      "a": 0,
      "b": 8.98,
      "v": 0.62,
      "loop": false
    },
    "m_tallyport": {
      "a": 0,
      "b": 62.79,
      "v": 0.62,
      "loop": false
    },
    "m_wild_coast": {
      "a": 0,
      "b": 82.01,
      "v": 0.62,
      "loop": false
    },
    "m_wild_fields": {
      "a": 0,
      "b": 79.36,
      "v": 0.62,
      "loop": false
    },
    "m_wild_stone": {
      "a": 0,
      "b": 72.81,
      "v": 0.62,
      "loop": false
    },
    "m_wild_north": {
      "a": 0,
      "b": 87.91,
      "v": 0.62,
      "loop": false
    },
    "m_bilge": {
      "a": 0,
      "b": 71.94,
      "v": 0.62,
      "loop": false
    },
    "m_sunken_sluice": {
      "a": 0,
      "b": 69.59,
      "v": 0.62,
      "loop": false
    },
    "m_combat": {
      "a": 0,
      "b": 47.15,
      "v": 0.62,
      "loop": true
    },
    "m_tallyport_day": {
      "a": 0,
      "b": 62.14,
      "v": 0.62,
      "loop": false
    },
    "m_tallyport_night": {
      "a": 0,
      "b": 67.34,
      "v": 0.62,
      "loop": false
    },
    "m_brackwater": {
      "a": 0,
      "b": 60.49,
      "v": 0.62,
      "loop": false
    },
    "m_brackwater_day": {
      "a": 0,
      "b": 71.99,
      "v": 0.62,
      "loop": false
    },
    "m_brackwater_night": {
      "a": 0,
      "b": 61.14,
      "v": 0.62,
      "loop": false
    },
    "m_haverly": {
      "a": 0,
      "b": 63.59,
      "v": 0.62,
      "loop": false
    },
    "m_haverly_day": {
      "a": 0,
      "b": 65.64,
      "v": 0.62,
      "loop": false
    },
    "m_haverly_night": {
      "a": 0,
      "b": 68.990454,
      "v": 0.62,
      "loop": false
    },
    "m_four_fords": {
      "a": 0,
      "b": 63.44,
      "v": 0.62,
      "loop": false
    },
    "m_four_fords_day": {
      "a": 0,
      "b": 66.19,
      "v": 0.62,
      "loop": false
    },
    "m_four_fords_night": {
      "a": 0,
      "b": 67.14,
      "v": 0.62,
      "loop": false
    },
    "m_cinderwick": {
      "a": 0,
      "b": 65.44,
      "v": 0.62,
      "loop": false
    },
    "m_cinderwick_day": {
      "a": 0,
      "b": 65.19,
      "v": 0.62,
      "loop": false
    },
    "m_cinderwick_night": {
      "a": 0,
      "b": 61.64,
      "v": 0.62,
      "loop": false
    },
    "m_kell": {
      "a": 0,
      "b": 66.39,
      "v": 0.62,
      "loop": false
    },
    "m_kell_day": {
      "a": 0,
      "b": 63.09,
      "v": 0.62,
      "loop": false
    },
    "m_kell_night": {
      "a": 0,
      "b": 66.74,
      "v": 0.62,
      "loop": false
    },
    "m_highwatch": {
      "a": 0,
      "b": 68.14,
      "v": 0.62,
      "loop": false
    },
    "m_highwatch_day": {
      "a": 0,
      "b": 67.19,
      "v": 0.62,
      "loop": false
    },
    "m_highwatch_night": {
      "a": 0,
      "b": 67.59,
      "v": 0.62,
      "loop": false
    },
    "m_aldermoot": {
      "a": 0,
      "b": 59.39,
      "v": 0.62,
      "loop": false
    },
    "m_aldermoot_day": {
      "a": 0,
      "b": 67.09,
      "v": 0.62,
      "loop": false
    },
    "m_aldermoot_night": {
      "a": 0,
      "b": 63.84,
      "v": 0.62,
      "loop": false
    },
    "m_wild_coast_spring": {
      "a": 0,
      "b": 74.71,
      "v": 0.62,
      "loop": false
    },
    "m_wild_coast_autumn": {
      "a": 0,
      "b": 72.61,
      "v": 0.62,
      "loop": false
    },
    "m_wild_coast_winter": {
      "a": 0,
      "b": 79.96,
      "v": 0.62,
      "loop": false
    },
    "m_wild_fields_spring": {
      "a": 0,
      "b": 76.11,
      "v": 0.62,
      "loop": false
    },
    "m_wild_fields_autumn": {
      "a": 0,
      "b": 83.81,
      "v": 0.62,
      "loop": false
    },
    "m_wild_fields_winter": {
      "a": 0,
      "b": 74.16,
      "v": 0.62,
      "loop": false
    },
    "m_wild_stone_spring": {
      "a": 0,
      "b": 86.66,
      "v": 0.62,
      "loop": false
    },
    "m_wild_stone_autumn": {
      "a": 0,
      "b": 72.71,
      "v": 0.62,
      "loop": false
    },
    "m_wild_stone_winter": {
      "a": 0,
      "b": 72.360249,
      "v": 0.62,
      "loop": false
    },
    "m_wild_north_spring": {
      "a": 0,
      "b": 83.46,
      "v": 0.62,
      "loop": false
    },
    "m_wild_north_autumn": {
      "a": 0,
      "b": 73.91,
      "v": 0.62,
      "loop": false
    },
    "m_wild_north_winter": {
      "a": 0,
      "b": 87.66,
      "v": 0.62,
      "loop": false
    }
  };
  // Mono PCM frame ranges from the effect catalog. A charge and its contact share a bank.
  const FOLEY = {
    "hit": ["s_mix_contact", 0, 6130],
    "hurt": ["s_mix_contact", 6725, 6638],
    "miss": ["s_mix_contact", 13958, 5094],
    "block": ["s_mix_contact", 19647, 7850],
    "swing": ["s_mix_contact", 28092, 4234],
    "thrust": ["s_mix_contact", 32921, 3705],
    "tick": ["s_mix_contact", 37221, 3992],
    "basic.swords": ["s_mix_basic", 0, 7983],
    "basic.fencing": ["s_mix_basic", 8578, 7938],
    "basic.magery": ["s_mix_basic", 17111, 7056],
    "basic.magery:cast": ["s_mix_basic", 24762, 15435],
    "basic.archery": ["s_mix_basic", 40792, 6851],
    "basic.axes": ["s_mix_basic", 48238, 7938],
    "basic.maces": ["s_mix_basic", 56771, 7850],
    "pokerChips": ["s_mix_table", 0, 5535],
    "pokerCheck": ["s_mix_table", 6130, 2492],
    "lock": ["s_mix_latch", 0, 3730],
    "unlock": ["s_mix_latch", 4325, 2755],
    "brace": ["s_mix_support", 0, 7453],
    "recover": ["s_mix_support", 8048, 13561],
    "bandage": ["s_mix_support", 22204, 7894],
    "draught": ["s_mix_support", 30693, 10540],
    "hide": ["s_mix_support", 41828, 8291],
    "steal": ["s_mix_support", 50714, 6373],
    "swords.cross-cut": ["s_mix_swords", 0, 9702],
    "swords.cleave": ["s_mix_swords", 10297, 9734],
    "swords.cleave:swipe": ["s_mix_swords", 20626, 3286],
    "swords.guard-break": ["s_mix_swords", 24507, 10805],
    "swords.hamstring": ["s_mix_swords", 35907, 8688],
    "swords.pommel-strike": ["s_mix_swords", 45190, 5226],
    "swords.iron-guard": ["s_mix_swords", 51011, 12128],
    "swords.long-cut": ["s_mix_swords_2", 0, 10673],
    "swords.armor-shear": ["s_mix_swords_2", 11268, 11621],
    "swords.kingsfall": ["s_mix_swords_2", 23484, 16538],
    "swords.rending-cut": ["s_mix_swords_2", 40617, 9636],
    "swords.final-stroke": ["s_mix_swords_2", 50848, 17729],
    "fencing.stop-thrust": ["s_mix_fencing", 0, 5844],
    "fencing.drawn-point": ["s_mix_fencing", 6439, 8313],
    "fencing.bind": ["s_mix_fencing", 15347, 8005],
    "fencing.impale": ["s_mix_fencing", 23947, 9923],
    "fencing.impale:throw": ["s_mix_fencing", 34465, 7123],
    "fencing.impale:pull": ["s_mix_fencing", 42183, 8732],
    "fencing.riposte": ["s_mix_fencing", 51510, 7056],
    "fencing.passata": ["s_mix_fencing", 59161, 8732],
    "fencing.disengage": ["s_mix_fencing_2", 0, 8181],
    "fencing.mirror-riposte": ["s_mix_fencing_2", 8776, 11246],
    "fencing.needle-point": ["s_mix_fencing_2", 20617, 4829],
    "fencing.beat-and-thrust": ["s_mix_fencing_2", 26041, 8468],
    "fencing.redouble": ["s_mix_fencing_2", 35104, 10540],
    "magery.flame-touch": ["s_mix_magery", 0, 11158],
    "magery.flame-touch:cast": ["s_mix_magery", 11753, 9923],
    "magery.frost-dart": ["s_mix_magery", 22271, 10584],
    "magery.frost-dart:cast": ["s_mix_magery", 33450, 13230],
    "magery.poison": ["s_mix_magery_2", 0, 13076],
    "magery.poison:cast": ["s_mix_magery_2", 13671, 15435],
    "magery.fireball": ["s_mix_magery_3", 0, 18530],
    "magery.fireball:cast": ["s_mix_magery_3", 19125, 35721],
    "magery.healing": ["s_mix_magery_4", 0, 19978],
    "magery.healing:cast": ["s_mix_magery_4", 20573, 17640],
    "magery.poison-cloud": ["s_mix_magery_5", 0, 18236],
    "magery.poison-cloud:cast": ["s_mix_magery_5", 18831, 24255],
    "magery.gust": ["s_mix_magery_5", 43681, 11422],
    "magery.gust:cast": ["s_mix_magery_5", 55698, 9923],
    "magery.ice-lance": ["s_mix_magery_6", 0, 14591],
    "magery.ice-lance:cast": ["s_mix_magery_6", 15186, 28224],
    "magery.lightning-bolt": ["s_mix_magery_7", 0, 17517],
    "magery.lightning-bolt:cast": ["s_mix_magery_7", 18112, 20176],
    "magery.ward": ["s_mix_magery_7", 38883, 13627],
    "magery.ward:cast": ["s_mix_magery_7", 53105, 9923],
    "magery.entangle": ["s_mix_magery_8", 0, 16450],
    "magery.entangle:cast": ["s_mix_magery_8", 17045, 19845],
    "magery.regeneration": ["s_mix_magery_9", 0, 22271],
    "magery.regeneration:cast": ["s_mix_magery_9", 22866, 24255],
    "magery.scorch": ["s_mix_magery_10", 0, 16075],
    "magery.scorch:cast": ["s_mix_magery_10", 16670, 15435],
    "magery.sunlance": ["s_mix_magery_10", 32700, 15810],
    "magery.sunlance:cast": ["s_mix_magery_10", 49105, 19845],
    "magery.magic-barrage": ["s_mix_magery_11", 0, 5557],
    "magery.magic-barrage:cast": ["s_mix_magery_11", 6152, 25358],
    "magery.blizzard": ["s_mix_magery_12", 0, 17596],
    "magery.blizzard:cast": ["s_mix_magery_12", 18191, 31091],
    "magery.life-drain": ["s_mix_magery_13", 0, 19779],
    "magery.life-drain:cast": ["s_mix_magery_13", 20374, 26460],
    "magery.blink": ["s_mix_magery_13", 47429, 9107],
    "magery.blink:cast": ["s_mix_magery_13", 57131, 9923],
    "magery.force-wave": ["s_mix_magery_14", 0, 23125],
    "magery.force-wave:cast": ["s_mix_magery_14", 23720, 13341],
    "magery.chain-lightning": ["s_mix_magery_15", 0, 19228],
    "magery.chain-lightning:cast": ["s_mix_magery_15", 19823, 31091],
    "magery.chain-lightning:jump": ["s_mix_magery_15", 51509, 5491],
    "magery.mana-siphon": ["s_mix_magery_16", 0, 16626],
    "magery.mana-siphon:cast": ["s_mix_magery_16", 17221, 17640],
    "magery.unwrite": ["s_mix_magery_17", 0, 21191],
    "magery.unwrite:cast": ["s_mix_magery_17", 21786, 31091],
    "magery.crystal-shard": ["s_mix_magery_18", 0, 14994],
    "magery.crystal-shard:cast": ["s_mix_magery_18", 15589, 22050],
    "magery.meteor": ["s_mix_magery_19", 0, 32127],
    "magery.meteor:cast": ["s_mix_magery_19", 32722, 31091],
    "magery.meteor:fall": ["s_mix_magery_19", 64408, 13230],
    "magery.rewrite": ["s_mix_magery_20", 0, 19625],
    "magery.rewrite:cast": ["s_mix_magery_20", 20220, 29768],
    "archery.true-shot": ["s_mix_archery", 0, 5182],
    "archery.pinning-shot": ["s_mix_archery", 5777, 6836],
    "archery.bodkin": ["s_mix_archery", 13208, 6042],
    "archery.volley": ["s_mix_archery", 19845, 6851],
    "archery.broadhead": ["s_mix_archery", 27291, 7277],
    "archery.knee-shot": ["s_mix_archery", 35163, 5248],
    "archery.split-fletch": ["s_mix_archery", 41006, 7938],
    "archery.full-draw": ["s_mix_archery", 49539, 8578],
    "archery.gale-shot": ["s_mix_archery", 58712, 8159],
    "archery.far-shot": ["s_mix_archery_2", 0, 6395],
    "archery.siege-shot": ["s_mix_archery_2", 6990, 9306],
    "axes.split": ["s_mix_axes", 0, 16579],
    "axes.split:swipe": ["s_mix_axes", 17174, 5601],
    "axes.hook": ["s_mix_axes", 23370, 11466],
    "axes.axe-hurl": ["s_mix_axes", 35431, 10629],
    "axes.axe-hurl:throw": ["s_mix_axes", 46655, 7123],
    "axes.axe-hurl:pull": ["s_mix_axes", 54373, 8732],
    "axes.breach": ["s_mix_axes", 63700, 8732],
    "axes.whirlwind": ["s_mix_axes_2", 0, 15876],
    "axes.rift": ["s_mix_axes_2", 16471, 14090],
    "axes.hew": ["s_mix_axes_2", 31156, 10805],
    "axes.fell": ["s_mix_axes_2", 42556, 14487],
    "axes.overrun": ["s_mix_axes_2", 57638, 12415],
    "axes.sunder": ["s_mix_axes_3", 0, 16384],
    "maces.knock": ["s_mix_maces", 0, 6527],
    "maces.ring-out": ["s_mix_maces", 7122, 13451],
    "maces.crack": ["s_mix_maces", 21168, 10232],
    "maces.earthshock": ["s_mix_maces", 31995, 20264],
    "maces.set-guard": ["s_mix_maces", 52854, 9482],
    "maces.low-blow": ["s_mix_maces", 62931, 7056],
    "maces.battering-ram": ["s_mix_maces_2", 0, 13010],
    "maces.crush": ["s_mix_maces_2", 13605, 13429],
    "maces.aftershock": ["s_mix_maces_2", 27629, 11334],
    "maces.aftershock:echo": ["s_mix_maces_2", 39558, 15259],
    "maces.judgment": ["s_mix_maces_3", 0, 20176],
    "backstab": ["s_mix_theft", 0, 10805],
    "theft.quiet-step": ["s_mix_theft", 11400, 10430],
    "theft.pocket-sand": ["s_mix_theft", 22425, 10783],
    "theft.cut-and-run": ["s_mix_theft", 33803, 11885],
    "theft.false-footfall": ["s_mix_theft", 46283, 11048],
    "theft.hooked-blade": ["s_mix_theft", 57926, 9923]
  };
  const SAMPLES = {
    "s_door_open": 0.68195,
    "s_door_close": 0.640998,
    "s_swing": 0.223946,
    "s_thrust": 0.434603,
    "s_hit": 0.300091,
    "s_hurt": 0.335329,
    "s_bow": 0.311973,
    "s_miss": 0.468435,
    "s_coins": 0.67034,
    "s_cast_spark": 0.505986,
    "s_hit_spark": 0.427528,
    "s_cast_frost": 0.395102,
    "s_hit_frost": 0.473968,
    "s_cast_sun": 0.589252,
    "s_hit_sun": 0.414376,
    "s_cast_storm": 0.575873,
    "s_hit_storm": 0.641542,
    "s_cast_fire": 0.447029,
    "s_hit_fire": 0.987846,
    "s_cast_crystal": 0.295465,
    "s_hit_crystal": 0.409887,
    "s_cast_blizzard": 0.786667,
    "s_hit_blizzard": 0.781678,
    "s_cast_rewrite": 0.413696,
    "s_hit_rewrite": 0.28449,
    "s_smith": 0.415601,
    "s_alchemy": 0.32458,
    "s_craft_fail": 0.410113,
    "s_fish_cast": 1.141633,
    "s_fish_catch": 0.693061,
    "s_fish_empty": 0.588707,
    "s_creature_bird": 0.594558,
    "s_creature_small": 0.465533,
    "s_creature_beast": 0.862358,
    "s_creature_dragon": 1.25746,
    "s_creature_spirit": 1.13551,
    "s_creature_stone": 0.85356,
    "s_creature_insect": 0.223356,
    "s_creature_wet": 0.360771,
    "s_ambient_stream": 3.5,
    "s_ambient_river": 3.75,
    "s_ambient_ocean": 8.5,
    "s_ambient_market": 10,
    "s_ambient_hearth": 3.435964,
    "s_ambient_cave": 3.734875,
    "s_ambient_drip": 0.638413,
    "s_ambient_draft": 2.456009,
    "s_heal": 0.883583,
    "s_grade_correct": 0.425034,
    "s_grade_close": 0.190295,
    "s_grade_partial": 0.22458,
    "s_grade_wrong": 0.431927,
    "s_click": 0.109977,
    "s_reward": 0.666304,
    "s_step_stone_1": 0.185986,
    "s_step_stone_2": 0.185986,
    "s_step_stone_3": 0.185986,
    "s_step_stone_4": 0.185986,
    "s_step_wood_1": 0.185986,
    "s_step_wood_2": 0.185986,
    "s_step_wood_3": 0.185986,
    "s_step_wood_4": 0.185986,
    "s_step_soil_1": 0.185986,
    "s_step_soil_2": 0.185986,
    "s_step_soil_3": 0.16576,
    "s_step_soil_4": 0.185986,
    "s_step_snow_1": 0.225986,
    "s_step_snow_2": 0.225986,
    "s_step_snow_3": 0.197234,
    "s_step_snow_4": 0.225986,
    "s_step_sand_1": 0.296009,
    "s_step_sand_2": 0.296009,
    "s_step_sand_3": 0.296009,
    "s_step_sand_4": 0.296009,
    "s_call_b101": 0.423,
    "s_call_b102": 0.423,
    "s_call_b103": 0.291812,
    "s_call_b104": 0.423,
    "s_call_b201": 0.423,
    "s_call_b202": 0.423,
    "s_call_b203": 0.423,
    "s_call_b204": 0.38275,
    "s_call_b205": 0.226438,
    "s_call_b301": 0.352438,
    "s_call_b302": 0.423,
    "s_call_b303": 0.423,
    "s_call_b304": 0.423,
    "s_call_b401": 0.423,
    "s_call_b402": 0.423,
    "s_call_b403": 0.423,
    "s_call_b404": 0.423,
    "s_call_b501": 0.423,
    "s_call_b502": 0.423,
    "s_call_b503": 0.423,
    "s_call_b504": 0.423,
    "s_call_b601": 0.423,
    "s_call_b602": 0.423,
    "s_call_b603": 0.423,
    "s_call_b604": 0.423,
    "s_call_b701": 0.423,
    "s_call_b702": 0.423,
    "s_call_b703": 0.335688,
    "s_call_b704": 0.423,
    "s_call_b801": 0.423,
    "s_call_b802": 0.423,
    "s_call_b803": 0.423,
    "s_call_b804": 0.170063,
    "s_call_a1": 0.423,
    "s_call_a2": 0.327688,
    "s_call_a3": 0.423,
    "s_call_a4": 0.272937,
    "s_call_a5": 0.423,
    "s_call_a6": 0.423,
    "s_call_a7": 0.423,
    "s_call_a8": 0.423,
    "s_call_a09": 0.279187,
    "s_call_a10": 0.182562,
    "s_call_a11": 0.423,
    "s_call_a12": 0.423,
    "s_call_a13": 0.423,
    "s_call_a14": 0.423,
    "s_call_a15": 0.423,
    "s_call_a16": 0.39725,
    "s_call_a17": 0.423,
    "s_call_a18": 0.423,
    "s_call_a19": 0.423,
    "s_call_a20": 0.423,
    "s_call_a21": 0.423,
    "s_call_a22": 0.423,
    "s_call_a23": 0.423,
    "s_call_a24": 0.423,
    "s_call_a25": 0.423,
    "s_call_a26": 0.421438,
    "s_call_a27": 0.423,
    "s_call_a28": 0.423,
    "s_call_a29": 0.423,
    "s_call_a30": 0.423,
    "s_call_a31": 0.423,
    "s_call_a32": 0.423,
    "s_call_a33": 0.305312,
    "s_call_a35": 0.423,
    "s_call_a36": 0.406,
    "s_call_a37": 0.423,
    "s_call_a38": 0.423,
    "s_call_a39": 0.423,
    "s_call_a40": 0.248375,
    "s_call_l01": 0.423,
    "s_call_l02": 0.18825,
    "s_call_l03": 0.423,
    "s_call_l04": 0.282187,
    "s_call_l05": 0.423,
    "s_call_l06": 0.191812,
    "s_call_l07": 0.423,
    "s_call_l08": 0.423,
    "s_call_l09": 0.185812,
    "s_call_l10": 0.423,
    "s_call_l11": 0.423,
    "s_call_l12": 0.423,
    "s_call_l13": 0.423,
    "s_call_l14": 0.423,
    "s_call_l15": 0.423,
    "s_call_l16": 0.17075,
    "s_call_l17": 0.423,
    "s_call_l18": 0.423,
    "s_call_l19": 0.423,
    "s_call_l20": 0.423,
    "s_call_l21": 0.423,
    "s_call_l22": 0.423,
    "s_call_l23": 0.423,
    "s_call_l24": 0.423,
    "s_call_l25": 0.423,
    "s_call_l26": 0.136625,
    "s_call_l27": 0.423,
    "s_call_l28": 0.423,
    "s_call_l29": 0.423,
    "s_call_l30": 0.423,
    "s_call_l31": 0.423,
    "s_call_l32": 0.423,
    "s_call_k1": 0.423,
    "s_call_k2": 0.2025,
    "s_call_k3": 0.396125,
    "s_call_k4": 0.423,
    "s_call_k5": 0.423,
    "s_call_k6": 0.423,
    "s_call_k7": 0.423,
    "s_call_k8": 0.423,
    "s_call_boss1": 0.423,
    "s_call_boss2": 0.423,
    "s_call_boss3": 0.423,
    "s_call_boss4": 0.423,
    "s_call_boss5": 0.423,
    "s_call_boss6": 0.271562,
    "s_call_boss7": 0.423,
    "s_call_boss8": 0.184125,
    "s_wound_rodent": 0.14175,
    "s_fall_rodent": 0.17925,
    "s_wound_bird": 0.276,
    "s_fall_bird": 0.29975,
    "s_wound_shell": 0.167687,
    "s_fall_shell": 0.546,
    "s_wound_imp": 0.2455,
    "s_fall_imp": 0.546,
    "s_wound_goblin": 0.276,
    "s_fall_goblin": 0.546,
    "s_wound_ooze": 0.136313,
    "s_fall_ooze": 0.546,
    "s_wound_wing": 0.25875,
    "s_fall_wing": 0.546,
    "s_wound_frog": 0.235563,
    "s_fall_frog": 0.546,
    "s_wound_ghost": 0.276,
    "s_fall_ghost": 0.546,
    "s_wound_fighter": 0.276,
    "s_fall_fighter": 0.546,
    "s_wound_canine": 0.257312,
    "s_fall_canine": 0.546,
    "s_wound_rock": 0.144687,
    "s_fall_rock": 0.390437,
    "s_wound_ghoul": 0.206187,
    "s_fall_ghoul": 0.546,
    "s_wound_ice": 0.127188,
    "s_fall_ice": 0.118875,
    "s_wound_paper": 0.276,
    "s_fall_paper": 0.546,
    "s_wound_rabbit": 0.169437,
    "s_fall_rabbit": 0.546,
    "s_wound_deer": 0.276,
    "s_fall_deer": 0.546,
    "s_wound_boar": 0.276,
    "s_fall_boar": 0.546,
    "s_wound_goat": 0.098937,
    "s_fall_goat": 0.546,
    "s_wound_seal": 0.276,
    "s_fall_seal": 0.546,
    "s_wound_cat": 0.225562,
    "s_fall_cat": 0.546,
    "s_wound_reptile": 0.276,
    "s_fall_reptile": 0.546,
    "s_wound_giant": 0.276,
    "s_fall_giant": 0.546,
    "s_wound_dragon": 0.276,
    "s_fall_dragon": 0.546,
    "s_wound_bone": 0.1985,
    "s_fall_bone": 0.412125,
    "s_wound_metal": 0.121875,
    "s_fall_metal": 0.546,
    "s_hoof_stone_1": 0.155,
    "s_hoof_stone_2": 0.157,
    "s_hoof_wood_1": 0.148,
    "s_hoof_wood_2": 0.153,
    "s_hoof_soil_1": 0.157,
    "s_hoof_soil_2": 0.159,
    "s_hoof_grass_1": 0.155,
    "s_hoof_grass_2": 0.162,
    "s_hoof_snow_1": 0.16,
    "s_hoof_snow_2": 0.143,
    "s_hoof_sand_1": 0.135,
    "s_hoof_sand_2": 0.141,
    "s_far_0": 1.386,
    "s_far_1": 1.386,
    "s_far_2": 1.386,
    "s_far_3": 1.386,
    "s_far_4": 1.386,
    "s_far_5": 1.386,
    "s_far_6": 1.386,
    "s_far_7": 1.386,
    "s_call_s1": 0.423,
    "s_call_s2": 0.423,
    "s_call_s3": 0.39775,
    "s_call_s4": 0.423,
    "s_call_s5": 0.423,
    "s_call_s6": 0.423,
    "s_call_s7": 0.423,
    "s_call_s8": 0.423,
    "s_call_d11": 0.423,
    "s_call_d12": 0.258625,
    "s_call_d21": 0.423,
    "s_call_d22": 0.336187,
    "s_call_d31": 0.423,
    "s_call_d32": 0.423,
    "s_call_d41": 0.423,
    "s_call_d42": 0.423,
    "s_call_d51": 0.263125,
    "s_call_d52": 0.423,
    "s_call_d61": 0.423,
    "s_call_d62": 0.423,
    "s_call_d71": 0.423,
    "s_call_d72": 0.423,
    "s_call_d81": 0.423,
    "s_call_d82": 0.41475,
    "s_call_croc": 0.423,
    "s_call_mammoth": 0.423,
    "s_call_eel": 0.364187,
    "s_call_leviathan": 0.423,
    "s_chip_one": 0.160998,
    "s_chip_few": 0.221451,
    "s_chip_stack": 0.785986,
    "s_mix_contact": 1.896054,
    "s_mix_basic": 2.957642,
    "s_mix_table": 0.418005,
    "s_mix_support": 2.615964,
    "s_mix_swords": 2.890431,
    "s_mix_swords_2": 3.137052,
    "s_mix_fencing": 3.106032,
    "s_mix_fencing_2": 2.097007,
    "s_mix_magery": 2.143991,
    "s_mix_magery_2": 1.346984,
    "s_mix_magery_3": 2.514331,
    "s_mix_magery_4": 1.76,
    "s_mix_magery_5": 3.002993,
    "s_mix_magery_6": 1.995692,
    "s_mix_magery_7": 2.885397,
    "s_mix_magery_8": 1.7,
    "s_mix_magery_9": 2.163991,
    "s_mix_magery_10": 3.153968,
    "s_mix_magery_11": 1.456009,
    "s_mix_magery_12": 2.261995,
    "s_mix_magery_13": 3.067982,
    "s_mix_magery_14": 1.707755,
    "s_mix_magery_15": 2.612018,
    "s_mix_magery_16": 1.607982,
    "s_mix_magery_17": 2.425034,
    "s_mix_magery_18": 1.733968,
    "s_mix_magery_19": 3.547982,
    "s_mix_magery_20": 2.294014,
    "s_mix_archery": 3.059683,
    "s_mix_archery_2": 0.766032,
    "s_mix_axes": 3.311882,
    "s_mix_axes_2": 3.203991,
    "s_mix_axes_3": 0.770023,
    "s_mix_maces": 3.200998,
    "s_mix_maces_2": 2.513016,
    "s_mix_maces_3": 0.941995,
    "s_mix_theft": 3.104036,
    "s_mix_latch": 0.348073
  };
  const TOWN_MU = ['m_tallyport', 'm_brackwater', 'm_haverly', 'm_four_fords', 'm_cinderwick', 'm_kell', 'm_highwatch', 'm_aldermoot'];
  const DUN_MU = ['m_bilge', 'm_sunken_sluice', 'm_barrows', 'm_tanglewarren', 'm_slagdeep', 'm_crystal', 'm_ice', 'm_stacks'];
  const WILD_MU = ['m_wild_coast', 'm_wild_fields', 'm_wild_stone', 'm_wild_north'];
  const areaOf = new Map();
  for (const town of TOWN_MU) for (const suffix of ['', '_day', '_night']) areaOf.set(town + suffix, town);
  for (const wild of WILD_MU) for (const suffix of ['', '_spring', '_autumn', '_winter']) areaOf.set(wild + suffix, wild);
  const isCue = id => id === 'm_victory' || id === 'm_death';
  const VENUE_MU = { tavern: 'm_tavern', dojo: 'm_dojo', cards: 'm_cards' };
  function trackFor(s) {
    if (!s) return null;
    if (s.title) return 'm_title';
    if (s.fight && s.boss) return 'm_examiner';
    if (s.dun) return DUN_MU[s.dun - 1] || null;
    if (!(s.region >= 1 && s.region <= 8)) return null;
    if (VENUE_MU[s.venue]) return VENUE_MU[s.venue];
    if (s.town === false) {
      const wild = WILD_MU[Math.floor((s.region - 1) / 2)];
      return ['spring', 'autumn', 'winter'].includes(s.season) ? wild + '_' + s.season : wild;
    }
    const late = s.phase === 'night' || s.phase === 'dusk';
    return TOWN_MU[s.region - 1] + (late ? '_night' : s.phase === 'day' && s.minuteOfDay >= 660 ? '_day' : '');
  }
  const DEFAULT_VOLUME = { mu: 45, fx: 70 };
  const XFADE = 1.6, AREA_SETTLE = 5, CACHE = 2, PREF = 'brasswake.sound';
  let ctx = null, master = null, limiter = null, muBus = null, fxBus = null, noiseBuf = null, src = () => null, timer = 0;
  const percent = (value, fallback) => Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : fallback;
  let saved = null;
  try { saved = JSON.parse((typeof PracticeBoot==='undefined' ? localStorage : PracticeBoot.storage).getItem(PREF) || 'null'); } catch (e) { }
  const pref = {
    mu: saved?.mu === 0 || saved?.mu === false ? 0 : 1,
    fx: saved?.fx === 0 || saved?.fx === false ? 0 : 1,
    muVolume: percent(saved?.muVolume, DEFAULT_VOLUME.mu),
    fxVolume: percent(saved?.fxVolume, DEFAULT_VOLUME.fx)
  };
  const level = channel => pref[channel] ? pref[channel + 'Volume'] / 100 : 0;
  let report = () => {}, activatedEntry = () => {};
  function protect(fn) {
    return (...args) => {
      try { return fn(...args); }
      catch { report('audio'); }
    };
  }
  const savePref = () => { try { (typeof PracticeBoot==='undefined' ? localStorage : PracticeBoot.storage).setItem(PREF, JSON.stringify(pref)); } catch (e) { } };
  const buf = {}, order = [], retry = {}, pos = {};
  const musicLoads = new Map(), MUSIC_LOAD_LIMIT = 2;
  let cur = null, want = null, pending = null, cueId = null, cueDeadline = 0;
  let titleBytes = null, entryAudio = null;
  let surface = null, candidate = null;
  // An arrival can rearm only after a real departure. A timer alone never restarts music.
  const REVISIT = 20 * 60, visits = new Map();
  let place = null;
  function arrival(id) {
    const key = areaOf.get(id) || id;
    const now = ctx.currentTime;
    if (place !== key) {
      if (place) visits.get(place).left = now;
      place = key;
      const prior = visits.get(key);
      if (!prior || now - prior.left >= REVISIT) {
        delete pos[id];
        visits.set(key, { id, finished: false });
      }
    }
    const visit = visits.get(key);
    return visit.finished ? null : visit.id;
  }

  const available = () => window.AudioContext || window.webkitAudioContext;
  function makeCtx() {
    if (ctx?.state === 'closed') {
      cur = null;
      silenceEffects();
      ctx = master = limiter = muBus = fxBus = null;
      for (const id of Object.keys(retry)) delete retry[id];
      for (const id of Object.keys(fxRetry)) delete fxRetry[id];
      for (const key of Object.keys(recent)) delete recent[key];
    }
    if (ctx) return ctx;
    const AC = available(); if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    master = ctx.createGain();
    limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = -8; limiter.knee.value = 12; limiter.ratio.value = 6; limiter.attack.value = .003; limiter.release.value = .12;
    master.connect(limiter); limiter.connect(ctx.destination);
    muBus = ctx.createGain(); muBus.gain.value = level('mu'); muBus.connect(master);
    fxBus = ctx.createGain(); fxBus.gain.value = level('fx'); fxBus.connect(master);
    const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, n);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const created = ctx;
    created.onstatechange = () => {
      if (created !== ctx || document.hidden) return;
      if (created.state === 'interrupted') unlock();
      else if (created.state === 'running') { activatedEntry(); tick(); }
    };
    return ctx;
  }
  const leavesDocument = target => target?.closest?.('[data-document-navigation]') ||
    target?.closest?.('[data-menu-action="session.crashTesting"]');
  let unlockFailures = 0;
  const soundFailures = new Map();
  function failedSample(id) {
    soundFailures.set(id, Math.min(2, (soundFailures.get(id) || 0) + 1));
  }
  function warning() {
    if (!level('mu') && !level('fx')) return '';
    if (!available()) return 'This browser does not support sound.';
    if (unlockFailures >= 2 && ctx?.state !== 'running') return 'Audio unavailable. Tap to retry.';
    if (ctx?.state !== 'running') return '';
    if (level('mu') && want && soundFailures.get(want) >= 2) return 'Music unavailable. Retrying…';
    if (level('fx') && ENTRY_EFFECTS.some(id => soundFailures.get(id) >= 2))
      return 'Some effects are unavailable.';
    return '';
  }
  const unlock = protect(event => {
    if (event?.target?.closest?.('#startup-back')) return;
    // Leave audio activation to the destination when this gesture navigates.
    if (leavesDocument(event?.target) && (event.type !== 'keydown' || event.key === 'Enter' || event.key === ' ')) return;
    const c = makeCtx();
    if (!c) { unlockFailures++; return; }
    // A click may immediately start building a world. Only prefetch the
    // optional actions if the player stays on the picker after that gesture.
    if (event?.isTrusted && !entryAudio && src()?.picker && !document.hidden && level('fx'))
      pickerWarmAt = performance.now() + 800;
    const activated = protect(() => {
      if (c !== ctx || document.hidden) return;
      if (c.state !== 'running') { unlockFailures++; return; }
      unlockFailures = 0;
      activatedEntry();
      tick(); pumpEffects(); warmEffects();
    });
    if (c.state === 'running') activated();
    else return c.resume().then(activated, () => { unlockFailures++; });
  });
  // Some browsers need a source started in the same gesture as resume().
  // One silent frame on this mixer unlocks it, never satisfying entry by itself.
  let activationSource = null;
  function clearActivation() {
    if (!activationSource) return;
    const node = activationSource;
    activationSource = node.onended = null;
    try { node.stop(); } catch {}
    node.disconnect();
  }
  const activateEntry = protect(() => {
    if (document.hidden || (!level('mu') && !level('fx')) || ctx?.state === 'running') return;
    clearActivation();
    unlock();
    if (!ctx || ctx.state === 'running') return;
    const node = activationSource = ctx.createBufferSource();
    try {
      node.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      node.connect(master);
      node.onended = () => { if (activationSource === node) clearActivation(); };
      node.start();
    } catch { clearActivation(); }
  });
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('touchend', event => {
    // A menu can replay a missing touch click on a later turn.
    if (event.target?.closest?.('[data-menu-action="session.play"],[data-menu-action="session.begin"],#startup-sound'))
      activateEntry();
    else unlock(event);
  }, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', protect(() => {
    if (!ctx) return;
    if (document.hidden) { silenceEffects(); tick(); ctx.suspend().catch(() => { }); }
    else unlock();
  }));
  if (window.addEventListener) {
    window.addEventListener('blur', () => { candidate = null; });
    const wake = () => { candidate = null; if (ctx && !document.hidden) unlock(); };
    window.addEventListener('focus', wake);
    window.addEventListener('pageshow', wake);
  }

  function trimCache() {
    while (order.length > CACHE) {
      const old = order.find(k => k !== want && (!cur || cur.id !== k));
      if (!old) break;
      order.splice(order.indexOf(old), 1); delete buf[old];
    }
  }
  function musicBytes(id, signal) {
    return fetch('art/mu/' + id + (isCue(id) ? '.wav' : '.mp3'), { signal, cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  }
  // Give a slow connection more time after the initial pair of attempts.
  // A stuck request must still release its slot.
  const decodeLimit = () => entryAudio?.retry ? 30000 : 8000;
  function decodeRequest(controller, bytes) {
    const timeout = setTimeout(() => controller.abort(), decodeLimit());
    const decoded = bytes.then(ab => {
      if (controller.signal.aborted) throw new Error('Audio request canceled');
      return new Promise((resolve, reject) => ctx.decodeAudioData(ab, resolve, reject));
    });
    const canceled = new Promise((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(new Error('Audio request canceled')), { once: true });
    });
    return Promise.race([decoded, canceled]).finally(() => clearTimeout(timeout));
  }
  function load(id) {
    const controller = new AbortController();
    const request = pending = { id, controller, expires:performance.now()+decodeLimit() }; musicLoads.set(id,request);
    const prepared = id === 'm_title' && titleBytes;
    const bytes = prepared ? prepared.then(data => data.slice(0)) : musicBytes(id, controller.signal);
    request.promise = decodeRequest(controller, bytes)
      .then(b => {
        /* One-shots play the whole buffer; rounded duration is not a loop boundary. */
        if (!(b.duration + (MUSIC[id].loop ? 0 : .05) >= MUSIC[id].b)) throw new Error('Music shorter than expected');
        soundFailures.delete(id);
        buf[id] = b; order.push(id); trimCache();
        if (prepared) titleBytes = null;
      })
      .catch(() => {
        // A gesture may be required before Web Audio can decode the track.
        if (controller.signal.aborted && request.entryCanceled) return;
        if (prepared && ctx.state !== 'running') return;
        if (prepared) titleBytes = null;
        failedSample(id);
        retry[id] = ctx.currentTime + 10;
        if (want === id && !(areaOf.has(id) && cur && cur.id === surface)) stopCur(XFADE);
      })
      .finally(() => { musicLoads.delete(id); if(pending===request)pending=null; tick(); });
    return request.promise;
  }
  function prepareTitle() {
    if (!available() || !level('mu') || buf.m_title) return;
    if (!titleBytes && !musicLoads.has('m_title')) {
      const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 8000);
      titleBytes = musicBytes('m_title', controller.signal).catch(error => {
        titleBytes = null;
        throw error;
      }).finally(() => clearTimeout(timeout));
    }
    return musicLoads.get('m_title')?.promise || (makeCtx() ? load('m_title') : titleBytes);
  }
  const where = c => {
    const m = MUSIC[c.id], t = c.off + ctx.currentTime - c.t0;
    if (!m.loop) return isCue(c.id) ? 0 : Math.min(t, m.b);
    return t < m.b ? t : m.a + (t - m.a) % (m.b - m.a);
  };
  function stopCur(fade) {
    if (!cur) return;
    const c = cur; cur = null; pos[c.id] = where(c);
    const t = ctx.currentTime; c.gain.gain.cancelScheduledValues(t);
    c.gain.gain.setValueAtTime(c.gain.gain.value, t); c.gain.gain.linearRampToValueAtTime(0, t + fade);
    try { c.node.stop(t + fade + .05); } catch (e) { }
  }
  function startTrack(id) {
    const b = buf[id], m = MUSIC[id]; if (!b || !m) return;
    const node = ctx.createBufferSource(); node.buffer = b; node.loop = m.loop !== false;
    node.loopStart = m.a; node.loopEnd = m.b;
    const g = ctx.createGain(); g.gain.value = 0; node.connect(g); g.connect(muBus);
    const off = id === 'm_examiner' || isCue(id) ? 0 : (pos[id] || 0);
    node.onended = () => {
      node.disconnect(); g.disconnect();
      if (!cur || cur.node !== node) return;
      cur = null;
      if (!node.loop) {
        if (isCue(id)) cueId = null;
        else {
          const visit = visits.get(areaOf.get(id) || id);
          if (visit && visit.id === id) visit.finished = true;
          delete pos[id];
        }
        tick();
      }
    };
    const t = ctx.currentTime;
    try {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(m.v, t + (isCue(id) ? .06 : XFADE));
      node.start(0, off);
    } catch (error) {
      node.onended = null;
      node.disconnect(); g.disconnect();
      throw error;
    }
    cur = { id, node, gain: g, t0: t, off };
    if (areaOf.has(id)) { surface = id; candidate = null; }
  }
  function settledSurface(id) {
    if (!surface || areaOf.get(surface) === areaOf.get(id)) { candidate = null; return surface || id; }
    const now = ctx.currentTime;
    if (!candidate || candidate.id !== id) candidate = { id, since: now };
    // Keep the last audible area until its replacement both settles and loads.
    return now - candidate.since >= AREA_SETTLE ? id : surface;
  }
  const tick = protect(updateMusic);
  function updateMusic() {
    if (!ctx) return;
    updateEffectContext();
    if (pickerWarmAt != null) {
      if (entryAudio || !src()?.picker || document.hidden || !level('fx')) pickerWarmAt = null;
      else if (ctx.state === 'running' && performance.now() >= pickerWarmAt) {
        pickerWarmAt = null;
        warmEffects(true);
      }
    }
    if (!level('mu') || document.hidden) { want = cueId = surface = candidate = null; stopCur(.15); return; }
    if (entryAudio || ctx.state !== 'running') { candidate = null; return; }
    let s = null; try { s = src(); } catch (e) { }
    const base = trackFor(s);
    const bossFight = s?.fight && s.boss;
    if (cueId && ((s && (s.title || bossFight)) || ((!cur || cur.id !== cueId) && ctx.currentTime > cueDeadline))) cueId = null;
    if (cueId || !areaOf.has(base)) candidate = null;
    if (s?.title && place) {
      place = null;
      visits.clear();
      for (const key of Object.keys(pos)) delete pos[key];
    }
    if (!s || s.title || s.dun || s.venue || !base) surface = null;
    const route = cueId || (areaOf.has(base) ? settledSurface(base) : base);
    const id = route && !MUSIC[route].loop && !isCue(route) ? arrival(route) : route;
    if (!id && route !== surface && areaOf.has(route)) { surface = route; candidate = null; }
    want = id;
    if (cur && cur.id === id) { if (areaOf.has(id)) surface = id; return; }
    if (!id) { stopCur(XFADE); return; }
    if (buf[id]) {
      stopCur(isCue(id) || id === 'm_examiner' ? .3 : XFADE);
      startTrack(id); trimCache();
    } else if (!(retry[id] > ctx.currentTime)) {
      // Preserve a healthy surface fetch when combat/cues take priority.
      // One extra bounded slot keeps the new theme responsive without native
      // request cancellation; late completion cannot clear the priority load.
      if(musicLoads.has(id))pending=musicLoads.get(id);
      else if(musicLoads.size<MUSIC_LOAD_LIMIT&&(!pending||cueId||bossFight))load(id);
    }
  }
  function cue(id) {
    if (!ctx || ctx.state !== 'running' || !level('mu') || document.hidden) return false;
    let active = null; try { active = src(); } catch (e) { }
    if (!trackFor(active)) return false;
    cueId = id; cueDeadline = ctx.currentTime + 4;
    return true;
  }

  /* ---------- generated effects: bounded loads/cache/voices ---------- */
  const FX_CACHE = 24, FX_BYTES = 4 * 1024 * 1024, FX_LOADS = 2, FX_QUEUE = 16, FX_VOICES = 12;
  const FIRST_ACTION_MS = 3000;
  let firstActionUntil = 0;
  let pickerWarmAt = null, warmingPicker = false;
  const fxBuffers = new Map(), fxLoads = new Map(), fxQueue = [], fxRetry = {}, fxVoices = new Set(), synthVoices = new Set();
  let fxBytes = 0, fxWarmed = false, effectContext = '', effectSerial = 0, lastSample = null;
  const fxVariants = {};
  const PACKED_EFFECT_NAMES = { craftFail: 's_craft_fail',
    fishCast: 's_fish_cast', fishCatch: 's_fish_catch', fishEmpty: 's_fish_empty' };
  const STEP_GAIN = { grass: .025, earth: .1, soil: .1, sand: .07, snow: .09, wood: .18, stone: .25 };
  const stepGain = surface => (STEP_GAIN[surface] ?? STEP_GAIN.earth) * 1.2;
  function sampleFor(name, detail) {
    if (name === 'pokerChips' || name === 'pokerCheck') return FOLEY[name][0];
    if (name === 'win' || name === 'death') return name === 'win' ? 'm_victory' : 'm_death';
    if (name === 'hoof') {
      const ground = detail?.surface ?? detail;
      const surface = ['wood', 'stone', 'grass', 'snow', 'sand'].includes(ground) ? ground : 'soil';
      const key = 's_hoof_' + surface + '_';
      fxVariants[key] = fxVariants[key] === 1 ? 2 : 1;
      return key + fxVariants[key];
    }
    if (name === 'wound' || name === 'fall') return 's_' + name + '_' + detail;
    if ((name === 'creature' || name === 'animal') && SAMPLES['s_call_' + detail]) return 's_call_' + detail;
    if (name === 'step') {
      const material = ['wood', 'stone', 'sand', 'snow'].includes(detail) ? detail : 'soil';
      const prior = fxVariants[material] || 0;
      const next = (prior + 1 + (Math.random() * 3 | 0)) % 4;
      fxVariants[material] = next;
      return 's_step_' + material + '_' + (next + 1);
    }
    if (name === 'door') return detail === 'closing' ? 's_door_close' : 's_door_open';
    if (name === 'cast' || name === 'spellHit') return 's_' + (name === 'cast' ? 'cast_' : 'hit_') + ((detail && detail.id) || 'spark');
    if (name === 'creature') return detail === 'bow' || detail === 'swing' ? 's_' + detail : 's_creature_' + (detail || 'beast');
    if (name === 'ambient') return 's_ambient_' + detail;
    if (['correct', 'close', 'partial', 'wrong'].includes(name)) return 's_grade_' + name;
    return Object.hasOwn(PACKED_EFFECT_NAMES, name) ? PACKED_EFFECT_NAMES[name] : 's_' + name;
  }
  const sampleDuration = id => SAMPLES[id] || (isCue(id) ? MUSIC[id].b : FieldClips[id]);
  function trimEffects() {
    // Nearby voices can fill the cache on the first frame. Evict older
    // background sounds first while entering and just after the cover closes.
    const protectedIds = entryAudio ? ENTRY_EFFECTS : (performance.now() < firstActionUntil ? FIRST_ACTIONS : null);
    while (fxBuffers.size > FX_CACHE || fxBytes > FX_BYTES) {
      let id = fxBuffers.keys().next().value;
      // Fall back to the oldest buffer if the protected set alone exceeds a cap.
      // Once loaded, keep the two short latch contacts together within both
      // cache limits. The arrival plan always takes precedence.
      if (protectedIds || recentBanks.size || fxBuffers.has('s_mix_latch')) {
        const now=performance.now();
        for (const key of fxBuffers.keys()) {
          if ((entryAudio || key!=='s_mix_latch') && !protectedIds?.includes(key) && !(recentBanks.get(key)>now)) { id = key; break; }
        }
      }
      const b = fxBuffers.get(id);
      fxBytes -= b.length * b.numberOfChannels * 4; fxBuffers.delete(id);
    }
  }
  function pumpEffects() {
    if (warmingPicker && !entryAudio && !src()?.picker) {
      // Leave in-flight requests alone. The new scene owns its own queue.
      fxQueue.length = 0;
      warmingPicker = fxWarmed = false;
    }
    if (!ctx || (ctx.state !== 'running' && !entryAudio) || !level('fx') || document.hidden) return;
    while (fxLoads.size < FX_LOADS && fxQueue.length) {
      const id = fxQueue.shift();
      if (fxBuffers.has(id) || fxLoads.has(id) || fxRetry[id] > ctx.currentTime) continue;
      const controller = new AbortController(), request = { controller, canceled: false, expires:performance.now()+decodeLimit(),
        picker: warmingPicker || !!src()?.picker };
      fxLoads.set(id, request);
      const url = MUSIC[id] ? 'art/mu/' + id + '.wav' : EffectFiles.path(id);
      const bytes = fetch(url, { signal: controller.signal, cache: 'no-cache' })
        .then(r => EffectFiles.bytes(id, r));
      request.settled = decodeRequest(controller, bytes)
        .then(b => {
          if (request.canceled) return;
          // MP3 decoders may retain encoder padding. Loop handles sit outside the period.
          const period = id.startsWith('field_') && FieldClips[id];
          const expected = period && !/_\d+$/.test(id) ? period + .6 : sampleDuration(id);
          const delta = b.duration - expected;
          if (!(b.duration > 0 && delta > -.003 && delta < (period ? .12 : .003) &&
              b.length * b.numberOfChannels * 4 <= FX_BYTES)) throw new Error('Invalid effect buffer');
          soundFailures.delete(id);
          // Keep the specific arrival loops until their nodes can take ownership.
          // Weather and coastline together can exceed the rolling cache.
          if (entryAudio?.beds.has(id)) entryAudio.beds.set(id, b);
          fxBuffers.set(id, b); fxBytes += b.length * b.numberOfChannels * 4; trimEffects();
        })
        .catch(() => {
          if (request.canceled) return;
          if (controller.signal.aborted && entryAudio?.effects.includes(id)) entryAudio.stalled = true;
          if (ENTRY_EFFECTS.includes(id)) failedSample(id);
          fxRetry[id] = ctx.currentTime + 10;
        })
        .finally(() => { fxLoads.delete(id); pumpEffects(); });
    }
  }
  function loadEffect(id, priority) {
    if (!sampleDuration(id) || typeof fetch !== 'function' || typeof AbortController !== 'function' || fxBuffers.has(id) || fxLoads.has(id) || fxQueue.includes(id) || fxRetry[id] > ctx.currentTime) return;
    if (fxQueue.length >= FX_QUEUE) { if (!priority) return; fxQueue.pop(); }
    // An uncached ambient sound is for the next interval. Let the opening
    // warmup finish first so its burst cannot immediately evict that sample.
    if (priority && !(id.startsWith('s_ambient_') && performance.now() < firstActionUntil))
      fxQueue.unshift(id);
    else fxQueue.push(id);
    pumpEffects();
  }
  // Warm only nearby actors. A completed fetch must never replay a stale hit.
  function primeVoice(id, family) {
    if (entryAudio || !ctx || ctx.state !== 'running' || document.hidden || !level('fx')) return;
    loadEffect('s_call_' + id, false);
    if (family) {
      loadEffect('s_wound_' + family, false);
      loadEffect('s_fall_' + family, false);
    }
    return fxBuffers.has('s_call_' + id);
  }
  function warmEffects(idlePicker = false) {
    if (entryAudio || fxWarmed || !ctx || ctx.state !== 'running' || !level('fx') || document.hidden) return;
    // A delayed audio unlock can arrive after the picker drained its requests.
    // Leave the click to prepareEntry once the world is built.
    if (src()?.entering) return;
    // World construction can outlast the network deadline. Only prewarm
    // field effects on the picker when playing from the offline copy.
    if (src()?.title && !(idlePicker && typeof navigator !== 'undefined' && navigator.onLine === false)) { loadEffect('s_click', false); return; }
    warmingPicker = idlePicker;
    fxWarmed = true;
    // World construction can consume the whole decode deadline. Start the
    // latch only when field controls can be used, including a delayed unmute.
    if (!idlePicker && !src()?.picker && !src()?.title) {
      loadEffect('s_mix_latch', true);
      prepareFoley('hit');
      prepareFoley('basic.archery');
      prepareFoley('recover');
    }
    ['s_click', 's_door_open', 's_door_close', 's_step_stone_1', 's_step_wood_1', 's_step_soil_1', 's_swing', 's_thrust', 's_hit', 's_hurt', 's_miss',
      's_fish_cast', 's_fish_catch', 's_fish_empty'].forEach(id => loadEffect(id, false));
  }
  async function finishPickerWarmup(painted) {
    pickerWarmAt = null;
    if (warmingPicker) {
      fxQueue.length = 0;
      warmingPicker = fxWarmed = false;
    }
    // Include the activating click even if it starts as the picker closes.
    // In-flight work drains independently of terrain preparation.
    await painted;
    const active = [...fxLoads.values()].filter(request => request.picker || request === fxLoads.get('s_click'));
    if (active.length) return Promise.all(active.map(request => request.settled));
  }
  const FIRST_ACTIONS = [
    's_click', 's_door_open', 's_swing', 's_hit',
    ...['stone', 'wood', 'soil', 'snow', 'sand'].map(surface => 's_step_' + surface + '_1'),
    ...['stone', 'wood', 'soil', 'snow', 'sand', 'grass'].map(surface => 's_hoof_' + surface + '_1'),
    's_door_close'
  ];
  // Include the rest of the ordinary warmEffects list in entry, then let the
  // cache reclaim those slots for nearby creatures and subsequent actions.
  const ENTRY_EFFECTS = [...FIRST_ACTIONS, 's_thrust', 's_hurt', 's_bow', 's_miss',
    's_fish_cast', 's_fish_catch', 's_fish_empty'];
  function cancelEntryAudio() {
    clearActivation();
    firstActionUntil = 0;
    if (!entryAudio) return;
    const { track, effects } = entryAudio;
    entryAudio = null;
    for (const id of effects) {
      const index = fxQueue.indexOf(id);
      if (index !== -1) fxQueue.splice(index, 1);
      const request = fxLoads.get(id);
      if (request) { request.canceled = true; request.controller.abort(); }
    }
    const request = musicLoads.get(track);
    if (request) { request.entryCanceled = true; request.controller.abort(); }
  }
  // Only the current location and the first actions are part of the gate.
  // Loop buffers may already have left the rolling cache.
  function entryIssue() {
    const request = entryAudio;
    if (!level('mu') && !level('fx')) return null;
    if (request && !request.track && !level('fx')) return null;
    if (!available()) return 'unsupported';
    if (!request || !ctx) return 'missing';
    if (level('mu') && request.track && !buf[request.track]) return 'missing';
    if (level('fx') && request.effects.some(id => !fxBuffers.has(id) && !request.beds.get(id))) return 'missing';
    return ctx.state === 'running' && !document.hidden ? null : 'activation';
  }
  async function prepareArrival(context, ambience, retrying=false) {
    for (let attempt=0; attempt<2; attempt++) {
      const pending = prepareEntry(context, ambience, retrying);
      const owner = entryAudio;
      // Each fetch/decode has its own stall guard. The two effect slots can
      // make steady progress for much longer than a single recording.
      await pending;
      if (owner !== entryAudio) return 'canceled';
      const issue = entryIssue();
      if (issue !== 'missing' || document.hidden) return issue;
    }
    return 'missing';
  }
  function finishEntry(ambience) {
    clearActivation();
    const beds = entryAudio?.beds;
    entryAudio = null;
    if (ctx?.state !== 'running') fxQueue.length = 0;
    if (level('fx') && !document.hidden && ctx?.state === 'running')
      firstActionUntil = performance.now() + FIRST_ACTION_MS;
    surface = candidate = null;
    tick();
    // Only the live destination can start a loop. A delayed user activation
    // falls through to the regular scene observations and gesture handler.
    if (beds?.size && level('fx') && !document.hidden && ctx?.state === 'running') {
      const state = src(), mix = ambience?.();
      if (mix?.crowd && townCrowd(state)) mixCrowd(mix.crowd, beds);
      if (mix && waterAllowed(state)) {
        mixWater(mix.water, beds);
        if (mix.field) mixField(mix.field, beds);
      }
    }
    warmEffects();
  }
  function arrivalPlan(context, ambience) {
    const base = trackFor(context);
    const key = areaOf.get(base) || base, prior = visits.get(key);
    const visit = prior && (key === place || ctx?.currentTime - prior.left < REVISIT) ? prior : null;
    const track = visit ? (visit.finished ? null : visit.id) : base;
    const enteringWorld = context && !context.title;
    const mix = enteringWorld && level('fx') && ambience?.();
    const beds = new Map();
    const include = id => beds.set(id, fxBuffers.get(id) || entryAudio?.beds.get(id));
    if (mix?.crowd && townCrowd(context)) include('s_ambient_market');
    if (mix && outdoorLocation(context)) {
      for (const kind of ['stream','river','ocean']) if (mix.water?.[kind]) include('s_ambient_' + kind);
      if (mix.field) Object.keys(FieldSound.weatherMix(mix.field)).forEach(include);
    }
    if (mix?.ambient) include('s_ambient_' + mix.ambient);
    const effects = enteringWorld ? [...ENTRY_EFFECTS, ...beds.keys()] : ['s_click'];
    return {track, effects, beds, mix};
  }
  // The picker still owns src() until the one-time character transition.
  // Validate the restored location and start its actual nodes before that
  // transition. A protected background tick cannot certify a successful start.
  function startArrival(context, ambience) {
    const issue = entryIssue();
    if (issue || !available() || (!level('mu') && !level('fx'))) return issue;
    const {track, beds, mix} = arrivalPlan(context, ambience);
    if ((level('mu') && track !== entryAudio.track) || [...beds.values()].some(b => !b)) return 'missing';
    const active = new Set(fxVoices), previous = cur;
    let failure;
    try {
      if (mix?.crowd && townCrowd(context)) {
        mixCrowd(mix.crowd, beds);
        if (!crowd) throw Error('Market audio did not start');
      }
      if (mix && outdoorLocation(context)) {
        mixWater(mix.water, beds);
        if (mix.field) mixField(mix.field, beds);
        for (const id of beds.keys()) if (id.startsWith('field_') && !weatherVoices.has(id))
          throw Error('Weather audio did not start');
        for (const kind of ['stream','river','ocean']) if (mix.water?.[kind] && !water.has(kind))
          throw Error('Water audio did not start');
      }
      if (level('mu') && track && cur?.id !== track) {
        stopCur(XFADE);
        startTrack(track);
      }
      failure = entryIssue();
    } catch {
      report('audio');
      failure = 'playback';
    }
    if (!failure) return null;
    // Starts can throw or the device can suspend in the middle of the mix.
    // Discard this attempt's nodes before a retry or return to the picker.
    for (const voice of [...fxVoices]) if (!active.has(voice)) stopVoice(voice, fxVoices);
    if (cur && cur !== previous) {
      const { node, gain } = cur;
      cur = node.onended = null;
      try { node.stop(); } catch {}
      node.disconnect(); gain.disconnect();
    }
    return failure;
  }
  async function prepareEntry(context, ambience, retrying=false) {
    pickerWarmAt = null;
    warmingPicker = false;
    firstActionUntil = 0;
    const request = entryAudio = arrivalPlan(context, ambience);
    request.retry = retrying;
    const {track, effects, beds} = request;
    if (!available() || (!level('mu') && !level('fx')) || !makeCtx() ||
        typeof fetch !== 'function' || typeof AbortController !== 'function') return;
    const started = performance.now();
    // Retry the entry's own sounds without inheriting a previous failure cooldown.
    if (track && level('mu')) {
      want = track;
      delete retry[track];
      const priorTrack = musicLoads.get(track);
      if (priorTrack && priorTrack.expires <= started) {
        priorTrack.entryCanceled = true;
        priorTrack.controller.abort();
      }
    }
    for (const id of effects) {
      delete fxRetry[id];
      // World preparation can block delivery of an old warmup's abort timer.
      // Retire only already-expired work before it can charge this entry a
      // cooldown. Its slot stays occupied until the normal finally runs.
      const priorLoad = fxLoads.get(id);
      if (priorLoad && priorLoad.expires <= started) {
        priorLoad.canceled = true;
        priorLoad.controller.abort();
      }
    }
    // Existing foreground work keeps its in-flight slots. Reserve queued slots for entry.
    fxQueue.length = 0;
    fxWarmed = false;
    // Await decode (not merely fetch) while the scene warms. The existing
    // request limits still apply. Each freed slot admits the next sample.
    await Promise.all([prepareMusic(), prepareEffects()]);
    async function prepareMusic() {
      while (entryAudio === request && !document.hidden && track && level('mu') && !buf[track]) {
        const active = musicLoads.get(track);
        if (active && !active.entryCanceled) return active.promise;
        if (!active && musicLoads.size < MUSIC_LOAD_LIMIT) return load(track);
        await Promise.race([...musicLoads.values()].map(item => item.promise));
      }
    }
    async function prepareEffects() {
      const remaining = new Set(effects);
      while (entryAudio === request && !document.hidden && level('fx') && !request.stalled) {
        for (const id of remaining) {
          if (fxBuffers.has(id) || beds.get(id) || fxRetry[id] > ctx.currentTime) remaining.delete(id);
          else loadEffect(id, false);
        }
        if (!remaining.size || !fxLoads.size) break;
        await Promise.race([...fxLoads.values()].map(item => item.settled));
      }
    }
  }
  function stopVoice(voice, collection) {
    if (!collection.has(voice)) return;
    collection.delete(voice);
    voice.node.onended = null;
    try { voice.node.stop(); } catch (e) { }
    voice.disconnect();
  }
  function silenceEffects() {
    incident?.quiet();
    pickerWarmAt = null;
    warmingPicker = false;
    firstActionUntil = 0;
    fieldCalls?.(null);
    for (const v of [...fxVoices]) stopVoice(v, fxVoices);
    for (const v of [...synthVoices]) stopVoice(v, synthVoices);
    fxQueue.length = 0; fxWarmed = false;
    for (const r of fxLoads.values()) { r.canceled = true; r.controller.abort(); }
  }
  // The scene refreshes the distance mix every .75 seconds. Keep just one
  // market recording on the effects bus and release it if updates cease.
  let crowd = null;
  const townCrowd = s => s?.town && !s.title && !s.fight && !s.venue && !s.dun;
  function mixCrowd(amount, beds) {
    const now = ctx.currentTime;
    if (!crowd && amount > 0) {
      if (!playSample('s_ambient_market', 'crowd', null, beds)) return;
    }
    if (!crowd) return;
    if (amount > 0) crowd.last = now;
    if (crowd.amount === amount) return;
    crowd.amount = amount;
    crowd.gain.setTargetAtTime(amount * .24, now, .35);
    if (!amount) crowd.quiet = now;
  }
  // The scene sends fresh distances every .2 s. A finished download alone
  // must never start a loop after the player has left the bank.
  const water = new Map();
  const outdoorLocation = s => s && !s.entering && !s.title && !s.venue && !s.dun && !s.fight;
  const waterAllowed = s => !entryAudio && outdoorLocation(s);
  function mixWater(levels, beds) {
    const now = ctx.currentTime;
    for (const kind of ['stream', 'river', 'ocean']) {
      const amount = levels?.[kind] || 0;
      if (amount && !water.has(kind) && fxVoices.size < FX_VOICES) {
        const id = 's_ambient_' + kind;
        if (!fxBuffers.has(id) && !beds?.get(id)) { loadEffect(id, false); continue; }
        playSample(id, 'water', kind, beds);
      }
      const v = water.get(kind);
      if (!v) continue;
      if (amount) v.last = now;
      if (v.amount === amount) continue;
      v.amount = amount;
      v.gain.setTargetAtTime(amount * .3, now, .25);
      if (!amount) v.quiet = now;
    }
  }
  // Active nodes retain their buffers even after eviction. Never restart a loop
  // from a download callback. Only a fresh observation can request playback.
  const weatherVoices = new Map();
  let fieldCalls, fieldAt = -Infinity, bird = null, previewVoice, previewSerial=0;
  function stopPreview(){
    previewSerial++;
    if(previewVoice)stopVoice(previewVoice,fxVoices);
    previewVoice=null;
  }
  // The reader uses the same decoded recordings and effects level. It never
  // enters the field scheduler and a delayed load cannot outlive its page.
  function previewCall(id,failed){
    stopPreview();
    const token=previewSerial;
    let remaining=30;
    function play(){
      if(token!==previewSerial)return;
      if(!ctx||ctx.state!=='running'||document.hidden||!level('fx')||!FieldClips[id])
        return failed('Turn on sound effects to listen.');
      if(!fxBuffers.has(id)){
        if(remaining--<=0)return failed('This recording is unavailable.');
        loadEffect(id,true);
        setTimeout(play,100);
      }else if(fxVoices.size>=FX_VOICES-1||!playSample(id,'callPreview'))
        failed('Try again in a moment.');
    }
    play();
  }
  function mixField(s, beds) {
    const now = ctx.currentTime;
    if (s) fieldAt = now;
    const levels = s ? FieldSound.weatherMix(s) : {};
    for (const id of Object.keys(levels)) {
      if (weatherVoices.has(id) || weatherVoices.size >= 4 || fxVoices.size >= FX_VOICES-1) continue;
      if (!fxBuffers.has(id) && !beds?.get(id)) loadEffect(id, false);
      else playSample(id, 'weather', id, beds);
    }
    for (const [id,v] of weatherVoices) {
      const amount = levels[id] || 0;
      if (v.amount !== amount) {
        v.amount = amount;
        v.gain.setTargetAtTime(.25*amount, now, .32);
        if (!amount) v.quiet = now;
      }
      if (!amount && now-v.quiet>1.8) stopVoice(v, fxVoices);
    }
    if (!s) fieldCalls?.(null);
    else {
      fieldCalls ??= FieldSound.calls(FieldClips);
      fieldCalls(s,now,(id,point)=>{
        if (bird || fxVoices.size >= FX_VOICES-1) return false;
        if (!fxBuffers.has(id)) { loadEffect(id,false); return false; }
        return playSample(id,'bird',point);
      },id=>loadEffect(id,false));
    }
    if (bird) {
      const point = bird.point;
      const valid = FieldSound.valid(s,point);
      const dx = valid ? point.x-s.x : 0, dy = valid ? point.y-s.y : 0;
      const distance = valid ? FieldSound.falloff(Math.hypot(dx,dy)) : 0;
      const weight = cur ? .55 : 1;
      const weather = valid && ['cloudy','mist','snow','rain'].includes(s.weather.kind) ? .82 : 1;
      bird.gain.setTargetAtTime(point.level*distance*weight*weather, now, .10);
      bird.pan?.setTargetAtTime(Math.max(-.8,Math.min(.8,(dx-dy)/10)), now, .14);
      if (!distance) point.id = null;
      // Wait for an active voice after its scheduled onset. Loading, failed
      // starts, muting or losing the source before playback grant nothing.
      else if(point.session&&!point.session.heard&&now>point.at&&ctx.state==='running'&&
          !document.hidden&&level('fx')&&s.heard){
        point.session.heard=true;
        s.heard(point,s);
      }
    }
  }
  function updateEffectContext() {
    let s = null; try { s = src(); } catch (e) { }
    if (water.size) {
      if (!waterAllowed(s) || [...water.values()].every(v => ctx.currentTime - v.last > 1)) mixWater(null);
      for (const v of water.values()) if (!v.amount && ctx.currentTime - v.quiet > 2) stopVoice(v, fxVoices);
    }
    const key = s ? [s.title, s.fight, s.dun, s.region, s.town, s.venue].join(':') : '';
    if (crowd && (!townCrowd(s) || ctx.currentTime - crowd.last > 2)) mixCrowd(0);
    if (crowd && !crowd.amount && ctx.currentTime - crowd.quiet > 2.5) stopVoice(crowd, fxVoices);
    if (fieldCalls && (!waterAllowed(s) || ctx.currentTime-fieldAt > 1)) mixField(null);
    if (key !== effectContext) {
      effectContext = key;
      for (const v of [...fxVoices]) if (v.ambient) stopVoice(v, fxVoices);
    }
  }
  // Reuse the ordinary cache, limiter and voice budget. No late callbacks from a
  // decode are allowed to turn an interrupted cast or missed shot into a hit.
  const spellMix = {spark:'basic.magery', frost:'magery.ice-lance', sun:'magery.sunlance',
    storm:'magery.lightning-bolt', fire:'magery.fireball', crystal:'magery.crystal-shard',
    blizzard:'magery.blizzard', rewrite:'magery.rewrite', marsh:'magery.poison',
    grave:'magery.life-drain', web:'magery.entangle'};
  const recentBanks=new Map();
  function prepareFoley(key,priority=false) {
    // Roster rendering can lay out a hidden quickbar before the first gesture.
    // The ordinary effects pump cannot drain a suspended AudioContext.
    if (ctx?.state!=='running' || !level('fx') || document.hidden || !Object.hasOwn(FOLEY,key) || src()?.title) return;
    const id=FOLEY[key][0];
    if(priority){
      // Keep at most two newly usable actions through the weapon swap and recovery.
      recentBanks.delete(id);
      recentBanks.set(id,performance.now()+4200);
      if(recentBanks.size>2)recentBanks.delete(recentBanks.keys().next().value);
    }
    loadEffect(id,priority);
  }
  function stopCharge() {
    for (const v of fxVoices) if (v.charge) stopVoice(v,fxVoices);
  }
  function foley(key, options={}) {
    if (!ctx || ctx.state!=='running' || !level('fx') || document.hidden || !Object.hasOwn(FOLEY,key)) return false;
    // A floor pulse can damage several actors in the same simulation step.
    const pulse=key==='tick'||key==='magery.blizzard';
    if (pulse && recent[key]!=null && ctx.currentTime-recent[key]<.05) return true;
    if (options.charge) stopCharge();
    const [id,first,frames]=FOLEY[key];
    const rate=options.duration ? frames/22050/options.duration : options.rate || 1;
    const detail={first,frames,rate,amount:options.gain??1,charge:!!options.charge,delay:options.delay||0};
    if (playSample(id,'foley',detail)) {
      if(pulse)recent[key]=ctx.currentTime;
      return true;
    }
    if (options.fallback && options.fallback!==key)
      return foley(options.fallback,{gain:.78});
    return false;
  }
  function playSample(id, name, detail, beds) {
    let b = beds?.get(id) || fxBuffers.get(id) || buf[id];
    if (!b) loadEffect(id, true);
    if (!b && (name === 'step' || name === 'hoof')) {
      const prefix = id.slice(0, -1);
      const cached = [...fxBuffers.keys()].filter(k => k.startsWith(prefix));
      if (cached.length) { id = cached[Math.random() * cached.length | 0]; b = fxBuffers.get(id); }
    }
    if (!b) return false;
    if (fxBuffers.has(id)) { fxBuffers.delete(id); fxBuffers.set(id, b); }
    // Steal the oldest one-shot first. A sustained water loop may already
    // have left the LRU and must not refetch on every burst of action.
    while (fxVoices.size >= FX_VOICES) stopVoice([...fxVoices].find(v => !v.node.loop) || fxVoices.values().next().value, fxVoices);
    const node = ctx.createBufferSource(), gain = ctx.createGain(); node.buffer = b;
    const variable = ['step', 'hoof', 'swing', 'thrust', 'bow', 'hit', 'miss', 'creature', 'animal', 'wound', 'fall'].includes(name);
    if (node.playbackRate) node.playbackRate.value = name === 'hoof' ? .94 + Math.random() * .12 : variable ? .98 + Math.random() * .04 : 1;
    gain.gain.value = detail && detail.rare ? 1.1 : variable ? .94 + Math.random() * .12 : 1;
    if (name === 'foley') {
      node.playbackRate.value=detail.rate;
      gain.gain.value=detail.amount;
    }
    if (name === 'step') gain.gain.value *= stepGain(detail) * (detail === 'grass' ? 1.6 : 1.4);
    if (name === 'click' && detail === 'sql') gain.gain.value *= .22;
    let panner;
    if (name === 'hoof') {
      const ground = detail?.surface ?? detail;
      gain.gain.value *= ground === 'grass' ? .23 : ground === 'stone' || ground === 'wood' ? .49 : .32;
      if (detail?.surface) {
        gain.gain.value *= detail.gain;
        if (detail.pan != null && ctx.createStereoPanner) {
          panner = ctx.createStereoPanner();
          panner.pan.value = detail.pan;
        }
      }
    }
    if (name === 'animal') gain.gain.value *= .48;
    if (name === 'callPreview') gain.gain.value = .35;
    if (name === 'bird') {
      gain.gain.value = 0;
      if (ctx.createStereoPanner) panner = ctx.createStereoPanner();
    }
    node.connect(gain); gain.connect(panner || fxBus);
    if (panner) panner.connect(fxBus);
    const voice = { node, ambient: name === 'ambient' || name === 'animal', disconnect: () => { node.disconnect(); gain.disconnect(); panner?.disconnect(); } };
    if (name === 'foley') voice.charge=detail.charge;
    if (name === 'callPreview') {
      previewVoice=voice;
      const disconnect=voice.disconnect;
      voice.disconnect=()=>{if(previewVoice===voice)previewVoice=null;disconnect();};
    }
    if (name === 'bird') {
      bird = voice;
      voice.point = detail;
      voice.gain = gain.gain;
      voice.pan = panner?.pan;
      const disconnect = voice.disconnect;
      voice.disconnect = () => { if (bird === voice) bird = null; disconnect(); };
    }
    if (name === 'water' || name === 'weather') {
      const loops = name === 'water' ? water : weatherVoices;
      if (name === 'weather') {
        node.loopStart = .45;
        node.loopEnd = .45 + FieldClips[id];
      }
      node.loop = true;
      gain.gain.value = 0;
      voice.gain = gain.gain;
      const disconnect = voice.disconnect;
      voice.disconnect = () => { loops.delete(detail); disconnect(); };
      loops.set(detail, voice);
    }
    if (name === 'crowd') {
      node.loop = true;
      gain.gain.value = 0;
      voice.gain = gain.gain;
      const disconnect = voice.disconnect;
      voice.disconnect = () => { if (crowd === voice) crowd = null; disconnect(); };
      crowd = voice;
    }
    fxVoices.add(voice);
    node.onended = () => { fxVoices.delete(voice); voice.disconnect(); };
    try {
      if (name === 'weather') node.start(0, node.loopStart + Math.random()*FieldClips[id]);
      else if (name === 'crowd') node.start(0, Math.random()*b.duration);
      else if (name === 'bird') node.start(detail.at);
      else if (name === 'foley') node.start(ctx.currentTime+detail.delay,detail.first/22050,detail.frames/22050);
      else node.start();
    } catch (error) {
      stopVoice(voice, fxVoices);
      throw error;
    }
    lastSample = id; effectSerial++;
    return true;
  }
  function boundSynth(node, disconnect) {
    while (synthVoices.size >= 32) stopVoice(synthVoices.values().next().value, synthVoices);
    const voice = { node, disconnect }; synthVoices.add(voice);
    node.onended = () => { synthVoices.delete(voice); disconnect(); };
  }

  /* One disposable mono buffer (1.28 MB) for the first lesson. Noise through
     two one-pole filters gives the rubbing, air and wood different grains.
     The short, falling resonances below model the bodies the blows land on. */
  function renderIncident() {
    const rate = 16000, clip = ctx.createBuffer(1, 20 * rate, rate), data = clip.getChannelData(0);
    let seed = 512;
    const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
    function air(at, length, low, high, volume, crest = .01) {
      const first = Math.round(at * rate), n = Math.round(length * rate);
      const a = 1 - Math.exp(-Math.PI * 2 * low / rate), b = 1 - Math.exp(-Math.PI * 2 * high / rate);
      let slow = 0, fast = 0;
      for (let i = 0; i < n; i++) {
        const x = random() * 2 - 1, u = i / n;
        slow += a * (x - slow);
        fast += b * (x - fast);
        const env = u < crest ? u / crest : (1 - u) / (1 - crest);
        data[first + i] += (fast - slow) * volume * env * env;
      }
    }
    function knock(at, length, high, low, volume) {
      const first = Math.round(at * rate), n = Math.round(length * rate);
      const decay = Math.exp(-7 / n), step = Math.PI * 2 / rate;
      let phase = 0;
      for (let i = 0; i < n; i++) {
        const r = 1 - i / n;
        phase += step * (low + (high - low) * r * r * r * r);
        data[first + i] += Math.sin(phase) * volume * Math.min(i / 12, 1);
        volume *= decay;
      }
    }
    function wood(at, hz, force) {
      // The higher modes of a slat ring out faster than the body.
      air(at, .049, 850, 5800, force * 1.9);
      knock(at, .19, hz, hz * .986, force);
      knock(at, .102, hz * 2.68, hz * 2.66, force * .59);
      knock(at, .069, hz * 5.14, hz * 5.12, force * .27);
    }
    // A small wood tap and the slack brace knocking back.
    wood(1.04, 269, .145);
    knock(1.04, .32, 133, 116, .103);
    wood(1.15, 312, .081);
    // Pressure gathers, with a higher, rougher layer audible on phone speakers.
    air(2, 10, 24, 162, .68, .88);
    for (let i = 0; i < 7; i++) {
      air(2 + i * 1.15, 3.1, 42, 193 + 17 * i, .29 + i * .055, .45);
      air(2 + i * 1.15, 2.35, 180, 470 + 91 * i, .08 + i * .022, .68);
    }
    let yaw = 0;
    for (let i = 2 * rate; i < 12 * rate; i++) {
      const t = i / rate - 2, swell = Math.min(1, t / 2, 10 - t);
      yaw += (71 + 15 * Math.sin(t * 2) + t * 3.6) * 2 * Math.PI / rate;
      data[i] += (.032 + t * .004) * swell * Math.sin(yaw) * Math.sin(yaw * .061);
    }
    // Air-written strokes accelerate, with short breaks between groups.
    for (let t = 4, i = 0; t < 11; i++) {
      const u = (t - 4) / 7, stress = i % 6 === 0 ? 1 : .55 + random() * .25;
      const hz = 1210 + 1910 * random();
      air(t, .024, 920, 5100, .24 * stress);
      knock(t + .002, .114, hz, hz * .99, .063 * stress);
      air(t + .021, .11, 410, 2720, .106 * stress, .34);
      if (i % 6 === 0) air(t, .32, 870, 6120, .093, .42);
      t += (.17 * (1 - u) ** 2 + .032) * (.48 + random()) + (i % 9 === 8 ? .092 : 0);
    }
    // Paper flutters and clothes brush the floor as the teachers take cover.
    for (let i = 0; i < 9; i++) air(8.82 + i * .24, .36, 660, 2900, .18, .28);
    air(11, .88, 70, 1310, .29, .39);
    knock(11.38, .29, 162, 73, .14);
    // Leave 12–13 seconds completely empty. A fingernail, then travelling air.
    air(13, .026, 1350, 6600, .2);
    knock(13, .044, 1320, 1281, .065);
    air(13.04, .96, 90, 710, .49, .925);
    air(13.23, .77, 420, 3470, .31, .96);
    // Wood shears before the weight hits the boards. The walls answer late.
    air(14, .22, 380, 6900, .94);
    knock(14, .73, 179, 47, .58);
    knock(14.012, 1.26, 77, 33, .46);
    air(14, 1.88, 30, 413, .81);
    for (const delay of [.078, .164, .287]) {
      air(14 + delay, .65, 84, 2900, .45 - delay);
      knock(14 + delay, .35, 272, 128, .33 - delay);
    }
    // Shattered slats, scattering metal, a body falling, the last loose chips.
    for (let i = 0; i < 42; i++) {
      const at = 14.13 + 3.7 * (i / 42) ** 2 + random() * .19, force = 1 - i / 56;
      const hz = 240 + 570 * random();
      wood(at, hz, .09 * force);
      wood(at + random() * .2, hz * 1.06, .044 * force);
      if (i % 7 === 0) knock(at, .53, 2840 + 230 * random(), 2810, .048 * force);
    }
    air(15.08, 1.13, 120, 1410, .34, .42);
    knock(15.64, .54, 151, 58, .23);
    air(15.64, .64, 50, 1900, .26);
    air(16, 3.91, 190, 2400, .065, .14);
    for (const at of [17.54, 17.71, 18.42, 19.21, 19.35]) {
      wood(at, 450 + 470 * random(), .055);
    }
    // Two early wall reflections. Leave the hold and the end absolutely quiet.
    for (const [start, end] of [[0, 12], [13, 19.98]]) {
      const last = Math.round(end * rate);
      for (let i = Math.max(781, rate * start); i < last; i++) {
        const room = .23 * data[i - 509] + .18 * data[i - 781];
        data[i] = (data[i] + room) * Math.min(1, (last - i) / 800);
      }
    }
    for (let i = 0; i < data.length; i++) data[i] /= 1 + Math.abs(data[i]);
    return clip;
  }

  let incident = null;
  function beginIncident() {
    incident?.stop();
    let clip, voice, gain, end, origin, cut = false;
    function quiet() {
      if (voice) {
        try { voice.stop(); } catch (e) { /* already ended */ }
        voice.disconnect();
        voice = null;
      }
      gain?.disconnect();
      gain = null;
    }
    // Mute both ordinary buses downstream of the user's volume controls.
    // Never change preferences or restart a one-shot location visit.
    function cutRoom(next) {
      if (next === cut || !master) return;
      const p = master.gain, t = ctx.currentTime;
      p.cancelScheduledValues(t);
      p.setValueAtTime(p.value, t);
      p.linearRampToValueAtTime(next ? 0 : 1, t + (next ? .012 : .24));
      cut = next;
    }
    function stop() {
      if (incident !== owner) return;
      quiet();
      cutRoom(false);
      clip = null;
      incident = null;
    }
    function frame(ms) {
      if (incident !== owner) return;
      if (ms >= 20000) return stop();
      if (!ctx || ctx.state !== 'running' || document.hidden) return quiet();
      cutRoom(ms >= 2000);
      if (!level('fx') || (ms >= 12000 && ms < 13000)) return quiet();
      // Gate each section on its displayed frame. Audio cannot run ahead of
      // a slow device into the launch or the impact, even on a stalled tab.
      const t = ms / 1000, until = t < 2 ? 2 : t < 12 ? 12 : t < 14 ? 14 : 20;
      if (voice && end === until && Math.abs(ctx.currentTime - origin - t) < .1) return;
      const start = until === 20 ? 14 : until === 14 ? 13 : 0;
      const offset = end !== until && t - start < .09 ? start : t;
      quiet();
      try {
        clip ||= renderIncident();
        gain = ctx.createGain();
        gain.gain.value = level('fx');
        gain.connect(limiter);
        voice = ctx.createBufferSource();
        voice.buffer = clip;
        voice.connect(gain);
        end = until;
        const when = ctx.currentTime;
        origin = when - offset;
        voice.start(when, offset, until - offset);
      } catch (e) { stop(); } // An unavailable sink cannot stall the scene.
    }
    const owner = incident = {stop, quiet,
      volume: value => gain?.gain.setTargetAtTime(value, ctx.currentTime, .05),
      status: () => ({cut, voice: !!voice})};
    return {tick: frame, stop};
  }

  /* ---------- immediate synthesis fallback ---------- */
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(type, f0, f1, t, a, d, peak, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    env(g, t, a, peak, d); o.connect(g); g.connect(dest || fxBus); boundSynth(o, () => { o.disconnect(); g.disconnect(); }); o.start(t); o.stop(t + a + d + .05);
  }
  function noise(t, d, peak, ftype, f0, f1, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = ftype; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + d);
    env(g, t, .005, peak, d); s.connect(f); f.connect(g); g.connect(fxBus); boundSynth(s, () => { s.disconnect(); f.disconnect(); g.disconnect(); }); s.start(t, Math.random() * .5); s.stop(t + d + .05);
  }
  const notes = (seq, type, gap, peak, d) => { const t = ctx.currentTime + .01; seq.forEach((f, i) => tone(type, f, f, t + i * gap, .008, d, peak)); };
  const vary = () => .93 + Math.random() * .14;
  function magic(s, impact) {
    s = s || Effects.spell(1); const t = ctx.currentTime, p = s.pitch * vary(), v = s.rare ? .19 : .15;
    const ping = (f, dt, d, type) => tone(type || 'sine', f, f * (impact ? .8 : 1.3), t + dt, .006, d, v);
    switch (s.id) {
      case 'spark': ping(p, 0, .12, 'triangle'); ping(p * 1.5, .045, .1); noise(t, .09, .12, 'highpass', 3500, 6000); break;
      case 'frost': [1, 1.5, 2].forEach((f, i) => ping(p * f, i * .035, .19)); noise(t, .17, .1, 'bandpass', 4000, 1800, 2); break;
      case 'sun': [1, 1.25, 1.5].forEach(f => ping(p * f, 0, impact ? .3 : .2, 'triangle')); break;
      case 'storm': [0, .045, .11].forEach(dt => noise(t + dt, .1, .19, 'lowpass', 5000, 700)); ping(p, 0, .2, 'triangle'); break;
      case 'fire': tone('sine', p * 2, p * .6, t, .008, .23, .23); noise(t, impact ? .28 : .2, .25, 'lowpass', 1700, 300); break;
      case 'crystal': [1, 1.26, 1.9, 2.4].forEach((f, i) => ping(p * f, i * .035, .25)); break;
      case 'blizzard': noise(t, .34, .18, 'bandpass', impact ? 3500 : 1200, 4500, .6); [1, 2.01].forEach((f, i) => ping(p * f, i * .07, .18)); break;
      case 'rewrite': [1, 1.059, 1.5].forEach((f, i) => tone('sine', p * f * (impact ? 2 : .7), p * f * (impact ? .5 : 2), t + i * .04, .025, .3, .13)); break;
    }
    if (s.rare) ping(p * 2, .12, .23);
  }
  const SFX = {
    swing: () => { const k = vary(); noise(ctx.currentTime, .14 * k, .3, 'bandpass', 600 * k, 2600 * k, 1.2); },
    thrust: () => { const k = vary(); noise(ctx.currentTime, .1 * k, .28, 'bandpass', 1400 * k, 3200 * k, 2); },
    cast: s => magic(s, false),
    spellHit: s => magic(s, true),
    hit: () => { const t = ctx.currentTime, k = vary(); tone('sine', 140 * k, 55 * k, t, .003, .14, .4); noise(t, .08, .27, 'lowpass', 2200 * k, 400, .8); },
    hurt: () => { const t = ctx.currentTime, k = vary(); tone('triangle', 110 * k, 45 * k, t, .003, .2, .35); noise(t, .12, .24, 'lowpass', 1200, 200, .8); },
    bow: () => { const t = ctx.currentTime, k = vary(); tone('triangle', 196 * k, 150 * k, t, .002, .12, .26); noise(t, .14, .16, 'bandpass', 3000, 1500, 1.5); },
    miss: () => noise(ctx.currentTime, .12, .14, 'highpass', 2500, 5000, .7),
    coins: () => { const t = ctx.currentTime; [0, .06, .13, .17, .26].forEach((dt, i) => tone('triangle', 2400 + Math.random() * 1800, 2400 + Math.random() * 1800, t + dt, .002, .12 + i * .02, .12)); },
    heal: () => notes([523, 659, 784, 1047], 'sine', .07, .16, .35),
    correct: () => notes([784, 1175], 'triangle', .09, .22, .3),
    close: () => notes([659, 784], 'triangle', .09, .16, .25),
    partial: () => notes([523, 494], 'triangle', .1, .14, .25),
    wrong: () => { const t = ctx.currentTime; tone('square', 220, 160, t, .01, .28, .09); tone('square', 185, 130, t + .14, .01, .3, .08); },
    win: () => notes([523, 659, 784, 1047, 784, 1047], 'triangle', .11, .2, .32),
    death: () => { const t = ctx.currentTime;[392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * .98, t + i * .32, .02, .6, .18)); },
    click: detail => tone('sine', 1800, 1200, ctx.currentTime, .001, .03, detail === 'sql' ? .011 : .05),
    creature: family => {
      const t = ctx.currentTime, k = vary();
      if (family === 'bow') return SFX.bow();
      if (family === 'swing') return SFX.swing();
      const voice = { bird: [1500, 800, 'sine'], small: [950, 500, 'triangle'], beast: [130, 65, 'sawtooth'], dragon: [75, 35, 'sawtooth'], spirit: [440, 180, 'sine'], stone: [85, 42, 'triangle'], insect: [320, 95, 'square'], wet: [220, 85, 'sine'] }[family] || [130, 65, 'triangle'];
      tone(voice[2], voice[0] * k, voice[1] * k, t, .012, family === 'dragon' ? .4 : .2, .1);
      noise(t, .14, .14, 'bandpass', family === 'stone' ? 600 : 1600, 400, 1);
    },
    smith: () => { const t = ctx.currentTime, k = vary(); [0, .15, .32].forEach(dt => { tone('triangle', 1050 * k, 720 * k, t + dt, .002, .13, .13); noise(t + dt, .04, .12, 'highpass', 2400, 1600); }); },
    alchemy: () => { const t = ctx.currentTime; [0, .08, .2, .32].forEach(dt => tone('sine', 180 * vary(), 600 * vary(), t + dt, .006, .08, .13)); },
    craftFail: () => { noise(ctx.currentTime, .19, .17, 'lowpass', 1400, 250); tone('triangle', 260, 120, ctx.currentTime, .004, .17, .12); },
    door: () => { const t = ctx.currentTime; tone('triangle', 170 * vary(), 95, t, .012, .16, .08); noise(t + .13, .05, .12, 'lowpass', 900, 200); },
    step: surface => { const t = ctx.currentTime, hard = surface === 'stone', wood = surface === 'wood', level = stepGain(surface); noise(t, .035, .04 * level, hard ? 'highpass' : 'lowpass', hard ? 1800 : wood ? 1300 : 650, hard ? 900 : 250); if (hard || wood) tone('sine', wood ? 190 : 120, 65, t, .002, .03, .04 * level); },
    // Keep the timed hook window silent. Only the cast and its settled result have cues.
    fishCast: () => {
      const t = ctx.currentTime;
      noise(t, .17, .052, 'bandpass', 850, 2700);
      noise(t + .13, .46, .012, 'highpass', 4200, 3200);
      noise(t + .61, .11, .045, 'bandpass', 1800, 550);
    },
    fishCatch: () => {
      const t = ctx.currentTime;
      noise(t, .22, .064, 'bandpass', 1800, 450);
      noise(t + .19, .08, .032, 'lowpass', 900, 300);
    },
    fishEmpty: () => noise(ctx.currentTime, .09, .024, 'bandpass', 1200, 2900),
    ambient: place => {
      const t = ctx.currentTime, k = vary();
      switch (place) {
        case 'market': noise(t, .22, .025, 'bandpass', 650, 420, .6); noise(t + .2, .12, .022, 'bandpass', 490, 670, .65); break;
        case 'hearth': [0, .085, .18].forEach(dt => noise(t + dt, .035, .028, 'bandpass', 1550 * k, 450, .85)); break;
        case 'cave': noise(t, .4, .026, 'lowpass', 375, 145, .55); break;
        case 'drip': tone('sine', 720 * k, 330 * k, t, .004, .12, .038); tone('sine', 390 * k, 310 * k, t + .14, .01, .15, .012); break;
        case 'draft': noise(t, .45, .025, 'bandpass', 600, 1050, .45); break;
      }
    },
    reward: () => notes([659, 988, 1319], 'sine', .06, .12, .22)
  };
  const recent = {};
  function sfx(name, detail) {
    /* One musical phrase; effects-only cues remain available when music is muted. */
    if ((name === 'win' || name === 'death') && cue(name === 'win' ? 'm_victory' : 'm_death')) return;
    if (!ctx || ctx.state !== 'running' || document.hidden || !level('fx')) return;
    if (name === 'water') {
      if (water.size || detail?.stream || detail?.river || detail?.ocean)
        mixWater(detail && waterAllowed(src()) ? detail : null);
      return;
    }
    if (name === 'crowd') {
      if (detail || crowd) mixCrowd(detail && townCrowd(src()) ? detail : 0);
      return;
    }
    if (name === 'field') {
      mixField(detail && waterAllowed(src()) ? detail : null);
      return;
    }
    if (name === 'animal') {
      const s = src();
      if (!s || s.fight || s.title || s.venue || s.dun) return;
    }
    if (name === 'pokerCheck') return foley(name);
    if (name === 'pokerFold') {
      // Two card edges separate over a softer brush across the felt.
      const t=ctx.currentTime, scale=detail?.fast ? .55 : 1;
      noise(t,.036,.095*scale,'bandpass',4200,2600,.85);
      noise(t+.014,.135,.13*scale,'lowpass',2900,620);
      noise(t+.037,.042,.082*scale,'bandpass',3100,1800,.9);
      return;
    }
    // An arrow only makes a sound on contact, including the older duel path.
    if (name==='bow' || (name==='creature' && detail==='bow')) return;
    if (name==='cast' || name==='spellHit') {
      const move=spellMix[detail?.material || detail?.id] || 'basic.magery';
      const cast=name==='cast';
      if (foley(move+(cast?':cast':''),{duration:cast ? .38 : 0,gain:.79,fallback:cast?'basic.magery:cast':'basic.magery'})) return;
    }
    if (name==='creature' && detail==='swing' && foley('swing',{gain:.82})) return;
    if (name==='arrowHit') return foley('basic.archery',{fallback:'hit'});
    if (name==='parry') return foley('block',{fallback:'hit'});
    if (['hit','hurt','swing','thrust','miss'].includes(name) && fxBuffers.has(FOLEY[name][0]) && foley(name,{rate:.98+Math.random()*.04})) return;
    if (name==='heal' && foley('magery.healing',{gain:.79,fallback:'recover'})) return;
    // A distant rider must never synthesize a full-volume step at the listener.
    const passing = name === 'hoof' && detail?.pan != null;
    const sampleOnly = passing || ['animal', 'wound', 'fall', 'pokerChips'].includes(name);
    const effect = name === 'hoof' ? 'step' : name;
    if (!sampleOnly && !Object.hasOwn(SFX, effect)) return;
    /* Only repetitive world events are throttled; query and combat outcomes remain audible. */
    // Device audio clocks can remain at zero briefly after reporting running.
    // UI clicks follow real input time; world events retain the audio clock.
    const gap = { step: .14, hoof: .035, door: .35, click: .025, ambient: 7, animal: 3, wound: .18, pokerChips: .09 }[name] || 0,
      t = name === 'click' ? performance.now() / 1000 : ctx.currentTime;
    const channel = passing ? 'passingHoof' : name;
    if (gap && recent[channel] != null && t - recent[channel] < gap) return;
    recent[channel] = t;
    if (name === 'pokerChips')
      return foley(name,{gain:(detail?.fast ? .55 : .74)*[1,.97,1.03][effectSerial%3]});
    const id = sampleFor(name, detail);
    try { if (playSample(id, name, detail)) return; } catch (e) { /* use the immediate fallback below */ }
    // Generic growls are inappropriate for a cache miss on a specific species.
    if (sampleOnly || id.startsWith('s_call_')) return;
    try { SFX[effect](name === 'hoof' ? detail?.surface ?? detail : detail); } catch (e) { }
  }
  function buttonClick(button) {
    if (!leavesDocument(button) || fxBuffers.has('s_click')) sfx('click',button?.closest?.('.sql-workbench') ? 'sql' : undefined);
  }

  function setLevel(channel, key, value) {
    const previous = level(channel);
    if (pref[key] === value) return;
    pref[key] = value;
    savePref();
    const music = channel === 'mu', bus = music ? muBus : fxBus, next = level(channel);
    if (!bus || previous === next) return;
    bus.gain.setTargetAtTime(next, ctx.currentTime, music ? .15 : .05);
    if (!music) incident?.volume(next);
    if (Boolean(previous) === Boolean(next)) return;
    if (music) tick();
    else if (next) warmEffects();
    else silenceEffects();
  }
  function setVolume(channel, value) {
    if (channel !== 'mu' && channel !== 'fx') return;
    const key = channel + 'Volume';
    setLevel(channel, key, percent(value, pref[key]));
  }
  /* source() returns title/fight/boss/dun/region/town, or null for silence. */
  function init(source, onFault, onActivated) {
    src = source;
    if (onFault) report = onFault;
    if (onActivated) activatedEntry = onActivated;
    if (!timer) timer = setInterval(tick, 400);
  }
  return { init, unlock, activateEntry, warning, beginIncident, prepareTitle, finishPickerWarmup, prepareEntry, cancelEntryAudio,
    previewCall, stopPreview,
    preparePoker:protect(() => {
      prepareFoley('pokerChips',true);
    }),
    entryIssue, prepareArrival, startArrival, supported: () => !!available(),
    finishEntry:protect(finishEntry), sfx:protect(sfx), buttonClick:protect(buttonClick), setVolume, setMu: on => setLevel('mu', 'mu', on ? 1 : 0), setFx: on => setLevel('fx', 'fx', on ? 1 : 0),
    pref: () => ({ ...pref }), state: () => ctx ? ctx.state : 'none', playing: () => cur ? cur.id : null, MUSIC, trackFor, effects: () => Object.keys(SFX),
    SAMPLES, sampleFor, primeVoice,
    foley:protect(foley), prepareFoley:protect(prepareFoley), stopCharge:protect(stopCharge),
    status: () => ({ incident: incident?.status() || null, wanted: want, playing: cur ? cur.id : null, pending: pending ? pending.id : musicLoads.keys().next().value || null, loading:[...musicLoads.keys()], loadLimit:MUSIC_LOAD_LIMIT, cached: order.slice(), cue: cueId,
      effects: { cached: [...fxBuffers.keys()], bytes: fxBytes, loading: [...fxLoads.keys()], queued: fxQueue.slice(), voices: fxVoices.size, synthVoices: synthVoices.size, lastSample, serial: effectSerial } }),
    /* test hook: exercises every synthesis fallback and returns failures */
    _check: () => !ctx ? ['no context'] : Object.keys(SFX).filter(k => { try { SFX[k](); return false; } catch (e) { return true; } }) };
})();
