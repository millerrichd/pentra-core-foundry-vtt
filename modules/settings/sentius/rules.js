/**
 * Pure rules math for Sentius. No Foundry globals, so it runs under plain Node for the tests.
 */
import { SENTIUS, RATINGS, POWER_SKILLS } from "./config.js";
import { POWERS } from "./powers-data.js";

const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
const USAGE = [0, 4, 6, 8, 10, 12];

/** Move a die along d4…d12 (0 = depleted). Same ladder as the core rules. */
export function stepDie(faces, delta, { min = 0, max = 12 } = {}) {
  let i = USAGE.indexOf(Number(faces));
  if (i < 0) i = USAGE.findIndex(d => d >= faces);
  if (i < 0) i = USAGE.length - 1;
  return clamp(USAGE[clamp(i + delta, 0, USAGE.length - 1)], min, max);
}

/** Wounds from a roll: the base, plus one per odd/even/every number past the TN. Heavy doubles the base only (core v0.11); success wounds cap at +4 (core v0.12). 0 on a miss. */
export function countWounds({ base, increment, tn, total, heavy = false }) {
  if (total < tn) return 0;
  let extra = 0;
  for (let n = tn + 1; n <= total; n++) {
    if (increment === "every" || (increment === "odd" && n % 2 === 1) || (increment === "even" && n % 2 === 0)) extra++;
  }
  return base * (heavy ? 2 : 1) + Math.min(extra, 4); // success wounds cap at +4 (core v0.12)
}

/** Armor Piercing (core v0.13): each success past the +4 cap lowers the target's AR by 1 for this hit. 0 on a miss. */
export function armorPiercing({ increment, tn, total }) {
  if (total < tn) return 0;
  let extra = 0;
  for (let n = tn + 1; n <= total; n++) {
    if (increment === "every" || (increment === "odd" && n % 2 === 1) || (increment === "even" && n % 2 === 0)) extra++;
  }
  return Math.max(extra - 4, 0);
}

/* -------------------------------------------------------------------------- */
/*  Power construction (p. 9)                                                 */
/* -------------------------------------------------------------------------- */

/** +1 for every started 10 Construction Points (1–10: +1 … 41–50: +5). */
export const cpSteps = cp => Math.max(1, Math.ceil((Number(cp) || 0) / 10));

/** Target number to cast: 9 (7, +2 for "stressed"), +1 per started 10 CP (1–10 → 10, 11–20 → 11 … 41–50 → 14). */
export const powerTN = cp => SENTIUS.powerBaseTN + cpSteps(cp);

/** The Drain Die usage check fails on 1 to this (1–10 CP → 1–2, 11–20 → 1–3 …). */
export const drainTop = cp => 1 + cpSteps(cp);

/** Ratings a skill rank unlocks: rank 1 A, rank 2 A–B … rank 6 A–F. */
export const ratingsFor = rank => RATINGS.slice(0, clamp(Number(rank) || 0, 0, RATINGS.length));

/** The power lists a tradition can learn (Arcane: Of Arcane + Of Combined; Divine: Of Divine + Of Combined). */
export const traditionLists = tradition => SENTIUS.traditions[tradition]?.lists ?? [];

/** Can a character of this tradition learn this Power skill? */
export function skillOpen(skillKey, tradition) {
  const info = POWER_SKILLS[skillKey];
  return !!info && traditionLists(tradition).includes(info.list);
}

/** Picks as {groupKey: optionIndex}, numbers only (they round-trip through actor flags). */
export function normalizePicks(picks = {}) {
  return Object.fromEntries(Object.entries(picks ?? {}).filter(([, v]) => v !== null && typeof v !== "object").map(([k, v]) => [k, Number(v)]));
}

/**
 * A power, ready to build.
 * @param {string} skillKey  "arc_communication"
 * @param {string} powerId   "suggestion"
 * @returns {object|null}
 */
export function getPower(skillKey, powerId) {
  const info = POWER_SKILLS[skillKey];
  const def = info && POWERS[info.list][info.id]?.find(p => p.id === powerId);
  if (!def) return null;
  return {
    ...def, list: info.list, skill: skillKey, key: `${skillKey}.${powerId}`,
    groups: def.groups.map(g => ({ ...g, id: g.key }))
  };
}

/** Every power under a skill, A to F. */
export function skillPowers(skillKey) {
  const info = POWER_SKILLS[skillKey];
  return info ? POWERS[info.list][info.id] : [];
}

/** Picks with every group filled: the stored pick where it still exists, otherwise the cheapest option. */
export function completePicks(power, picks = {}) {
  const out = {};
  for (const g of power.groups) {
    const i = Number(picks[g.id]);
    out[g.id] = Number.isInteger(i) && i >= 0 && i < g.options.length ? i : 0;
  }
  return out;
}

/** Total Construction Points for a set of picks. */
export function constructionPoints(power, picks) {
  return power.groups.reduce((sum, g) => sum + (g.options[picks[g.id]]?.cp ?? 0), power.base ?? 0);
}

/** Everything the picked options do, merged (targets, radius, resist, duration, damage, armor…). */
export function powerEffects(power, picks) {
  const effects = {};
  for (const g of power.groups) Object.assign(effects, g.options[picks[g.id]]?.effect ?? {});
  if (effects.wounds && (power.attack || power.weapon)) {
    effects.damage = { wounds: effects.wounds, increment: effects.increment ?? "odd", heavy: !!effects.heavy, breaching: !!effects.breaching };
  }
  // A power that names its resistance but has no Resistance group (Vacuum, Choke) is resisted at +0.
  if (power.resist && effects.resist === undefined) effects.resist = 0;
  if (power.self) effects.self = true;
  return effects;
}

