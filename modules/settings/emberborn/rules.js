/**
 * Pure Emberborn rules math (no Foundry), unit tested in tests/rules.test.mjs.
 */
import { EMBERBORN as E } from "./config.js";

const DICE = [0, 4, 6, 8, 10, 12];

/** Step a die up or down by sizes (0 is depleted). */
export function stepDie(faces, delta, { min = 0, max = 12 } = {}) {
  const i = DICE.indexOf(Number(faces) || 0);
  const next = DICE[Math.min(Math.max((i < 0 ? 0 : i) + delta, 0), DICE.length - 1)];
  return Math.min(Math.max(next, min), max);
}

/** The first table row whose `max` covers the roll. */
const lookup = (rows, roll) => rows.find(r => roll <= r.max) ?? rows.at(-1);

/** Dawn weather from a d12 roll (p. 4). */
export function weatherFor(roll) {
  return Object.entries(E.weather).find(([, w]) => roll <= w.max)?.[0] ?? "heavySnow";
}

/**
 * The morning Clan Condition check (p. 4): roll the die, add the weather's penalty; 2 or lower lowers the clan's
 * health a size. At 0 the clan is lost.
 */
export function conditionCheck(die, roll, penalty = 0) {
  const total = roll + penalty;
  const dropped = total <= E.conditionRange;
  return { total, dropped, die: dropped ? stepDie(die, -1) : die };
}

/**
 * Tend Injured and Inspire Clan (p. 5): roll the current Clan Condition; on its top two faces it rises a size (to
 * d12 at most). An empty die can't be rolled: the clan is gone.
 */
export function conditionRaise(die, roll) {
  if (!die || die >= 12) return { raised: false, die };
  const raised = roll >= die - 1;
  return { raised, die: raised ? stepDie(die, 1) : die };
}

/**
 * Food Units eaten (p. 6): 1 a day per 5 clan members, plus 1 per 5 heroes. On an expedition only the heroes eat.
 * A Settlement Turn is a week: seven days' shares (p. 8).
 */
export function foodNeeded(members, heroes, { expedition = false, days = 1 } = {}) {
  const per = n => Math.ceil(Math.max(Number(n) || 0, 0) / E.peoplePerFood);
  return ((expedition ? 0 : per(members)) + per(heroes)) * days;
}

/**
 * Establish Camp (p. 6): eat, then roll the spoilage die for any leftovers (1–2 loses 2 Food Units). A granary
 * stops spoilage. `spoilRoll` is only used when there are leftovers.
 */
export function eat(food, needed, spoilRoll, { granary = false } = {}) {
  // A store in debt (the settlement's month, below) has nothing to eat, and the debt stays.
  const eaten = Math.max(Math.min(food, needed), 0);
  const short = needed - eaten;
  let left = food - eaten;
  const spoiled = !granary && left > 0 && spoilRoll <= E.spoilage.range;
  if (spoiled) left = Math.max(left - E.spoilage.loss, 0);
  return { eaten, short, spoiled, food: left };
}

/** Moving into a terrain: its cost plus the weather's (p. 5). */
export function travelCost(terrain, weather) {
  return (E.terrains[terrain]?.cost ?? 1) + (E.weather[weather]?.travel ?? 0);
}

/** The discovery check's difficulty on the nth day in a tile (1st day Routine, then a step harder each day). */
export function discoveryDifficulty(day) {
  const i = Math.min(Math.max((Number(day) || 1) - 1, 0), E.discoveryLadder.length - 1);
  return E.discoveryLadder[i];
}

/** A minor discovery from a d12 roll (p. 5). */
export function minorDiscovery(roll) {
  return lookup(E.discoveries, roll);
}

/** Nightfall range (p. 6): 1–4, −2 defensible, −2 fire, +2 predator area, never below 1. */
export function nightfallRange({ defensible = false, predator = false, fire = false } = {}) {
  const n = E.nightfall;
  let range = n.range;
  if (defensible) range += n.defensible;
  if (fire) range += n.fire;
  if (predator) range += n.predator;
  return Math.max(range, n.min);
}

