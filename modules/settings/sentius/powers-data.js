/**
 * The Sentius power tables (rulebook v0.5, pp. 10–33). Pure data: no Foundry globals.
 *
 * A power is a base cost plus groups of options; the caster picks exactly one option from every group and the
 * Construction Points (CP) add up. Options carry an `effect` the casting card reads (targets, damage, duration…).
 *
 * Power fields:
 *  rating        A–F; skill rank 1 unlocks A, rank 2 A–B … rank 6 A–F
 *  base          base CP
 *  resist        the resistance the target rolls, when the power names one (null: the GM picks)
 *  attack        deals its damage group to the targets on a successful cast
 *  weapon        the damage group is the creation's own attack (servants, golems, plant warriors)
 *  ignoresArmor  damage goes straight to Health
 *  self          affects only the caster
 *  cauterize     heals, then always deals 1 wound
 */

/* -------------------------------------------------------------------------- */
/*  Shared option groups                                                      */
/* -------------------------------------------------------------------------- */

const opt = (label, cp, effect = {}) => ({ label, cp, effect });
const group = (key, label, options) => ({ key, label, options });

export const TARGETS = () => group("targets", "Targets", [
  opt("1 Target", 3, { targets: 1 }), opt("2 Targets", 5, { targets: 2 }),
  opt("3 Targets", 7, { targets: 3 }), opt("4 Targets", 9, { targets: 4 })
]);

export const RADIUS = () => group("radius", "Target Radius", [
  opt("Very Close Radius", 3, { radius: "veryClose" }), opt("Close Radius", 5, { radius: "close" }),
  opt("Far Radius", 7, { radius: "far" }), opt("Very Far Radius", 9, { radius: "veryFar" })
]);

export const RESIST = () => group("resist", "Resistance", [
  opt("+2 Bonus", 1, { resist: 2 }), opt("+1 Bonus", 4, { resist: 1 }), opt("+0 Bonus", 7, { resist: 0 }),
  opt("-1 Penalty", 10, { resist: -1 }), opt("-2 Penalty", 13, { resist: -2 })
]);

export const DURATION = () => group("duration", "Duration", [
  opt("1 round x PAB", 1, { duration: "round" }), opt("1 minute x PAB", 3, { duration: "minute" }),
  opt("1 hour x PAB", 6, { duration: "hour" })
]);

export const DAMAGE = () => group("damage", "Damage", [
  opt("1 Wound (odd)", 1, { wounds: 1, increment: "odd" }), opt("1 Wound (even)", 4, { wounds: 1, increment: "even" }),
  opt("2 Wounds (odd)", 7, { wounds: 2, increment: "odd" }), opt("2 Wounds (even)", 10, { wounds: 2, increment: "even" }),
  opt("2 Wounds (every)", 13, { wounds: 2, increment: "every" })
]);

export const HEAVY_WEAPON = () => group("heavy", "Considered Heavy Weapon", [
  opt("Does not count as", 0), opt("Counts as", 10, { heavy: true })
]);

/** Breaching (Sentius v0.8): gets through hardened armor. */
export const BREACHING = () => group("breaching", "Considered Breaching Weapon", [
  opt("Does not count as", 0), opt("Counts as", 10, { breaching: true })
]);

export const ARMOR_RATING = () => group("ar", "Armor Rating", [
  opt("AR +1", 3, { ar: 1 }), opt("AR +2", 5, { ar: 2 }), opt("AR +3", 7, { ar: 3 }), opt("AR +4", 9, { ar: 4 })
]);

export const HEAVY_ARMOR = () => group("heavyArmor", "Considered Heavy Armor", [
  opt("Does not count as", 0), opt("Counts as", 10, { heavyArmor: true })
]);

/** Hardened (Sentius v0.8): only Breaching weapons get through. */
export const HARDENED_ARMOR = () => group("hardenedArmor", "Considered Hardened Armor", [
  opt("Does not count as", 0), opt("Counts as", 10, { hardenedArmor: true })
]);

/** A creation's attributes and resistances (servants, warriors, golems, plant warriors). */
export const STATS = () => group("stats", "Attribute/Resistance Statistics", [
  opt("d12+0", 1, { stats: "d12+0" }), opt("d10+2", 3, { stats: "d10+2" }), opt("d8+4", 6, { stats: "d8+4" }),
  opt("d6+6", 10, { stats: "d6+6" }), opt("d4+8", 15, { stats: "d4+8" })
]);

