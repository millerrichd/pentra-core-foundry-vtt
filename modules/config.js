/**
 * Static rules data for Pentra: Five-Dice Engine (Core v0.4).
 * Everything the rest of the system needs to know about the rulebook's tables lives here.
 */
export const PENTRA = {};

/** Default target number for non-combat checks: Routine. */
PENTRA.defaultTN = 9;

/** Target numbers (core v0.7): spaced by 3 from Routine (9) to Near Impossible (30). Any character can attempt any. */
PENTRA.difficulties = {
  routine: { label: "PENTRA.Difficulty.routine", tn: 9 },
  stressed: { label: "PENTRA.Difficulty.stressed", tn: 12 },
  challenging: { label: "PENTRA.Difficulty.challenging", tn: 15 },
  advanced: { label: "PENTRA.Difficulty.advanced", tn: 18 },
  hardcore: { label: "PENTRA.Difficulty.hardcore", tn: 21 },
  exceptional: { label: "PENTRA.Difficulty.exceptional", tn: 24 },
  extraordinary: { label: "PENTRA.Difficulty.extraordinary", tn: 27 },
  nearImpossible: { label: "PENTRA.Difficulty.nearImpossible", tn: 30 }
};
/** Resistances can only be Routine or Stressed: nothing but advantage can be added to a resistance check. */
/** Resistances (core v0.15): Challenging and Advanced can be chosen, but only advantage can reach them (max 12 + d6). */
PENTRA.resistanceDifficulties = ["routine", "stressed", "challenging", "advanced"];

/** Assistance: each helper (1 Edge) adds their skill rank, to a combined maximum of +6. */
PENTRA.maxAssistance = 6;

/** Maximum Edge a character can hold in a session. */
PENTRA.maxEdge = 6;

/**
 * Attribute / Resistance ladder. The stored value is a rank 0-4; the die and bonus always sum to 12.
 * d12+0 -> d10+2 -> d8+4 -> d6+6 -> d4+8
 */
PENTRA.attributeRanks = [
  { die: 12, bonus: 0 },
  { die: 10, bonus: 2 },
  { die: 8, bonus: 4 },
  { die: 6, bonus: 6 },
  { die: 4, bonus: 8 }
];
PENTRA.maxAttributeRank = 4;
/** No attribute may start higher than d8+4 at character creation. */
PENTRA.maxStartingAttributeRank = 2;

/** Usage-die ladder (0 means depleted / broken). */
PENTRA.usageDice = [0, 4, 6, 8, 10, 12];

PENTRA.attributes = {
  charm: "PENTRA.Attribute.charm",
  finesse: "PENTRA.Attribute.finesse",
  intellect: "PENTRA.Attribute.intellect",
  knowledge: "PENTRA.Attribute.knowledge",
  might: "PENTRA.Attribute.might",
  /** Power (core v0.12): metaphysical power that fuels spells. Setting books supply its skills. */
  power: "PENTRA.Attribute.power"
};

PENTRA.resistances = {
  fortitude: "PENTRA.Resistance.fortitude",
  mind: "PENTRA.Resistance.mind",
  reflex: "PENTRA.Resistance.reflex"
};

/** Poison strength (core: weak 1 Wound, moderate 2, deadly 3), resisted with a Routine Fortitude check. */
PENTRA.poisons = {
  0: "PENTRA.Poison.none",
  1: "PENTRA.Poison.weak",
  2: "PENTRA.Poison.moderate",
  3: "PENTRA.Poison.deadly"
};

/**
 * Creature abilities (an NPC's special attacks and traits). "resist": used from the sheet, every target makes a
 * resistance check and suffers on a failure (breath weapons, gazes). The rest are passive and automatic.
 */
PENTRA.abilityKinds = {
  resist: "PENTRA.Ability.Kind.resist",
  regeneration: "PENTRA.Ability.Kind.regeneration",
  halveWounds: "PENTRA.Ability.Kind.halveWounds",
  passive: "PENTRA.Ability.Kind.passive"
};