/**
 * The Nightfall check (p. 6): a roll in range means an encounter and the die resets to d12; otherwise it lowers a
 * size (an encounter grows likelier every quiet night). It never drops below a d4.
 */
export function nightfall(die, roll, range) {
  const encounter = roll <= range;
  return { encounter, die: encounter ? E.nightfall.start : stepDie(die, -1, { min: E.nightfall.minDie }) };
}

/** A night encounter from a d6 roll (p. 6). */
export function encounterFor(roll) {
  return lookup(E.encounters, roll);
}

/**
 * Combat at Night (p. 6): at the end of each round roll the raid die against 1 to the creatures still alive. In
 * range it lowers a size; at 0 the creatures carry off a clan member.
 */
export function raidRound(die, roll, alive) {
  const reduced = alive > 0 && roll <= alive;
  const next = reduced ? stepDie(die, -1) : die;
  return { reduced, die: next, taken: reduced && next === 0 };
}

/** Keeping a carried flame (p. 6): the weather's die against 1–2. */
export function flameDie(weather) {
  return E.weather[weather]?.flame ?? 12;
}

/** Shelters needed for the clan (p. 7), and the space the built ones give (lean-tos hold 2, houses 4). */
export function housingSpace(buildings = {}) {
  return (buildings.leanTo ?? 0) * E.housing.leanTo + (buildings.housing ?? 0) * E.housing.housing;
}

/** The settlement is established (p. 7): a Communal Pyre, a Totem Pillar and room for the whole clan. */
export function settlementReady(buildings = {}, members = 0) {
  return (buildings.pyre ?? 0) > 0 && (buildings.totem ?? 0) > 0 && housingSpace(buildings) >= members;
}

/** Crew for directing a project (p. 8): half the project's die in clan members. */
export function projectCrew(die) {
  return Math.ceil((Number(die) || 0) / 2);
}

/** Can the clan start this project? Returns the missing research keys (empty when it can). */
export function missingResearch(key, known = {}) {
  return (E.projects[key]?.requires ?? []).filter(r => !known[r]);
}

/**
 * Food the settlement produces in a week (p. 8): each planting's output, +6 per Wheat field with Brick Ovens, and a
 * Mill doubles it. `extra` is food brought in this week (Feed the People), which the Mill doubles too.
 */
export function weeklyFood(buildings = {}, extra = 0) {
  let food = extra;
  for (const [key, p] of Object.entries(E.projects)) {
    if (p.group === "planting") food += (buildings[key] ?? 0) * p.food;
  }
  if ((buildings.brickOvens ?? 0) > 0) food += (buildings.wheat ?? 0) * E.ovenBonus;
  if ((buildings.mill ?? 0) > 0) food *= 2;
  return food;
}

/**
 * The settlement's weekly meal (p. 8): the week's food comes out of the store, which may go into debt. Debt is
 * only settled at the end of the month, so the clan can go hungry a week or two and catch up. Leftovers may spoil.
 */
export function settlementMeal(food, needed, spoilRoll, { granary = false } = {}) {
  const after = food - needed;
  const spoiled = !granary && after > 0 && spoilRoll <= E.spoilage.range;
  return { food: spoiled ? Math.max(after - E.spoilage.loss, 0) : after, spoiled };
}

/**
 * The end of the month (p. 8). Still in debt: every Food Unit owed is a member who leaves, and the debt is gone.
 * In surplus: every 2 Food Units draw a new member, who eats those 2, as long as there's empty housing for them.
 */
export function monthEnd({ food, members, space }) {
  if (food < 0) {
    const leave = Math.min(-food, members);
    return { food: 0, members: members - leave, leave, join: 0 };
  }
  const join = Math.min(Math.floor(food / E.foodPerMigrant), Math.max(space - members, 0));
  return { food: food - join * E.foodPerMigrant, members: members + join, leave: 0, join };
}

/** Whether a Settlement Turn ends with a population change. */
export function populationDue(turn) {
  return turn > 0 && turn % E.populationEvery === 0;
}