/** A creation's rank in every skill it uses. */
export const SKILL_BONUS = () => group("skillBonus", "General Skill Bonus", [
  opt("1", 2, { skillBonus: 1 }), opt("2", 3, { skillBonus: 2 }), opt("3", 5, { skillBonus: 3 }),
  opt("4", 8, { skillBonus: 4 }), opt("5", 13, { skillBonus: 5 }), opt("6", 21, { skillBonus: 6 })
]);

export const USAGE_DIE = () => group("usage", "Usage Die", [
  opt("d6", 2, { usage: 6 }), opt("d8", 4, { usage: 8 }), opt("d10", 7, { usage: 10 }), opt("d12", 10, { usage: 12 })
]);

export const WALL_SIZE = () => group("wall", "Wall Size", [
  opt("2 yards Wide, 2 yards Tall, 2 yards Thick", 2, { wall: "2 × 2 × 2 yards" }),
  opt("4 yards Wide, 2 yards Tall, 3 yards Thick", 5, { wall: "4 × 2 × 3 yards" }),
  opt("6 yards Wide, 2 yards Tall, 3 yards Thick", 8, { wall: "6 × 2 × 3 yards" }),
  opt("8 yards Wide, 2 yards Tall, 3 yards Thick", 12, { wall: "8 × 2 × 3 yards" })
]);

export const PACE = () => group("pace", "Pace", [
  opt("Max of Very Close Range", 3, { pace: "veryClose" }), opt("Max of Close Range", 6, { pace: "close" }),
  opt("Max of Far Range", 9, { pace: "far" }), opt("Max of Very Far Range", 12, { pace: "veryFar" })
]);

export const HEALS = () => group("heal", "Heals Health", [
  opt("2 Wounds", 2, { heal: 2 }), opt("4 Wounds", 6, { heal: 4 }), opt("6 Wounds", 10, { heal: 6 })
]);

export const HOW_FAR_BACK = () => group("back", "How Far Back", [
  opt("1 Hour x PAB", 6, { back: "hour" }), opt("1 Day x PAB", 12, { back: "day" }),
  opt("1 Week x PAB", 18, { back: "week" }), opt("1 Month x PAB", 24, { back: "month" })
]);

const P = (id, name, rating, base, text, groups = [], extra = {}) => ({ id, name, rating, base, text, groups, resist: null, ...extra });
const mind = { resist: "mind" };

/* -------------------------------------------------------------------------- */
/*  The powers, by list and skill, A to F                                     */
/* -------------------------------------------------------------------------- */

