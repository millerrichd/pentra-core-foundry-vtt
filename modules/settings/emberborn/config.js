/**
 * Emberborn tables. Page numbers refer to the Emberborn rules v0.3.
 */
export const SYSTEM = "pentra-core-foundry-vtt";
/** Flags, world settings, sockets and sheets use the core system's scope (this setting used to be its own module). */
export const MODULE = SYSTEM;
/** This setting's id in the core's list of settings (the world's "Setting" choice). */
export const SETTING_ID = "emberborn";

/** Skills that don't belong in the Before Common Era (p. 2). */
/** Skills that don't exist yet. Core v0.15 also drops Heavy Weapons and Shooting from Emberborn's list. */
export const REMOVED_SKILLS = ["driving", "piloting", "heavy_weapons", "locks_traps", "shooting", "electronics", "hacking", "academics", "science", "streetwise"];

export const EMBERBORN = {
  /** The clan at the start of every campaign: thirty clansmen (p. 2). */
  startingMembers: 30,

  /** Travel Points a day; each hex is six miles (p. 4). */
  travelPoints: 4,

  /** Movement cost to enter each terrain (p. 5) and what it offers a settlement, 0–3 (p. 7). */
  terrains: {
    plains: { cost: 1, water: 2, fertility: 3, game: 2, timber: 1, stone: 0, security: 1 },
    hills: { cost: 2, water: 1, fertility: 1, game: 2, timber: 2, stone: 1, security: 2 },
    forest: { cost: 2, water: 2, fertility: 1, game: 2, timber: 3, stone: 0, security: 1 },
    desert: { cost: 2, water: 0, fertility: 1, game: 1, timber: 1, stone: 1, security: 3 },
    wetlands: { cost: 3, water: 2, fertility: 1, game: 3, timber: 2, stone: 0, security: 1 },
    mountains: { cost: 4, water: 1, fertility: 0, game: 1, timber: 1, stone: 3, security: 3 },
    volcanic: { cost: 4, water: 0, fertility: 0, game: 1, timber: 0, stone: 3, security: 3 }
  },
  settlementAttributes: ["water", "fertility", "game", "timber", "stone", "security"],

  /**
   * Weather, rolled on a d12 at Dawn (p. 4): extra movement cost per hex, the Survival penalty to hunt and gather,
   * the Clan Condition penalty, and the die for keeping a carried flame alive (p. 6).
   */
  weather: {
    clear: { max: 4, travel: 0, hunt: 0, condition: 0, flame: 12 },
    lightRain: { max: 7, travel: 0, hunt: 0, condition: -1, flame: 10 },
    heavyRain: { max: 9, travel: 1, hunt: 0, condition: -1, flame: 6 },
    lightSnow: { max: 11, travel: 1, hunt: -1, condition: -2, flame: 10 },
    heavySnow: { max: 12, travel: 2, hunt: -1, condition: -2, flame: 6 }
  },

  /** Clan Condition: a d12 usage die rolled each morning; 1–2 (after weather) lowers it (p. 4). */
  conditionStart: 12,
  conditionRange: 2,

  /** Keeping a carried flame alive: a usage check against 1–2 each day (p. 6). */
  flameRange: 2,

  /**
   * Duties in the Wilderness Clock (p. 5). Each is a check made at the start of the day; `hunt` duties take the
   * weather's hunting penalty. `skills` lists the skills that can be used (the first is the default).
   */
  duties: {
    forage: { skills: ["survival"], difficulty: "routine", hunt: true, food: 2, icon: "fa-seedling" },
    smallGame: { skills: ["survival"], difficulty: "stressed", hunt: true, food: 4, icon: "fa-crow" },
    largeGame: { skills: ["survival"], difficulty: "challenging", hunt: true, food: 8, icon: "fa-horse-head" },
    materials: { skills: ["survival"], difficulty: "routine", hunt: true, timber: 3, icon: "fa-tree" },
    medicine: { skills: ["survival"], difficulty: "stressed", hunt: true, icon: "fa-leaf" },
    scout: { skills: ["survival"], difficulty: "stressed", icon: "fa-binoculars" },
    prepareCamp: { skills: ["survival"], difficulty: "stressed", icon: "fa-shield-halved" },
    tend: { skills: ["medicine"], difficulty: "stressed", trauma: true, icon: "fa-kit-medical" },
    inspire: { skills: ["persuasion", "deception", "intimidation", "performance"], difficulty: "challenging", icon: "fa-fire-flame-curved" },
    project: { skills: ["research", "crafting"], icon: "fa-hammer", needsProject: true }
  },

  /** Food: 1 Food Unit per 5 clan members, and the same for the heroes (p. 6). Leftovers spoil on 1–2 of a d6. */
  peoplePerFood: 5,
  spoilage: { die: 6, range: 2, loss: 2 },

  /** Minor discoveries, rolled on a d12 after a successful Survival check (p. 5). */
  discoveries: [
    { max: 4, key: "berries", food: 2 },
    { max: 7, key: "smallGame", food: 4 },
    { max: 9, key: "defensible" },
    { max: 11, key: "predator" },
    { max: 12, key: "herbs" }
  ],
  /** Each further day in the same tile makes the discovery check one step harder (p. 5). */
  discoveryLadder: ["routine", "stressed", "challenging", "advanced", "hardcore", "exceptional", "extraordinary", "nearImpossible"],

  /**
   * Nightfall (p. 6): a d12 usage die against 1–4. A defensible area or a fire lowers the range by 2 (minimum 1), a
   * predator area raises it by 2. An encounter resets the die to d12; a quiet night lowers it a size.
   */
  nightfall: { start: 12, range: 4, defensible: -2, predator: 2, fire: -2, min: 1, minDie: 4 },
  /** Night encounters, rolled on a d6 (p. 6). */
  encounters: [
    { max: 2, key: "lost" },
    { max: 4, key: "infested", food: -2 },
    { max: 6, key: "creature" }
  ],
  /** Night raids (p. 6): a d12 usage die each round against 1 to the creatures still standing. */
  raidStart: 12,

  /** Settlement Clock (p. 7): a week per turn; crews of clan members. */
  feedCrew: 5,
  guardCrew: 5,
  feed: { routine: 28, stressed: 56, challenging: 112 },
  /** The clan eats every day: seven shares a Settlement Turn (p. 8). */
  mealsPerWeek: 7,
  /**
   * Every four Settlement Turns (a month), each 2 Food Units in store draw a new member, if there's housing; a store
   * still in debt loses a member per Food Unit owed (p. 8).
   */
  populationEvery: 4,
  foodPerMigrant: 2,

  /** Houses: two clan members to a lean-to, four to a house (pp. 7–8). */
  housing: { leanTo: 2, housing: 4 },

  /**
   * Everything the clan can research or build (pp. 6–8). `die` is the project's target; `research` only projects
   * finish when the research is done; the others then need building (and can be built again, like shelters and
   * fields). `requires` are research keys that must be known first, `timber` is spent when building starts.
   */
  projects: {
    // Fire (p. 6): only researched, at the eternal flame.
    carryFire: { group: "fire", die: 4, researchOnly: true, needsFlame: true },
    makeFire: { group: "fire", die: 12, researchOnly: true, needsFlame: true },
    // Founding the settlement (p. 7).
    pyre: { group: "founding", die: 6, timber: 3 },
    leanTo: { group: "founding", die: 8, timber: 4, repeat: true },
    totem: { group: "founding", die: 6, timber: 3 },
    // Planting (p. 8): food every week once built.
    berries: { group: "planting", die: 4, food: 4, repeat: true },
    fruitTrees: { group: "planting", die: 6, food: 8, repeat: true },
    smallGameFarm: { group: "planting", die: 8, food: 8, repeat: true },
    wheat: { group: "planting", die: 10, food: 12, repeat: true },
    cattle: { group: "planting", die: 12, food: 16, repeat: true },
    // Tools (p. 8): research only. The Stone Hammer allows the rest.
    stoneHammer: { group: "tools", die: 4, researchOnly: true },
    flintKnife: { group: "tools", die: 6, researchOnly: true, requires: ["stoneHammer"] },
    flintAxe: { group: "tools", die: 8, researchOnly: true, requires: ["stoneHammer"] },
    flintSpear: { group: "tools", die: 10, researchOnly: true, requires: ["stoneHammer"] },
    stoneWheel: { group: "tools", die: 12, researchOnly: true, requires: ["stoneHammer"] },
    // Building materials (p. 8): research only.
    stackedRocks: { group: "materials", die: 4, researchOnly: true },
    leatherHides: { group: "materials", die: 6, researchOnly: true, requires: ["flintKnife"] },
    woodLogs: { group: "materials", die: 8, researchOnly: true, requires: ["flintAxe"] },
    clayBricks: { group: "materials", die: 10, researchOnly: true },
    stoneBlocks: { group: "materials", die: 12, researchOnly: true, requires: ["stoneWheel"] },
    // Buildings (p. 8).
    housing: { group: "buildings", die: 4, requires: ["stackedRocks"], repeat: true },
    barricades: { group: "buildings", die: 6, requires: ["woodLogs"] },
    brickOvens: { group: "buildings", die: 8, requires: ["clayBricks"] },
    granary: { group: "buildings", die: 10, requires: ["stoneBlocks"] },
    mill: { group: "buildings", die: 12, requires: ["stoneWheel"] }
  },
  projectGroups: ["fire", "founding", "planting", "tools", "materials", "buildings"],

  /** Building effects (p. 8). Brick Ovens add their bonus to each Wheat field. */
  barricadeBonus: 2,
  ovenBonus: 6,

  /** Gear that needs the clan's tool research before anyone can make or use it (p. 3). Item name → research key. */
  gearResearch: { "Flint Axe": "flintAxe", "Flint Knife": "flintKnife", "Flint Spear": "flintSpear", "Stone Hammer": "stoneHammer" },

  /** Core compendiums hidden in Emberborn: its own armor, weapons and kits are the only gear (p. 2), and there are no vehicles. */
  hiddenCorePacks: ["armor", "weapons", "field-kits", "vehicles", "vehicle-mods"],

  /** City downtime activities that need a modern world: no clinics and no paid work in the Before Common Era. */
  removedCityActions: ["visitClinic", "workGig"]
};