/** Skills keyed by id, each mapped to its governing attribute. Languages are handled separately. */
PENTRA.skills = {
  // Charm
  animal_handling: { attribute: "charm", label: "PENTRA.Skill.animal_handling" },
  deception: { attribute: "charm", label: "PENTRA.Skill.deception" },
  insight: { attribute: "charm", label: "PENTRA.Skill.insight" },
  intimidation: { attribute: "charm", label: "PENTRA.Skill.intimidation" },
  leadership: { attribute: "charm", label: "PENTRA.Skill.leadership" },
  performance: { attribute: "charm", label: "PENTRA.Skill.performance" },
  persuasion: { attribute: "charm", label: "PENTRA.Skill.persuasion" },
  // Finesse
  acrobatics: { attribute: "finesse", label: "PENTRA.Skill.acrobatics" },
  boating: { attribute: "finesse", label: "PENTRA.Skill.boating" },
  driving: { attribute: "finesse", label: "PENTRA.Skill.driving" },
  heavy_weapons: { attribute: "finesse", label: "PENTRA.Skill.heavy_weapons" },
  locks_traps: { attribute: "finesse", label: "PENTRA.Skill.locks_traps" },
  piloting: { attribute: "finesse", label: "PENTRA.Skill.piloting" },
  riding: { attribute: "finesse", label: "PENTRA.Skill.riding" },
  shooting: { attribute: "finesse", label: "PENTRA.Skill.shooting" },
  sleight_of_hand: { attribute: "finesse", label: "PENTRA.Skill.sleight_of_hand" },
  sneaking: { attribute: "finesse", label: "PENTRA.Skill.sneaking" },
  // Intellect
  assess_enemy: { attribute: "intellect", label: "PENTRA.Skill.assess_enemy" },
  awareness: { attribute: "intellect", label: "PENTRA.Skill.awareness" },
  crafting: { attribute: "intellect", label: "PENTRA.Skill.crafting" },
  disguise: { attribute: "intellect", label: "PENTRA.Skill.disguise" },
  electronics: { attribute: "intellect", label: "PENTRA.Skill.electronics" },
  etiquette: { attribute: "intellect", label: "PENTRA.Skill.etiquette" },
  evaluate: { attribute: "intellect", label: "PENTRA.Skill.evaluate" },
  hacking: { attribute: "intellect", label: "PENTRA.Skill.hacking" },
  mechanics: { attribute: "intellect", label: "PENTRA.Skill.mechanics" },
  medicine: { attribute: "intellect", label: "PENTRA.Skill.medicine" },
  survival: { attribute: "intellect", label: "PENTRA.Skill.survival" },
  // Knowledge
  academics: { attribute: "knowledge", label: "PENTRA.Skill.academics" },
  general_knowledge: { attribute: "knowledge", label: "PENTRA.Skill.general_knowledge" },
  occult: { attribute: "knowledge", label: "PENTRA.Skill.occult" },
  research: { attribute: "knowledge", label: "PENTRA.Skill.research" },
  science: { attribute: "knowledge", label: "PENTRA.Skill.science" },
  streetwise: { attribute: "knowledge", label: "PENTRA.Skill.streetwise" },
  // Might
  athletics: { attribute: "might", label: "PENTRA.Skill.athletics" },
  martial_arts: { attribute: "might", label: "PENTRA.Skill.martial_arts" },
  melee_weapons: { attribute: "might", label: "PENTRA.Skill.melee_weapons" },
  thrown: { attribute: "might", label: "PENTRA.Skill.thrown" }
};
PENTRA.maxSkill = 6;
PENTRA.startingSkillPoints = 30;
PENTRA.maxStartingSkill = 3;
PENTRA.nativeLanguageRank = 4;

/** Skills that can be used to make attacks. */
PENTRA.attackSkills = ["melee_weapons", "martial_arts", "shooting", "thrown", "heavy_weapons"];

/** Work a Gig (city downtime): the Resource Die reward paid for a successful check at each difficulty. */
PENTRA.gigRewards = {
  routine: { die: 4, multiplier: 1 },
  stressed: { die: 4, multiplier: 2 },
  challenging: { die: 6, multiplier: 1 },
  advanced: { die: 6, multiplier: 2 },
  hardcore: { die: 8, multiplier: 1 },
  exceptional: { die: 8, multiplier: 2 },
  extraordinary: { die: 10, multiplier: 1 },
  nearImpossible: { die: 10, multiplier: 2 }
};

/** Skills used for the Socialize downtime action. */
PENTRA.socialSkills = ["deception", "intimidation", "leadership", "persuasion"];