export const POWERS = {
  /* ---------------------------- Of Arcane (pp. 10–18) ---------------------------- */
  arcane: {
    communication: [
      P("communicate", "Communicate", "A", 4,
        "Whisper a short message to targets whose relative location you know, even behind obstructions, up to Far range. They can answer briefly.",
        [TARGETS()]),
      P("suggestion", "Suggestion", "B", 3,
        "The target must follow a suggestion to the letter. When the action is complete, the suggestion fades. Resisted with Mind.",
        [TARGETS(), RESIST(), DURATION()], mind),
      P("mockery", "Mockery", "C", 3,
        "A phantom public ridicules the target, dealing mental damage that ignores armor. Resisted with Mind.",
        [TARGETS(), DAMAGE(), HEAVY_WEAPON()], { ...mind, attack: true, ignoresArmor: true }),
      P("readMinds", "Read Minds", "D", 4,
        "Sense the thoughts of people in the radius, and focus on one set of thoughts to dive deeper. Resisted with Mind.",
        [RADIUS(), RESIST(), DURATION()], mind),
      P("omniCommunicate", "Omni-Communicate", "E", 8,
        "Send a short message to someone you know, anywhere on the same plane. They can answer briefly.",
        [TARGETS()]),
      P("telepathy", "Telepathy", "F", 8,
        "You and the targets share a mental link and can talk telepathically over any distance.",
        [TARGETS(), DURATION()])
    ],
    creation: [
      P("createTool", "Create Tool", "A", 9,
        "Create a tool (shovel, hammer, handsaw…) that lasts for the duration. It is obviously magical and can't be sold.",
        [DURATION()]),
      P("createLargeItem", "Create Large Item", "B", 19,
        "Create a large item such as a ladder or a narrow bridge over a small chasm. Not fancy, and obviously magical.",
        [DURATION()]),
      P("createShelter", "Create Shelter", "C", 25,
        "Create a 6-cubic-yard shelter with walls and a door that keeps the elements out. It can't take a hit (4 Health).",
        [DURATION()]),
      P("createServant", "Create Servant", "D", 8,
        "Create a humanoid, wisp-like servant of magical energy that performs non-combat tasks for you.",
        [DURATION(), STATS(), SKILL_BONUS()]),
      P("createWarrior", "Create Warrior", "E", 10,
        "Create a humanoid, wisp-like warrior that protects you and serves you in combat.",
        [DURATION(), STATS(), DAMAGE(), SKILL_BONUS()], { weapon: true }),
      P("createGolem", "Create Golem", "F", 12,
        "Channel magical energy into a semi-autonomous construct. Once created, it lasts until destroyed.",
        [STATS(), DAMAGE(), SKILL_BONUS()], { weapon: true, permanent: true })
    ],
    detection: [
      P("enhanceHearing", "Enhance Hearing", "A", 5,
        "The targets' hearing sharpens: advantage on Awareness checks that involve hearing.",
        [TARGETS(), DURATION()]),
      P("enhanceSmell", "Enhance Smell", "B", 5,
        "The targets' sense of smell sharpens: advantage on Awareness checks that involve smelling.",
        [TARGETS(), DURATION()]),
      P("enhanceTouch", "Enhance Touch", "C", 5,
        "The targets' touch sharpens: advantage on Locks & Traps, Sleight of Hand, and Awareness checks that involve touch.",
        [TARGETS(), DURATION()]),
      P("darkVision", "Dark Vision", "D", 6,
        "The targets see in darkness as if it were normal light.",
        [TARGETS(), DURATION()]),
      P("stoneSight", "Stone Sight", "E", 7,
        "The targets see through up to a yard of stone as if it weren't there.",
        [TARGETS(), DURATION()]),
      P("detectMagic", "Detect Magic", "F", 9,
        "Detect magical (arcane or divine) auras around objects and people in the radius.",
        [RADIUS(), DURATION()])
    ],
    illusion: [
      P("staticIllusion", "Static Illusion", "A", 4,
        "Create a small, still visual illusion. Resisted with Mind.",
        [RADIUS(), RESIST(), DURATION()], mind),
      P("soundBurst", "Sound Burst", "B", 4,
        "Create a small burst of sound: anything you've heard before, from animal noises to a cry for help. Resisted with Mind.",
        [RADIUS(), RESIST(), DURATION()], mind),
      P("motionIllusion", "Motion Illusion", "C", 8,
        "Create a small moving illusion; purely visual. Resisted with Mind.",
        [RADIUS(), RESIST(), DURATION()], mind),
      P("blur", "Blur", "D", 8,
        "You are wrapped in a distorting illusion: −2 to every attack against you.",
        [DURATION()], { self: true }),
      P("mirrorDuplicate", "Mirror Duplicate", "E", 11,
        "Duplicates copy your every move. When you are hit, roll the usage die: on a 1–2 you take the damage and the die drops; otherwise a duplicate does. The spell ends when the die runs out.",
        [DURATION(), USAGE_DIE()], { self: true }),
      P("diorama", "Diorama", "F", 13,
        "Create a large diorama of moving illusory images and sounds. Resisted with Mind.",
        [RADIUS(), RESIST(), DURATION()], mind)
    ],
    mechanisms: [
      P("jam", "Jam", "A", 5, "Touch a door or lock to jam it shut or lock it, keeping others out."),
      P("unlock", "Unlock", "B", 11, "Touch a door or lock and force it open. This bypasses Jam."),
      P("untrap", "Untrap", "C", 21, "Touch a trap and disable its mechanism so it won't go off."),
      P("machineLore", "Machine Lore", "D", 15,
        "Understand how any mechanism works: advantage when using the machine.",
        [DURATION()]),
      P("reducePerformance", "Reduce Performance", "E", 8,
        "Touch one mechanism to cut its performance by 50%. Most machines resist with a d10+2 attribute.",
        [DURATION(), RESIST()]),
      P("improvePerformance", "Improve Performance", "F", 5,
        "Touch one mechanism to raise its performance by 50%.",
        [DURATION()])
    ],
    movement: [
      P("edgewalker", "Edgewalker", "A", 5,
        "The targets walk any ledge (at least 2 inches) as if it were a wide path; no Athletics check.",
        [TARGETS(), DURATION()]),
      P("wallClimbing", "Wall Climbing", "B", 5,
        "The targets climb vertical surfaces on all fours without an Athletics check.",
        [TARGETS(), DURATION()]),
      P("shortStep", "Short Step", "C", 11,
        "Teleport up to Far range, to a spot you can see.", [], { self: true }),
      P("longStep", "Long Step", "D", 19,
        "You and the targets teleport up to Very Far range.",
        [TARGETS()]),
      P("teleport", "Teleport", "E", 29,
        "You and the targets teleport any distance on this plane. You must know the place, have been there, or understand it well; otherwise you land d12 miles off course.",
        [TARGETS()]),
      P("planarTransfer", "Planar Transfer", "F", 39,
        "You and the targets cross to another plane, arriving at a random spot unless you've been there before.",
        [TARGETS()])
    ],
    protection: [
      P("environmentalResistance", "Environmental Resistance", "A", 2,
        "The targets are comfortable from 150 to −50 degrees without ill effect.",
        [TARGETS(), DURATION()]),
      P("bolsterDefenses", "Bolster Defenses", "B", 8,
        "The targets gain advantage on all three resistances.",
        [TARGETS(), DURATION()]),
      P("mysticArmor", "Mystic Armor", "C", 7,
        "The targets gain an extra layer of armor.",
        [TARGETS(), DURATION(), ARMOR_RATING(), HEAVY_ARMOR(), HARDENED_ARMOR()]),
      P("deflect", "Deflect", "D", 8,
        "Deflect one ranged attack a round: the first ranged attack against each target is at disadvantage.",
        [TARGETS(), DURATION()]),
      P("bladeTurn", "Blade Turn", "E", 8,
        "Turn one melee attack a round: the first melee attack against each target is at disadvantage.",
        [TARGETS(), DURATION()]),
      P("forceWall", "Force Wall", "F", 13,
        "A wall of pure energy, impregnable to standard damage.",
        [DURATION(), WALL_SIZE()])
    ]
  },

  /* --------------------------- Of Combined (pp. 19–27) --------------------------- */
  combined: {
    air: [
      P("longBreath", "Long Breath", "A", 8,
        "Hold your breath for the duration without needing to breathe.", [DURATION()], { self: true }),
      P("fog", "Fog", "B", 7,
        "Fog fills the radius: −2 to all Awareness and attack checks for everyone inside.",
        [RADIUS(), DURATION()]),
      P("vacuum", "Vacuum", "C", 3,
        "The air vanishes and rushes back with a pop, damaging the targets. Resisted with Reflex.",
        [TARGETS(), DAMAGE(), HEAVY_WEAPON(), BREACHING()], { resist: "reflex", attack: true }),
      P("choke", "Choke", "D", 15,
        "The targets can't breathe and take a wound at the end of each turn. A Fortitude check when cast, and again each round.",
        [TARGETS(), DURATION()], { resist: "fortitude" }),
      P("airWall", "Air Wall", "E", 13,
        "A churning wall of air: −2 to all actions moving through it, −4 to ranged attacks through it.",
        [DURATION(), WALL_SIZE()]),
      P("flight", "Flight", "F", 4,
        "The targets fly instead of walk, up to the chosen pace.",
        [TARGETS(), DURATION(), PACE()])
    ],
    earth: [
      P("dig", "Dig", "A", 3, "Dig a cubic yard of earth (not stone) per casting."),
      P("repair", "Repair", "B", 11, "Touch any earth-based material to mend its cracks and breaks."),
      P("entangle", "Entangle", "C", 5,
        "Earthen hands rise from the ground and grasp everyone in the radius.",
        [RADIUS(), DURATION()]),
      P("earthenSpikes", "Earthen Spikes", "D", 6,
        "Spikes burst from the ground, impaling everything in the radius.",
        [RADIUS(), DURATION(), DAMAGE(), HEAVY_WEAPON(), BREACHING()], { attack: true }),
      P("earthWall", "Earth Wall", "E", 13,
        "A wall of loose earth rises from the ground.",
        [DURATION(), WALL_SIZE()]),
      P("transmuteEarth", "Transmute Earth", "F", 20,
        "Turn loose earth to stone, or stone to loose earth.",
        [DURATION()])
    ],
    fire: [
      P("igniteFlame", "Ignite Flame", "A", 5,
        "A flame in your hand lights a torch, campfire, or anything burnable. It doesn't hurt you.",
        [DURATION()], { self: true }),
      P("cauterize", "Cauterize", "B", 8,
        "Heal the targets, but the burn always deals 1 wound after healing. It resets the incapacitation round tracker.",
        [TARGETS(), HEALS()], { cauterize: true }),
      P("fireBolt", "Fire Bolt", "C", 3,
        "Hurl a bolt of flame; it may set surfaces on fire.",
        [TARGETS(), DAMAGE(), HEAVY_WEAPON(), BREACHING()], { attack: true }),
      P("fireball", "Fireball", "D", 8,
        "A ball of fire explodes across the radius; it may set surfaces on fire.",
        [RADIUS(), DAMAGE(), HEAVY_WEAPON(), BREACHING()], { attack: true }),
      P("firewall", "Firewall", "E", 13,
        "A burning wall blocks line of sight; moving through it deals 1 wound.",
        [DURATION(), WALL_SIZE()]),
      P("burningMetal", "Burning Metal", "F", 15,
        "Metal on the target turns scalding: drop weapons, remove armor, or take 1 wound each round you carry or wear it.",
        [DURATION()])
    ],
    illumination: [
      P("light", "Light", "A", 3,
        "Bright light springs from a target and fills the radius; a mobile target carries it along.",
        [RADIUS(), DURATION()]),
      P("darkness", "Darkness", "B", 4,
        "Darkness springs from a target and snuffs out all light in the radius. Darkness overrides Light.",
        [RADIUS(), DURATION()]),
      P("shockBolt", "Shock Bolt", "C", 3,
        "A bolt of lightning leaps from your hand.",
        [TARGETS(), DAMAGE(), HEAVY_WEAPON(), BREACHING()], { attack: true }),
      P("aura", "Aura", "D", 18,
        "The targets glow with a bright aura: −2 to every attack against them.",
        [TARGETS()]),
      P("utterlight", "Utterlight", "E", 10,
        "Light that overpowers Darkness and any other magical darkness.",
        [RADIUS(), DURATION()]),
      P("lightningArc", "Lightning Arc", "F", 8,
        "Arcs of lightning strike everyone nearby.",
        [RADIUS(), DAMAGE(), HEAVY_WEAPON(), BREACHING()], { attack: true })
    ],
    lore: [
      P("bolsterKnowledge", "Bolster Knowledge", "A", 8, "Advantage on one Knowledge skill."),
      P("languageLore", "Language Lore", "B", 11, "Identify a spoken or written language: what it is and who speaks it."),
      P("itemAssessment", "Item Assessment", "C", 11,
        "Learn the value and special characteristics of an item you touch, and any common magical properties."),
      P("deathsLore", "Death's Lore", "D", 21, "Learn of the significant deaths tied to an item, most recent first."),
      P("originsLore", "Origin's Lore", "E", 31, "Learn who made an item, their ancestry, who they were, and where it was made."),
      P("mindsLore", "Mind's Lore", "F", 8,
        "Search a person's mind for specific information; if it's there, you learn it.",
        [RESIST(), HOW_FAR_BACK()])
    ],
    symbols: [
      P("analyzeSymbol", "Analyze Symbol", "A", 6, "Learn what spell a symbol casts and what triggers it."),
      P("symbolOfFear", "Symbol of Fear", "B", 9,
        "The symbol frightens the target into fleeing from it.",
        [DURATION(), RESIST()]),
      P("inscribeSymbol", "Inscribe Symbol", "C", 21,
        "Inscribe a symbol in solid material with a trigger you're immune to. Also pay the CP of the spell it holds."),
      P("symbolOfPain", "Symbol of Pain", "D", 12,
        "The symbol causes intense pain: the target takes wound damage when it is set off.",
        [DURATION(), RESIST()]),
      P("breakSymbol", "Break Symbol", "E", 21,
        "Dispel a spell from an existing symbol. Symbols resist at d8+4.",
        [RESIST()]),
      P("livingCanvas", "Living Canvas", "F", 31,
        "Inscribe symbols onto a living canvas, triggered by a phrase.")
    ],
    transformation: [
      P("transformIntoPlant", "Transform into Plant", "A", 8,
        "Become a plant, hiding in plain sight without moving. You keep your mind.", [DURATION()], { self: true }),
      P("transformIntoAnimal", "Transform into Animal", "B", 12,
        "Become an animal with its physical traits. You keep your mind.", [DURATION()], { self: true }),
      P("kindTransformation", "Kind Transformation", "C", 18,
        "Look like a random member of another ancestry (not a specific person).", [DURATION()], { self: true }),
      P("transformIntoMonster", "Transform into Monster", "D", 20,
        "Become a monster with its physical traits. You keep your mind.", [DURATION()], { self: true }),
      P("balefulTransformIntoAnimal", "Baleful Transform into Animal", "E", 20,
        "On a failed Mind check the target becomes a harmless animal. If the animal dies, the original form returns, fully aware.",
        [DURATION(), RESIST()], mind),
      P("cloneTransformation", "Clone Transformation", "F", 28,
        "Look like a specific member of any ancestry.", [DURATION()], { self: true })
    ],
    water: [
      P("condensation", "Condensation", "A", 8,
        "Condense a cubic yard of water from the air into your hands, ready to pour into a container."),
      P("gills", "Gills", "B", 12,
        "Grow gills along your neck: breathe air and water.", [DURATION()], { self: true }),
      P("waterBolt", "Water Bolt", "C", 3,
        "Hurl a bolt of water at a target.",
        [TARGETS(), DAMAGE(), HEAVY_WEAPON(), BREACHING()], { attack: true }),
      P("callRain", "Call Rain", "D", 21, "Rain clouds gather and the area gets a short downpour."),
      P("waterWall", "Water Wall", "E", 13,
        "A wall of water: −4 to all actions moving through it, −6 to ranged attacks through it.",
        [DURATION(), WALL_SIZE()]),
      P("engulf", "Engulf", "F", 6,
        "Water engulfs the targets, putting out flames; they risk drowning.",
        [TARGETS(), DURATION(), RESIST()])
    ]
  },

  /* ----------------------------- Of Divine (pp. 28–33) ---------------------------- */
  deity: {
    body: [
      P("stabilize", "Stabilize", "A", 11, "The target is stabilized and no longer dying: the scar counter stops."),
      P("resistance", "Resistance", "B", 10,
        "The target is bolstered against disease and poison: +2 to Fortitude checks.", [DURATION()]),
      P("healing", "Healing", "C", 6, "The targets heal wounds.", [TARGETS(), HEALS()]),
      P("bolsterFinesseMight", "Bolster Finesse/Might", "D", 8,
        "Advantage on one Finesse or Might skill.", [TARGETS()]),
      P("purification", "Purification", "E", 8,
        "Cleanse one poison or disease running its course through each target.", [TARGETS()]),
      P("regeneration", "Regeneration", "F", 22,
        "Over the course of a day, lost limbs regrow to their original state.", [TARGETS()])
    ],
    fauna: [
      P("animalLocation", "Animal Location", "A", 8,
        "Know the general direction (cardinal only) of a specific kind of animal nearby.", [DURATION()]),
      P("animalTongues", "Animal Tongues", "B", 11,
        "Speak one animal's language; it understands but needn't answer.", [DURATION()]),
      P("befriend", "Befriend", "C", 13,
        "The animal is friendly toward you, but not under your control. Resisted with Mind.",
        [DURATION(), RESIST()], mind),
      P("animalControl", "Animal Control", "D", 21,
        "Control one animal's actions, even into danger. Resisted with Mind.",
        [DURATION(), RESIST()], mind),
      P("animalCall", "Animal Call", "E", 13,
        "Summon a specific animal you know; if it's in range, it comes to your side.", [DURATION()]),
      P("animalSummons", "Animal Summons", "F", 24,
        "Summon an animal common to the region to your side.", [DURATION()])
    ],
    flora: [
      P("plantLocation", "Plant Location", "A", 8,
        "Know the general direction (cardinal only) of a specific kind of plant nearby.", [DURATION()]),
      P("plantTongues", "Plant Tongues", "B", 11,
        "Speak one plant's language; it understands but needn't answer.", [DURATION()]),
      P("firestop", "Firestop", "C", 21, "Put out any fire burning a plant."),
      P("plantControl", "Plant Control", "D", 16,
        "Control one plant's branches (it can't move). Resisted with Mind if the plant has one; otherwise it just works.",
        [DURATION(), RESIST()], mind),
      P("growth", "Growth", "E", 16,
        "The plant grows inches while you concentrate.", [DURATION()]),
      P("plantWarrior", "Plant Warrior", "F", 10,
        "The plant animates, walking on its roots and clubbing with its branches.",
        [DURATION(), STATS(), DAMAGE()], { weapon: true })
    ],
    mind: [
      P("detectPossession", "Detect Possession", "A", 11, "Inspect a target to see if an evil spirit possesses it."),
      P("calming", "Calming", "B", 8,
        "Humanoids take no aggressive action unless provoked. Resisted with Mind.",
        [DURATION(), RESIST()], mind),
      P("sleep", "Sleep", "C", 11,
        "Humanoids sit and fall asleep, waking naturally afterwards or to loud noise or shaking. Resisted with Mind.",
        [DURATION(), RESIST()], mind),
      P("bolsterCharmIntellect", "Bolster Charm/Intellect", "D", 8,
        "Advantage on one Charm or Intellect skill.", [TARGETS()]),
      P("banishPossession", "Banish Possession", "E", 15,
        "Expel an evil spirit from the target's mind.", [RESIST()]),
      P("dreams", "Dreams", "F", 25,
        "Dream about a matter important to you and receive divine direction on solving it.")
    ],
    paths: [
      P("guess", "Guess", "A", 11,
        "Facing an equally likely choice of way, the GM rolls 2d6 of different colors (left/yes, right/no); the higher one answers."),
      P("pathfinder", "Pathfinder", "B", 21, "Learn where any paths lie within Very Far range, animal trails or paved roads."),
      P("guidance", "Guidance", "C", 21, "Receive subtle hints toward your deity's goal, always hidden in your deity's form."),
      P("memorysPath", "Memory's Path", "D", 15,
        "Remember the exact route you traveled, even without one or more senses (e.g. blindfolded).", [DURATION()]),
      P("location", "Location", "E", 19,
        "Know the direction (cardinal only, not a path) to an object or place you've been before.", [DURATION()]),
      P("finding", "Finding", "F", 25,
        "Know the direction and path to an object or place you've seen: out of a maze, for example.", [DURATION()])
    ],
    planar: [
      P("identifyUndead", "Identify Undead", "A", 5, "Identify what kind of undead a creature is."),
      P("identifyLesserDemon", "Identify Lesser Demon", "B", 5, "Identify what kind of lesser demon a creature is."),
      P("repelUndead", "Repel Undead", "C", 8,
        "Strike fear into undead, driving them from your sight. Resisted with Mind.",
        [DURATION(), RESIST()], mind),
      P("repelLesserDemon", "Repel Lesser Demon", "D", 10,
        "Strike fear into lesser demons, making them flee. Resisted with Mind.",
        [DURATION(), RESIST()], mind),
      P("destroyUndead", "Destroy Undead", "E", 14,
        "Lesser undead are destroyed on contact; greater undead at least take damage. Resisted with Mind.",
        [RESIST()], mind),
      P("banishLesserDemon", "Banish Lesser Demon", "F", 16,
        "Send a lesser demon back to the pits of hell. Resisted with Mind.",
        [RESIST()], mind)
    ],
    spirit: [
      P("preservation", "Preservation", "A", 11, "A dead body is preserved from decay until a resurrection is cast over it.",
        [DURATION()]),
      P("invokeFear", "Invoke Fear", "B", 8,
        "The target is overwhelmed with fear of the divine and must run from you on its next action.",
        [DURATION(), RESIST()]),
      P("deathsTale", "Death's Tale", "C", 21, "Receive a vision of the circumstances around one dead person's body."),
      P("lifekeeping", "Lifekeeping", "D", 21,
        "The target is spared from dying until healing magic restores it. Natural healing and medicine don't work.",
        [DURATION()]),
      P("restoreAttribute", "Restore Attribute", "E", 31,
        "A target who lost attributes to scars or undead attacks gets one die size back. It won't restore Power lost to enchanting."),
      P("resurrection", "Resurrection", "F", 41,
        "Bring the dead back to life, as long as the body is whole (Preservation cast on it).")
    ]
  }
};