/** Human summary of the picks ("1 Target · +1 Bonus · 1 minute x PAB"). */
export function pickLabels(power, picks) {
  return power.groups.map(g => ({ group: g.label, option: g.options[picks[g.id]]?.label ?? "", cp: g.options[picks[g.id]]?.cp ?? 0 }));
}

/* -------------------------------------------------------------------------- */
/*  Casting                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Can this character cast the power at all? Returns a problem key, or null.
 * @param {object} power
 * @param {object} ctx  { tradition, rank, drainDie }
 */
export function castProblem(power, { tradition, rank, drainDie }) {
  if (!power) return "SENTIUS.Cast.NoPower";
  if (!tradition) return "SENTIUS.Cast.NoTradition";
  if (!skillOpen(power.skill, tradition)) return "SENTIUS.Cast.WrongTradition";
  if (!(Number(rank) > 0)) return "SENTIUS.Cast.Untrained";
  if (!ratingsFor(rank).includes(power.rating)) return "SENTIUS.Cast.RatingLocked";
  if (!drainDie) return "SENTIUS.Cast.Drained";
  return null;
}

/**
 * Chance (0–1) that 1d{die} + flat (± 1d6 with advantage) meets the target number.
 * @param {number} die
 * @param {number} flat       Attribute bonus + skill + modifiers
 * @param {number} tn
 * @param {-1|0|1} [advantage]
 */
export function successChance(die, flat, tn, advantage = 0) {
  let hits = 0, total = 0;
  const extra = advantage ? [1, 2, 3, 4, 5, 6].map(n => n * advantage) : [0];
  for (let d = 1; d <= die; d++) {
    for (const e of extra) {
      total++;
      if (d + flat + e >= tn) hits++;
    }
  }
  return total ? hits / total : 0;
}

/* -------------------------------------------------------------------------- */
/*  Enchanting (p. 8)                                                         */
/* -------------------------------------------------------------------------- */

/** What enchanting does to an item: a weapon gets +1 to hit, armor +1 AR. Nothing else can be enchanted. */
export const enchantKind = type => ({ weapon: "hit", armor: "ar" })[type] ?? null;

/**
 * Can this item be enchanted? A permanent enchantment can't be redone; a temporary one can be made permanent.
 * Making it permanent costs a level of Power, so Power must be above d12+0.
 * @param {object} item        { type, enchant: {permanent}|null }
 * @param {object} ctx         { tradition, powerRank, permanent }
 * @returns {string|null}      A problem key.
 */
export function enchantProblem(item, { tradition, powerRank, permanent }) {
  if (!tradition) return "SENTIUS.Enchant.NotCaster";
  if (!enchantKind(item?.type)) return "SENTIUS.Enchant.WrongItem";
  if (item.enchant?.permanent) return "SENTIUS.Enchant.Already";
  if (!permanent && item.enchant) return "SENTIUS.Enchant.AlreadyToday";
  if (permanent && !(Number(powerRank) > 0)) return "SENTIUS.Enchant.NoPowerToGive";
  return null;
}

/* -------------------------------------------------------------------------- */
/*  Shields (p. 7)                                                            */
/* -------------------------------------------------------------------------- */

/** "ALT" -> ["arms", "legs", "torso"]. */
export const coverageFrom = letters =>
  [...String(letters ?? "").toUpperCase()].map(c => SENTIUS.coverageLetters[c]).filter(Boolean);

/**
 * AR a blocking shield adds, per hit location.
 * @param {{ar: number, coverage: string}[]} shields  Carried shields the character is blocking with
 */
export function shieldArmor(shields) {
  const out = { torso: 0, arms: 0, legs: 0, head: 0 };
  for (const s of shields) for (const loc of coverageFrom(s.coverage)) out[loc] += Number(s.ar) || 0;
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Languages (p. 4)                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The language list once an ancestry arrives: the native entry is named for the ancestral tongue. With a trade
 * language rank above 0, the trade tongue is also granted for free at that rank, unless it already is the ancestral
 * tongue (Eltari, Caldien, Calari). Core v0.15 sets it to 0, so a granted copy from earlier is dropped.
 * @param {{name: string, value: number, native?: boolean, free?: boolean}[]} languages
 * @param {string} ancestral    Language key ("arni")
 * @param {object} [opts]
 * @param {Record<string,string>} [opts.names]   Display names by key
 * @param {number} [opts.nativeRank]
 * @returns {object[]} A new array.
 */
export function languagesForAncestry(languages, ancestral, { names = SENTIUS.languages, nativeRank = 4, tradeRank = SENTIUS.tradeLanguageRank } = {}) {
  const trade = names[SENTIUS.tradeLanguage];
  const nativeName = names[ancestral];
  if (!nativeName) return languages.map(l => ({ ...l }));
  let out = languages.map(l => ({ ...l }));
  let i = out.findIndex(l => l.native);
  if (i < 0 && out.length) i = 0;
  if (i < 0) {
    out.push({ name: nativeName, value: nativeRank, native: true, free: false });
    i = out.length - 1;
  }
  out[i] = { ...out[i], name: nativeName, native: true };
  const isTrade = l => l.name.trim().toLowerCase() === trade.toLowerCase();
  if (nativeName === trade || !(tradeRank > 0)) {
    // The trade tongue is native (or isn't granted): drop a granted copy (one the player paid for stays).
    out = out.filter((l, j) => j === i || !(isTrade(l) && l.free));
  } else if (!out.some((l, j) => j !== i && isTrade(l))) {
    out.push({ name: trade, value: tradeRank, native: false, free: true });
  }
  return out;
}
