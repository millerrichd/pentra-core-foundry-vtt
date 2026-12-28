/**
 * Static rules data for the Sentius setting (rulebook v0.5). Pure data: no Foundry globals, so it can be tested.
 */
import { POWERS } from "./powers-data.js";

export const SYSTEM = "pentra-core-foundry-vtt";
/** Flags, world settings, sockets and sheets use the core system's scope (this setting used to be its own module). */
export const MODULE = SYSTEM;
/** This setting's id in the core's list of settings (the world's "Setting" choice). */
export const SETTING_ID = "sentius";

export const SENTIUS = {};

/**
 * The three power lists (p. 5). Each skill in a list holds six powers, A to F.
 *  Of Arcane: the studious casters. Of Divine: the deities' followers. Of Combined: open to both.
 */
SENTIUS.powerLists = {
  arcane: { label: "SENTIUS.List.arcane", prefix: "arc_" },
  combined: { label: "SENTIUS.List.combined", prefix: "com_" },
  deity: { label: "SENTIUS.List.deity", prefix: "dei_" }
};

/**
 * The two Power talents (p. 4); a character may hold only one. Each unlocks its own list and Of Combined.
 */
SENTIUS.traditions = {
  arcane: { label: "SENTIUS.Tradition.arcane", lists: ["arcane", "combined"] },
  divine: { label: "SENTIUS.Tradition.divine", lists: ["deity", "combined"] },
  /** NPCs only (no Power talent gives it): creatures that cast from Of Combined alone, like the Bestiary's dragons. */
  combined: { label: "SENTIUS.Tradition.combined", lists: ["combined"], npcOnly: true }
};

/** Power ratings, in the order skill ranks unlock them: rank 1 A, rank 2 A–B … rank 6 A–F (p. 9). */
export const RATINGS = ["A", "B", "C", "D", "E", "F"];

/** Skill key ("arc_communication") -> { list, id }. */
export const POWER_SKILLS = Object.fromEntries(
  Object.entries(POWERS).flatMap(([list, skills]) =>
    Object.keys(skills).map(id => [`${SENTIUS.powerLists[list].prefix}${id}`, { list, id }]))
);

/** Every skill this module adds to the core list: the 22 Power skills (Occult is a core skill since core v0.12). */
export const NEW_SKILLS = {
  ...Object.fromEntries(Object.entries(POWER_SKILLS).map(([key, { list }]) => [key, {
    attribute: "power", label: `SENTIUS.Skill.${key}`, power: list
  }]))
};

/** Skills not used in Sentius (p. 5). */
/** Skills Sentius doesn't use: core v0.15 lists no Driving, Piloting, Electronics, Hacking or Science for it. */
export const REMOVED_SKILLS = ["driving", "piloting", "electronics", "hacking", "science"];

/**
 * Driving and Piloting are gone, so vehicles fall back on what a fantasy world has: carts and wagons are drawn by
 * animals (Riding), boats are Boating. Anything airborne would be a flying mount (Riding).
 */
SENTIUS.vehicleSkills = { land: "riding", air: "riding", sea: "boating", mount: "riding" };

/** The starting target number for powers; +1 for every started 10 Construction Points (p. 9). */
SENTIUS.powerBaseTN = 9;
/** Resisting a power: a flat resistance check against 12 (p. 9). */
SENTIUS.resistTN = 12;

/* -------------------------------------------------------------------------- */
/*  Languages (p. 4)                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Everyone knows their ancestral tongue at 4. Eltarus is the primary trade tongue, but since core v0.15 it isn't
 * granted for free: it's learned like any other language (a rank of 0 here grants nothing).
 */
SENTIUS.languages = {
  arni: "Arni",
  eltarus: "Eltarus",
  lynid: "Lynid",
  maupinese: "Maupinese",
  panmin: "Panmin",
  plisk: "Plisk",
  talmanen: "Talmanen"
};
SENTIUS.tradeLanguage = "eltarus";
SENTIUS.tradeLanguageRank = 0;

/* -------------------------------------------------------------------------- */
/*  Enchanting (p. 8)                                                         */
/* -------------------------------------------------------------------------- */

/** Work on a Project: a caster enchants a weapon (+1 to hit) or armor (+1 AR) until dawn, or for good. */
SENTIUS.enchantBonus = 1;

/* -------------------------------------------------------------------------- */
/*  Shields (p. 7)                                                            */
/* -------------------------------------------------------------------------- */

/** Hit locations a shield's AR letters cover: A arms, L legs, T torso, H head. */
SENTIUS.coverageLetters = { A: "arms", L: "legs", T: "torso", H: "head" };

/* -------------------------------------------------------------------------- */
/*  Deities (pp. 34–36)                                                       */
/* -------------------------------------------------------------------------- */

/** A Powers: Divine character worships one of them. Their titles and key takeaways, for the Powers tab. */
SENTIUS.deities = {
  balcu: {
    name: "Balcu", titles: ["The Master of the Dead", "The Lawbringer", "The Keeper of Knowledge"],
    takeaways: ["Hates undead.", "There is an afterlife for each person, and it can be different.", "Father of the gods.",
      "Knows everything that has happened but can't interact with that knowledge.",
      "Uses that knowledge to punish or reward a person in their afterlife.",
      "The law bringer, whom mortals use as a basis for what to do in the world."]
  },
  bregaid: {
    name: "Bregaid", titles: ["Master of the Craft", "The Arts", "Of Commerce"],
    takeaways: ["Inspires all craftsmen, whether for art or function.", "Praised for every transaction."]
  },
  dithne: {
    name: "Dithne", titles: ["Master of the Dark", "Of Cold", "Of Unlife"],
    takeaways: ["He is the dark side of the day/night cycle.", "His twin sister banishes him with her light.",
      "He creates undead before they can pass to his father's realm.", "He can resurrect, but prefers to make undead instead.",
      "His priests know Braille."]
  },
  fioleen: {
    name: "Fioleen", titles: ["Mistress of the Arcane", "Of Destruction", "The Void"],
    takeaways: ["Is dangerous and destructive.", "Viewed with caution because magic taps into unknown forces.",
      "Fuels her brother's rage, and thus shows her destructive nature."]
  },
  fodar: {
    name: "Fodar", titles: ["The Master of Oceans", "Of Storms", "Of Rage"],
    takeaways: ["Always angry.", "Prayed to for him to be calm."]
  },
  gaveen: {
    name: "Gaveen", titles: ["Mistress of the Light", "Of Fire", "Of Life"],
    takeaways: ["She is the light side of the day/night cycle.", "Her twin brother is the darkness of the day/night cycle.",
      "She spreads new life with each new day."]
  },
  guangal: {
    name: "Guangal", titles: ["The Master of War", "The Hunter", "The Judge"],
    takeaways: ["Master of all weapons.", "Looked up to for blessings before each hunt or battle.",
      "Passing a verdict does not usually require trial by combat."]
  },
  niagit: {
    name: "Niagit", titles: ["Of the Fauna", "Of the Flora", "Of the Earth"],
    takeaways: ["Made everything.", "Mother of the gods."]
  },
  teva: {
    name: "Teva", titles: ["The Mistress of Healing", "The Provider", "The Mistress of Beauty"],
    takeaways: ["Repairs wounds and illness.", "Provides for the people through food and coin.", "Always beautiful."]
  }
};