/**
 * Traits that hindrances and talents can modify. `type: "die"` deltas are die steps, `"number"` deltas are points.
 * `base` is the rulebook default.
 */
PENTRA.traits = {
  deathDie: { label: "PENTRA.Trait.deathDie", type: "die", base: 12 },
  durabilityDie: { label: "PENTRA.Trait.durabilityDie", type: "die", base: 8 },
  edge: { label: "PENTRA.Trait.edge", type: "number", base: 2 },
  evasion: { label: "PENTRA.Trait.evasion", type: "number", base: 12 },
  health: { label: "PENTRA.Trait.health", type: "number", base: 12 },
  initiativeDie: { label: "PENTRA.Trait.initiativeDie", type: "die", base: 6 },
  resourceDie: { label: "PENTRA.Trait.resourceDie", type: "die", base: 6 },
  drainDie: { label: "PENTRA.Trait.drainDie", type: "die", base: 8 }
};

/** Weapon damage increments. */
PENTRA.increments = {
  odd: "PENTRA.Increment.odd",
  even: "PENTRA.Increment.even",
  every: "PENTRA.Increment.every"
};

/** Personal range bands, in order. */
PENTRA.rangeBands = {
  melee: "PENTRA.Range.melee",
  veryClose: "PENTRA.Range.veryClose",
  close: "PENTRA.Range.close",
  far: "PENTRA.Range.far",
  veryFar: "PENTRA.Range.veryFar",
  outOfRange: "PENTRA.Range.outOfRange"
};

PENTRA.weaponCategories = {
  melee: "PENTRA.WeaponCategory.melee",
  ranged: "PENTRA.WeaponCategory.ranged",
  vehicle: "PENTRA.WeaponCategory.vehicle"
};

PENTRA.vehicleCategories = {
  air: "PENTRA.VehicleCategory.air",
  land: "PENTRA.VehicleCategory.land",
  sea: "PENTRA.VehicleCategory.sea",
  mount: "PENTRA.VehicleCategory.mount"
};

/** The skill a vehicle's driver rolls, by vehicle type. */
PENTRA.vehicleSkills = {
  air: "piloting",
  land: "driving",
  sea: "boating",
  mount: "riding"
};

/** Firing weapons from a vehicle (driver and passengers) is -1 on top of other penalties. */
PENTRA.vehicleFirePenalty = -1;
/** Weapons fired from a vehicle that pushed this round. */
PENTRA.pushFirePenalty = -2;

/** Item sizes and how many "normal" carry slots each consumes. */
PENTRA.sizes = {
  tiny: { label: "PENTRA.Size.tiny", slots: 0.25 },
  small: { label: "PENTRA.Size.small", slots: 0.5 },
  normal: { label: "PENTRA.Size.normal", slots: 1 },
  large: { label: "PENTRA.Size.large", slots: 2 }
};
PENTRA.carrySlots = 6;

/**
 * Strength Class (core v0.10): how much a creature can lift, push and hit with its body. It matches Size unless a
 * stat block, ancestry or gear (an Edgeliner exoskeleton) says otherwise. Extra base wounds on melee weapons and
 * Martial Arts by Strength Class; Small and Medium are the base.
 */
PENTRA.strengthWounds = { tiny: -1, small: 0, medium: 0, large: 1, huge: 2, massive: 4 };
/** Strength Class tasks: a class above the task lowers the difficulty one tier each (to three); one below raises it a tier; two or more below can't be done by unaided strength. */
PENTRA.strengthTierShift = { maxEasier: 3, harder: 1, impossibleBelow: 2 };

/** Creature / vehicle size classes. */
PENTRA.creatureSizes = {
  tiny: "PENTRA.CreatureSize.tiny",
  small: "PENTRA.CreatureSize.small",
  medium: "PENTRA.CreatureSize.medium",
  large: "PENTRA.CreatureSize.large",
  huge: "PENTRA.CreatureSize.huge",
  massive: "PENTRA.CreatureSize.massive"
};

/** Hit locations: attack modifier, and the letter used by armor coverage codes (ALTH). */
PENTRA.hitLocations = {
  torso: { label: "PENTRA.Location.torso", modifier: 0, code: "T" },
  arms: { label: "PENTRA.Location.arms", modifier: -1, code: "A" },
  legs: { label: "PENTRA.Location.legs", modifier: -2, code: "L" },
  head: { label: "PENTRA.Location.head", modifier: -4, code: "H" }
};

/** Martial Arts unarmed damage by skill rank (index = rank). */
PENTRA.martialArts = [
  { wounds: 1, increment: "odd" },
  { wounds: 1, increment: "odd" },
  { wounds: 1, increment: "even" },
  { wounds: 1, increment: "even" },
  { wounds: 2, increment: "odd" },
  { wounds: 2, increment: "even" },
  { wounds: 2, increment: "every" }
];

/** Wounds healed by a successful Medicine check, by Medicine rank (index = rank). */
PENTRA.medicineHealing = [1, 1, 1, 1, 2, 2, 3];

/** Whether city downtime uses lifestyles (a setting can turn them off: Z-World has none). */
PENTRA.useLifestyles = true;

/** Downtime lifestyles and their Resource Die cost. */
PENTRA.lifestyles = {
  street: { label: "PENTRA.Lifestyle.street", die: 0 },
  low: { label: "PENTRA.Lifestyle.low", die: 4 },
  middle: { label: "PENTRA.Lifestyle.middle", die: 6 },
  high: { label: "PENTRA.Lifestyle.high", die: 8 },
  luxury: { label: "PENTRA.Lifestyle.luxury", die: 10 },
  extremeLuxury: { label: "PENTRA.Lifestyle.extremeLuxury", die: 12 }
};

/** Common attack modifiers offered as quick picks in the roll dialog. */
PENTRA.situationalModifiers = {
  cover: {
    label: "PENTRA.Modifier.cover",
    options: {
      0: "PENTRA.Modifier.none",
      "-1": "PENTRA.Modifier.partialSoft",
      "-2": "PENTRA.Modifier.partialHard",
      "-3": "PENTRA.Modifier.fullSoft",
      "-4": "PENTRA.Modifier.fullHard"
    }
  },
  light: {
    label: "PENTRA.Modifier.light",
    options: {
      0: "PENTRA.Modifier.none",
      "-1": "PENTRA.Modifier.dim",
      "-2": "PENTRA.Modifier.darkness",
      "-3": "PENTRA.Modifier.blind"
    }
  }
};

/** Status effects from the rulebook. */
PENTRA.statusEffects = [
  { id: "shaken", name: "PENTRA.Status.shaken", img: "icons/svg/daze.svg" },
  { id: "burning", name: "PENTRA.Status.burning", img: "icons/svg/fire.svg" },
  { id: "poisoned", name: "PENTRA.Status.poisoned", img: "icons/svg/poison.svg" },
  { id: "diseased", name: "PENTRA.Status.diseased", img: "icons/svg/biohazard.svg" },
  { id: "restrained", name: "PENTRA.Status.restrained", img: "icons/svg/net.svg" },
  { id: "headWound", name: "PENTRA.Status.headWound", img: "icons/svg/blood.svg" },
  { id: "legWound", name: "PENTRA.Status.legWound", img: "icons/svg/leg.svg" },
  { id: "running", name: "PENTRA.Status.running", img: "icons/svg/wingfoot.svg" },
  { id: "drowning", name: "PENTRA.Status.drowning", img: "icons/svg/waterfall.svg" },
  { id: "unconscious", name: "PENTRA.Status.unconscious", img: "icons/svg/unconscious.svg" },
  { id: "prone", name: "PENTRA.Status.prone", img: "icons/svg/falling.svg" },
  { id: "dead", name: "PENTRA.Status.dead", img: "icons/svg/skull.svg" }
];

/** Statuses that impose a flat -2 on all checks. */
PENTRA.penaltyStatuses = { shaken: -2, headWound: -2, running: -2 };

/** Underwater combat. */
PENTRA.underwater = {
  modes: {
    reduced: "PENTRA.Underwater.Mode.reduced",
    swing: "PENTRA.Underwater.Mode.swing",
    full: "PENTRA.Underwater.Mode.full",
    none: "PENTRA.Underwater.Mode.none"
  },
  /** Swinging weapons (swords, clubs, axes) fight the water's friction. */
  swingPenalty: -2,
  /** Drowning: -2 to everything except Athletics (swimming for the surface). */
  drowningPenalty: -2
};

/** Restrained: -2 to attacks with two-handed weapons (Evasion is also halved, in the data model). */
PENTRA.restrainedTwoHandedPenalty = -2;
