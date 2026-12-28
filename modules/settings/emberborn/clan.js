/**
 * The clan (pp. 4–8): one shared record for the world, kept in a world setting that only the GM writes. Players roll
 * their own duties; the outcome goes to the active GM's client, which applies it. Everything the Wilderness Clock and
 * the Settlement Clock do to the clan lives here.
 */
import { CoreRules, Rolls } from "./core.js";
import { EMBERBORN as E, MODULE, SYSTEM } from "./config.js";
import * as R from "./rules.js";

export const SETTING = "clan";
const SOCKET = `system.${MODULE}`;
const LOG_LIMIT = 40;
const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);
const die = faces => CoreRules.formatDie(faces);
const { renderTemplate } = foundry.applications.handlebars;
const { DialogV2 } = foundry.applications.api;

/* -------------------------------------------------------------------------- */
/*  State                                                                     */
/* -------------------------------------------------------------------------- */

export function defaultState() {
  return {
    phase: "wilderness",
    day: 0,
    /** Settlement Turns completed. */
    turn: 0,
    members: E.startingMembers,
    food: 0,
    timber: 0,
    condition: E.conditionStart,
    weather: null,
    travelLeft: E.travelPoints,
    terrain: "forest",
    daysInTile: 0,
    /** GM: an exceptional (major) discovery waits in this tile. */
    exceptional: false,
    /** Someone scouted today: the next move is into a scouted hex. */
    scoutReady: false,
    /** Advantage on everything in this tile (it was scouted before moving in). */
    scouted: false,
    defensible: false,
    predator: false,
    campPrepared: false,
    discovered: false,
    ate: false,
    nightDone: false,
    nightDie: E.nightfall.start,
    /** A clan member wandered off in the night and hasn't been searched for yet. */
    lostMember: false,
    fire: { found: false, carry: false, make: false, lit: false },
    /** Research the clan knows (project keys). */
    known: {},
    /** Built structures and fields, by project key. */
    buildings: {},
    /** Projects under way: { id, key, phase: "research"|"build", progress, days }. */
    projects: [],
    /** Today's duties (Wilderness Clock) or this week's choices (Settlement Clock), by actor id. */
    duties: {},
    settlementTerrain: null,
    /** The heroes are away exploring from the settlement (p. 7), and the days they've been gone. */
    away: false,
    awayDays: 0,
    guards: false,
    /** Food brought in this week by Feed the People (counted, and doubled by a Mill, when the week ends). */
    weekFood: 0,
    /** A night raid in progress: { die, combatId }. */
    raid: null,
    log: []
  };
}

export function getState() {
  const saved = game.settings.get(MODULE, SETTING) ?? {};
  return foundry.utils.mergeObject(defaultState(), saved, { inplace: false });
}

export function registerClanSetting(onChange) {
  game.settings.register(MODULE, SETTING, {
    scope: "world", config: false, type: Object, default: defaultState(), onChange
  });
}

/** GM only: change the clan and save it. `fn` edits a copy and may return a log line (or several). */
async function change(fn) {
  if (!game.user.isGM) return null;
  const state = foundry.utils.deepClone(getState());
  const lines = await fn(state);
  for (const line of [lines].flat().filter(Boolean)) {
    state.log.unshift({ at: Date.now(), day: state.phase === "settlement" ? null : state.day, text: line });
  }
  state.log = state.log.slice(0, LOG_LIMIT);
  await game.settings.set(MODULE, SETTING, state);
  return state;
}

/** The heroes: every player-owned character. */
export function heroes() {
  return game.actors.filter(a => a.type === "character" && a.hasPlayerOwner).sort((a, b) => a.name.localeCompare(b.name));
}

/** Is there fire at the camp tonight? A carried flame, firemaking, or the settlement's Communal Pyre. */
export function hasFire(state) {
  if (state.fire.make || state.fire.lit) return true;
  return state.phase === "settlement" && !state.away && (state.buildings.pyre ?? 0) > 0;
}

async function rollDie(faces, rolls) {
  const roll = await new Roll(`1d${faces}`).evaluate();
  rolls?.push(roll);
  return roll.total;
}

/** A chat card in the core's simple style. */
async function card({ title, subtitle, lines, rolls = [], whisper = false, speaker }) {
  const content = await renderTemplate(`systems/${SYSTEM}/templates/chat/simple.hbs`, { title, subtitle, lines });
  const data = { content, rolls, speaker: speaker ?? { alias: loc("EMBERBORN.Clan.Title") } };
  if (whisper) data.whisper = ChatMessage.getWhisperRecipients("GM");
  return ChatMessage.create(data);
}

/** Clan Condition reached 0: the clan is lost (p. 4). */
const lostLine = state => (state.condition === 0 ? loc("EMBERBORN.Condition.Lost") : null);

/* -------------------------------------------------------------------------- */
/*  Wilderness Clock (GM)                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Dawn (p. 4): a new day. Roll the weather, keep a carried flame alive, and roll the Clan Condition (not on an
 * expedition: the clan is at home). Duties, travel and camp start fresh.
 */
export function dawn() {
  return change(async s => {
    const rolls = [];
    const lines = [];
    s.day += 1;
    s.daysInTile += 1;
    Object.assign(s, { duties: {}, travelLeft: E.travelPoints, campPrepared: false, discovered: false, ate: false, nightDone: false, scoutReady: false });
    if (s.away) s.awayDays += 1;

    const weatherRoll = await rollDie(12, rolls);
    s.weather = R.weatherFor(weatherRoll);
    const w = E.weather[s.weather];
    lines.push(fmt("EMBERBORN.Dawn.Weather", { roll: weatherRoll, weather: loc(`EMBERBORN.Weather.${s.weather}`) }));

    // Carrying an open flame (p. 6): the weather's die against 1–2, or it goes out. Firemakers can always relight.
    if (s.fire.lit && !s.fire.make) {
      const faces = R.flameDie(s.weather);
      const r = await rollDie(faces, rolls);
      const out = r <= E.flameRange;
      if (out) s.fire.lit = false;
      lines.push(fmt(out ? "EMBERBORN.Fire.WentOut" : "EMBERBORN.Fire.Kept", { roll: r, die: die(faces) }));
    }

    if (!s.away && s.condition > 0) {
      const r = await rollDie(s.condition, rolls);
      const check = R.conditionCheck(s.condition, r, w.condition);
      const from = s.condition;
      s.condition = check.die;
      lines.push(fmt(check.dropped ? "EMBERBORN.Condition.Dropped" : "EMBERBORN.Condition.Held", {
        roll: r, penalty: w.condition ? ` ${w.condition}` : "", total: check.total, from: die(from), to: die(check.die)
      }));
      const lost = lostLine(s);
      if (lost) lines.push(lost);
    }
    await card({ title: fmt("EMBERBORN.Dawn.Title", { day: s.day }), subtitle: weatherHint(s.weather), lines, rolls });
    return fmt("EMBERBORN.Log.Dawn", { day: s.day, weather: loc(`EMBERBORN.Weather.${s.weather}`) });
  });
}

/** The weather's effects in one line. */
export function weatherHint(weather) {
  const w = E.weather[weather];
  if (!w) return "";
  return fmt("EMBERBORN.Weather.Effects", { travel: w.travel, hunt: w.hunt, condition: w.condition });
}

/** Travel (p. 5): move the clan into an adjacent hex of this terrain. A scouted hex gives advantage there. */
export function travel(terrain) {
  return change(async s => {
    const cost = R.travelCost(terrain, s.weather);
    if (cost > s.travelLeft) {
      ui.notifications.warn(fmt("EMBERBORN.Travel.TooFar", { cost, left: s.travelLeft }));
      return null;
    }
    s.travelLeft -= cost;
    Object.assign(s, {
      terrain, daysInTile: 1, scouted: s.scoutReady, scoutReady: false,
      exceptional: false, defensible: false, predator: false, discovered: false
    });
    const name = loc(`EMBERBORN.Terrain.${terrain}`);
    await card({
      title: fmt("EMBERBORN.Travel.Moved", { terrain: name }),
      lines: [fmt("EMBERBORN.Travel.Cost", { cost, left: s.travelLeft }), s.scouted ? loc("EMBERBORN.Travel.Scouted") : null].filter(Boolean)
    });
    return fmt("EMBERBORN.Log.Travel", { terrain: name, cost });
  });
}

/** Establish Camp (p. 6): the clan eats (on an expedition, only the heroes), then leftovers may spoil. */
export function establishCamp() {
  return change(async s => {
    const rolls = [];
    const needed = R.foodNeeded(s.members, heroes().length, { expedition: s.away });
    const leftover = s.food - Math.min(s.food, needed);
    const granary = (s.buildings.granary ?? 0) > 0;
    const spoilRoll = leftover > 0 && !granary ? await rollDie(E.spoilage.die, rolls) : 0;
    const meal = R.eat(s.food, needed, spoilRoll, { granary });
    s.food = meal.food;
    s.ate = true;
    const lines = [fmt("EMBERBORN.Camp.Ate", { eaten: meal.eaten, needed })];
    if (meal.short) lines.push(fmt("EMBERBORN.Camp.Short", { short: meal.short }));
    if (spoilRoll) lines.push(fmt(meal.spoiled ? "EMBERBORN.Camp.Spoiled" : "EMBERBORN.Camp.Fresh", { roll: spoilRoll, loss: E.spoilage.loss }));
    lines.push(fmt("EMBERBORN.Camp.Left", { food: s.food }));
    lines.push(loc(s.campPrepared ? "EMBERBORN.Camp.Prepared" : "EMBERBORN.Camp.Moderate"));
    await card({ title: loc("EMBERBORN.Camp.Title"), lines, rolls });
    return fmt(meal.short ? "EMBERBORN.Log.CampShort" : "EMBERBORN.Log.Camp", { eaten: meal.eaten, short: meal.short });
  });
}

/** Nightfall (p. 6): the night die against the range; an encounter rolls a d6 for what happens. */
export function nightfall() {
  return change(async s => {
    const rolls = [];
    const fire = hasFire(s);
    const range = R.nightfallRange({ defensible: s.defensible, predator: s.predator, fire });
    const from = s.nightDie;
    const r = await rollDie(from, rolls);
    const result = R.nightfall(from, r, range);
    s.nightDie = result.die;
    s.nightDone = true;
    const lines = [fmt("EMBERBORN.Night.Roll", { roll: r, die: die(from), range })];
    const notes = [s.defensible && loc("EMBERBORN.Night.Defensible"), s.predator && loc("EMBERBORN.Night.Predator"), fire && loc("EMBERBORN.Night.Fire")].filter(Boolean);
    if (notes.length) lines.push(notes.join(" · "));
    let logLine;
    if (!result.encounter) {
      lines.push(fmt("EMBERBORN.Night.Quiet", { die: die(result.die) }));
      logLine = loc("EMBERBORN.Log.NightQuiet");
    } else {
      const er = await rollDie(6, rolls);
      const encounter = R.encounterFor(er);
      lines.push(fmt("EMBERBORN.Night.Encounter", { roll: er, what: loc(`EMBERBORN.Encounter.${encounter.key}`) }));
      if (encounter.key === "infested") s.food = Math.max(s.food + encounter.food, 0);
      if (encounter.key === "lost") s.lostMember = true;
      lines.push(loc(`EMBERBORN.Encounter.${encounter.key}Hint`));
      logLine = fmt("EMBERBORN.Log.Encounter", { what: loc(`EMBERBORN.Encounter.${encounter.key}`) });
    }
    await card({ title: fmt("EMBERBORN.Night.Title", { day: s.day }), lines, rolls });
    return logLine;
  });
}

/** Mark the tile: an exceptional discovery waits here, it's defensible, or predators prowl (GM toggles). */
export function setFlag(key, value) {
  if (!["exceptional", "defensible", "predator", "scouted", "campPrepared"].includes(key)) return null;
  return change(s => { s[key] = !!value; });
}

/** GM edits to the numbers (clan members, food, timber, Clan Condition, night die, travel left). */
export function setValue(key, value) {
  // Only the food store can be negative: the settlement's debt during the month.
  const n = key === "food" ? Math.floor(Number(value) || 0) : Math.max(Math.floor(Number(value) || 0), 0);
  const dice = ["condition", "nightDie"].includes(key);
  if (!dice && !["members", "food", "timber", "travelLeft"].includes(key)) return null;
  if (dice && ![0, 4, 6, 8, 10, 12].includes(n)) return null;
  return change(s => { s[key] = n; });
}

export function setTerrain(terrain) {
  if (!E.terrains[terrain]) return null;
  return change(s => { s.terrain = terrain; });
}

/* -------------------------------------------------------------------------- */
/*  Fire (p. 6)                                                               */
/* -------------------------------------------------------------------------- */

export function setFire(key, value) {
  if (!["found", "carry", "make", "lit"].includes(key)) return null;
  return change(s => {
    s.fire[key] = !!value;
    if (key === "lit" && value) return loc("EMBERBORN.Log.FireLit");
    if (key === "found" && value) return loc("EMBERBORN.Log.FireFound");
  });
}

/* -------------------------------------------------------------------------- */
/*  Night raids (p. 6)                                                         */
/* -------------------------------------------------------------------------- */

/** Hostile combatants still standing in a combat. */
export function hostiles(combat) {
  const all = (combat?.combatants ?? []).filter(c => c.token?.disposition === CONST.TOKEN_DISPOSITIONS.HOSTILE);
  const alive = all.filter(c => !c.isDefeated && (c.actor?.system.health?.value ?? 1) > 0);
  return { total: all.length, alive: alive.length };
}

export function startRaid() {
  const combat = game.combat;
  if (!combat) return ui.notifications.warn(loc("EMBERBORN.Raid.NoCombat"));
  return change(s => {
    s.raid = { die: E.raidStart, combatId: combat.id };
    return loc("EMBERBORN.Log.RaidStart");
  });
}

/** End of a round in a night raid: the raid die against 1 to the creatures still alive. */
export function raidRound(combat) {
  return change(async s => {
    if (!s.raid || s.raid.combatId !== combat.id || !s.raid.die) return null;
    const { alive } = hostiles(combat);
    if (!alive) return null;
    const rolls = [];
    const from = s.raid.die;
    const r = await rollDie(from, rolls);
    const result = R.raidRound(from, r, alive);
    s.raid.die = result.die;
    const lines = [fmt(result.reduced ? "EMBERBORN.Raid.Dropped" : "EMBERBORN.Raid.Held", { roll: r, alive, from: die(from), to: die(result.die) })];
    if (result.taken) {
      s.members = Math.max(s.members - 1, 0);
      s.raid = null;
      lines.push(fmt("EMBERBORN.Raid.Taken", { members: s.members }));
    }
    await card({ title: loc("EMBERBORN.Raid.Title"), lines, rolls });
    return result.taken ? loc("EMBERBORN.Log.RaidTaken") : null;
  });
}

/** The raid is over. If every creature is dead, the clan eats them: +1 Food Unit each. */
export function endRaid() {
  return change(async s => {
    if (!s.raid) return null;
    const combat = game.combats.get(s.raid.combatId);
    const { total, alive } = hostiles(combat);
    s.raid = null;
    if (combat && total && !alive) {
      s.food += total;
      await card({ title: loc("EMBERBORN.Raid.Title"), lines: [fmt("EMBERBORN.Raid.Won", { food: total })] });
      return fmt("EMBERBORN.Log.RaidWon", { food: total });
    }
    return loc("EMBERBORN.Log.RaidEnd");
  });
}

/* -------------------------------------------------------------------------- */
/*  Projects (pp. 6–8)                                                         */
/* -------------------------------------------------------------------------- */

/** Why a project can't be started now, or null. */
export function projectProblem(state, key) {
  const p = E.projects[key];
  if (!p) return "?";
  if (p.needsFlame && !state.fire.found) return loc("EMBERBORN.Project.NeedFlame");
  if (p.group === "fire" && state.fire[key === "carryFire" ? "carry" : "make"]) return loc("EMBERBORN.Project.Known");
  if (p.group !== "fire" && !state.settlementTerrain) return loc("EMBERBORN.Project.NeedSettlement");
  if (p.researchOnly && state.known[key]) return loc("EMBERBORN.Project.Known");
  if (!p.repeat && !p.researchOnly && (state.buildings[key] ?? 0) > 0) return loc("EMBERBORN.Project.Built");
  if (state.projects.some(x => x.key === key)) return loc("EMBERBORN.Project.UnderWay");
  const missing = R.missingResearch(key, state.known);
  if (missing.length) return fmt("EMBERBORN.Project.Needs", { list: missing.map(k => loc(`EMBERBORN.Project.${k}`)).join(", ") });
  if (p.timber && state.timber < p.timber && state.known[key]) return fmt("EMBERBORN.Project.NeedTimber", { timber: p.timber });
  return null;
}

/** Start a project. Known research goes straight to building, which spends its Timber. */
export function startProject(key) {
  return change(s => {
    const problem = projectProblem(s, key);
    if (problem) {
      ui.notifications.warn(problem);
      return null;
    }
    const p = E.projects[key];
    const phase = s.known[key] && !p.researchOnly ? "build" : "research";
    if (phase === "build" && p.timber) s.timber -= p.timber;
    s.projects.push({ id: foundry.utils.randomID(), key, phase, progress: 0, days: 0 });
    return fmt("EMBERBORN.Log.ProjectStart", { name: loc(`EMBERBORN.Project.${key}`), phase: loc(`EMBERBORN.Project.Phase.${phase}`) });
  });
}

export function removeProject(id) {
  return change(s => { s.projects = s.projects.filter(p => p.id !== id); });
}

/** A project phase is finished: research becomes known; a building is built. */
function finishPhase(s, project, lines) {
  const p = E.projects[project.key];
  const name = loc(`EMBERBORN.Project.${project.key}`);
  if (project.phase === "research") {
    s.known[project.key] = true;
    if (project.key === "carryFire") Object.assign(s.fire, { carry: true, lit: true });
    if (project.key === "makeFire") Object.assign(s.fire, { make: true, lit: true });
    if (p.researchOnly) {
      s.projects = s.projects.filter(x => x.id !== project.id);
      lines.push(fmt("EMBERBORN.Project.Learned", { name }));
      return;
    }
    // Building needs its Timber now; without it the project waits.
    project.phase = "build";
    project.progress = 0;
    lines.push(fmt("EMBERBORN.Project.ResearchDone", { name }));
    if (p.timber) {
      if (s.timber >= p.timber) {
        s.timber -= p.timber;
        lines.push(fmt("EMBERBORN.Project.TimberSpent", { timber: p.timber }));
      } else {
        project.needsTimber = true;
        lines.push(fmt("EMBERBORN.Project.TimberShort", { timber: p.timber }));
      }
    }
    return;
  }
  s.buildings[project.key] = (s.buildings[project.key] ?? 0) + 1;
  s.projects = s.projects.filter(x => x.id !== project.id);
  lines.push(fmt("EMBERBORN.Project.Built", { name, count: s.buildings[project.key] }));
}

/** Pay a waiting project's Timber so building can start. */
export function payTimber(id) {
  return change(s => {
    const project = s.projects.find(p => p.id === id);
    const timber = E.projects[project?.key]?.timber ?? 0;
    if (!project?.needsTimber) return null;
    if (s.timber < timber) {
      ui.notifications.warn(fmt("EMBERBORN.Project.NeedTimber", { timber }));
      return null;
    }
    s.timber -= timber;
    delete project.needsTimber;
    return fmt("EMBERBORN.Project.TimberSpent", { timber });
  });
}

/** A successful day (or week) of work: roll the progress die like a core project (p. 6: "Working on a Project"). */
async function advanceProject(s, projectId, actorName, lines, rolls) {
  const project = s.projects.find(p => p.id === projectId);
  if (!project) return;
  const target = E.projects[project.key].die;
  project.days += 1;
  if (!project.progress) {
    project.progress = CoreRules.nextProjectProgress(0);
    lines.push(fmt("EMBERBORN.Project.Started", { name: actorName, die: die(project.progress) }));
  } else {
    const r = await rollDie(project.progress, rolls);
    if (CoreRules.projectRollAdvances(project.progress, r)) {
      const from = project.progress;
      project.progress = CoreRules.nextProjectProgress(from);
      lines.push(fmt("EMBERBORN.Project.Advanced", { roll: r, from: die(from), to: die(project.progress) }));
    } else {
      lines.push(fmt("EMBERBORN.Project.Held", { roll: r, die: die(project.progress) }));
    }
  }
  if (project.progress >= target) finishPhase(s, project, lines);
}

/* -------------------------------------------------------------------------- */
/*  Settlement (pp. 7–8)                                                       */
/* -------------------------------------------------------------------------- */

/** Settle in the current terrain: founding projects open up. */
export function settleHere() {
  return change(s => {
    s.settlementTerrain = s.terrain;
    return fmt("EMBERBORN.Log.Settled", { terrain: loc(`EMBERBORN.Terrain.${s.terrain}`) });
  });
}

/** Pyre, totem and shelters for all: move to the Settlement Clock (p. 7). */
export function beginSettlement() {
  return change(s => {
    if (!R.settlementReady(s.buildings, s.members)) {
      ui.notifications.warn(loc("EMBERBORN.Settlement.NotReady"));
      return null;
    }
    Object.assign(s, { phase: "settlement", duties: {}, away: false, awayDays: 0, guards: false, weekFood: 0, raid: null, scouted: false, scoutReady: false });
    return loc("EMBERBORN.Log.SettlementBegins");
  });
}

/** Explore (p. 7): the heroes leave on a 7-day expedition, back on the Wilderness Clock feeding only themselves. */
export function startExpedition() {
  return change(s => {
    Object.assign(s, { away: true, awayDays: 0, daysInTile: 0, duties: {} });
    return loc("EMBERBORN.Log.Expedition");
  });
}

export function endExpedition() {
  return change(s => {
    Object.assign(s, { away: false, awayDays: 0, duties: {}, scouted: false, scoutReady: false });
    return loc("EMBERBORN.Log.ExpeditionHome");
  });
}

/** Crew this week: 5 for each Feed the People or Bolster the Guards, half the die for each project directed. */
export function crewInUse(state) {
  let crew = 0;
  for (const d of Object.values(state.duties)) {
    if (d.duty === "feed") crew += E.feedCrew;
    else if (d.duty === "guards") crew += E.guardCrew;
    else if (d.duty === "project") {
      const p = state.projects.find(x => x.id === d.projectId) ?? { key: d.projectKey };
      crew += R.projectCrew(E.projects[p.key]?.die ?? 0);
    }
  }
  return crew;
}

/**
 * The end of a Settlement Turn (pp. 7–8): the week's food comes in (fields, ovens and Feed the People, doubled by a
 * Mill), the clan eats seven days' shares and leftovers may spoil. The store can go into debt during the month; at
 * the end of every fourth turn (a month) each Food Unit still owed drives a member away, or each 2 Food Units in
 * store draw a new one, if there's housing for them.
 */
export function endWeek() {
  return change(async s => {
    const rolls = [];
    const lines = [];
    const produced = R.weeklyFood(s.buildings, s.weekFood);
    s.food += produced;
    lines.push(fmt("EMBERBORN.Week.Produced", { food: produced }));
    const needed = R.foodNeeded(s.members, heroes().length, { days: E.mealsPerWeek });
    const granary = (s.buildings.granary ?? 0) > 0;
    const spoilRoll = s.food - needed > 0 && !granary ? await rollDie(E.spoilage.die, rolls) : 0;
    const meal = R.settlementMeal(s.food, needed, spoilRoll, { granary });
    s.food = meal.food;
    lines.push(fmt("EMBERBORN.Week.Ate", { needed }));
    if (s.food < 0) lines.push(fmt("EMBERBORN.Week.Owed", { owed: -s.food }));
    if (spoilRoll) lines.push(fmt(meal.spoiled ? "EMBERBORN.Camp.Spoiled" : "EMBERBORN.Camp.Fresh", { roll: spoilRoll, loss: E.spoilage.loss }));

    s.turn += 1;
    if (R.populationDue(s.turn)) {
      const from = s.members;
      const owed = Math.max(-s.food, 0);
      const month = R.monthEnd({ food: s.food, members: s.members, space: R.housingSpace(s.buildings) });
      Object.assign(s, { food: month.food, members: month.members });
      lines.push(month.leave
        ? fmt("EMBERBORN.Week.Left", { owed, leave: month.leave, from, to: s.members })
        : fmt("EMBERBORN.Week.Population", { join: month.join, food: month.join * E.foodPerMigrant, from, to: s.members }));
    }
    Object.assign(s, { duties: {}, guards: false, weekFood: 0 });
    lines.push(fmt("EMBERBORN.Camp.Left", { food: s.food }));
    await card({ title: fmt("EMBERBORN.Week.Title", { turn: s.turn }), lines, rolls });
    return fmt("EMBERBORN.Log.Week", { turn: s.turn, food: s.food, members: s.members });
  });
}

/* -------------------------------------------------------------------------- */
/*  Duties and weekly choices (players roll, the GM applies)                   */
/* -------------------------------------------------------------------------- */

/**
 * The outcome of a hero's roll, applied on the GM's client. `kind` is a duty key, "discovery", "search" (for a
 * lost clan member), or a weekly choice ("feed", "guards", "project").
 */
async function applyOutcome(actor, { kind, success, skill, projectId, difficulty }) {
  const rolls = [];
  const lines = [];
  const name = actor.name;
  const state = await change(async s => {
    if (kind === "discovery") s.discovered = true;
    if (!["discovery", "search"].includes(kind)) {
      s.duties[actor.id] = { duty: kind, success: !!success, projectId: projectId ?? null, projectKey: s.projects.find(p => p.id === projectId)?.key ?? null };
    }
    const duty = E.duties[kind];
    if (kind === "guards") {
      s.guards = true;
      lines.push(fmt("EMBERBORN.Week.Guards", { name }));
      return fmt("EMBERBORN.Log.Guards", { name });
    }
    if (!success) {
      // A failed scout still learns the terrain; it just gives no advantage (p. 5). A failed search loses the member.
      if (kind === "search") {
        s.lostMember = false;
        s.members = Math.max(s.members - 1, 0);
        lines.push(fmt("EMBERBORN.Search.Failed", { members: s.members }));
        return loc("EMBERBORN.Log.LostMember");
      }
      lines.push(loc(kind === "scout" ? "EMBERBORN.Duty.ScoutFailed" : "EMBERBORN.Duty.Failed"));
      return fmt("EMBERBORN.Log.DutyFailed", { name, duty: dutyName(kind) });
    }
    switch (kind) {
      case "forage": case "smallGame": case "largeGame":
        s.food += duty.food;
        lines.push(fmt("EMBERBORN.Duty.Food", { food: duty.food, total: s.food }));
        break;
      case "materials":
        s.timber += duty.timber;
        lines.push(fmt("EMBERBORN.Duty.Timber", { timber: duty.timber, total: s.timber }));
        break;
      case "medicine":
        lines.push(loc("EMBERBORN.Duty.MedicineDone"));
        break;
      case "scout":
        s.scoutReady = true;
        lines.push(loc("EMBERBORN.Duty.Scouted"));
        break;
      case "prepareCamp":
        s.campPrepared = true;
        lines.push(loc("EMBERBORN.Duty.CampPrepared"));
        break;
      case "tend": case "inspire": {
        const from = s.condition;
        if (!from) break;
        const r = await rollDie(from, rolls);
        const raise = R.conditionRaise(from, r);
        s.condition = raise.die;
        lines.push(fmt(raise.raised ? "EMBERBORN.Condition.Raised" : "EMBERBORN.Condition.NotRaised", { roll: r, from: die(from), to: die(raise.die) }));
        break;
      }
      case "project":
        await advanceProject(s, projectId, name, lines, rolls);
        break;
      case "feed": {
        const food = E.feed[difficulty] ?? E.feed.routine;
        s.weekFood += food;
        lines.push(fmt("EMBERBORN.Week.Fed", { food, total: s.weekFood }));
        break;
      }
      case "discovery":
        if (s.exceptional) {
          s.exceptional = false;
          lines.push(loc("EMBERBORN.Discovery.Major"));
          return fmt("EMBERBORN.Log.Major", { name });
        } else {
          const r = await rollDie(12, rolls);
          const find = R.minorDiscovery(r);
          lines.push(fmt("EMBERBORN.Discovery.Minor", { roll: r, what: loc(`EMBERBORN.Discovery.${find.key}`) }));
          if (find.food) s.food += find.food;
          if (find.key === "defensible") s.defensible = true;
          if (find.key === "predator") s.predator = true;
          if (find.key === "herbs") lines.push(...await restockTraumaKits());
          return fmt("EMBERBORN.Log.Minor", { name, what: loc(`EMBERBORN.Discovery.${find.key}`) });
        }
      case "search":
        s.lostMember = false;
        lines.push(loc("EMBERBORN.Search.Found"));
        return loc("EMBERBORN.Log.Found");
    }
    return fmt("EMBERBORN.Log.Duty", { name, duty: dutyName(kind) });
  });
  if (!state) return null;
  const titleKey = kind === "discovery" ? "EMBERBORN.Discovery.Title" : kind === "search" ? "EMBERBORN.Search.Title" : "EMBERBORN.Duty.Title";
  return card({
    title: fmt(titleKey, { name, duty: dutyName(kind) }),
    subtitle: skill ? loc(PENTRA_SKILL(skill)) : null,
    lines, rolls, speaker: ChatMessage.getSpeaker({ actor })
  });
}

const PENTRA_SKILL = key => `PENTRA.Skill.${key}`;
export const dutyName = kind => loc(`EMBERBORN.Duty.${kind}`);

/** Herbs (p. 5): every hero's Trauma Kits are restocked to their Durability Die. */
async function restockTraumaKits() {
  const lines = [];
  for (const actor of heroes()) {
    const max = Math.max(actor.system.durabilityDie?.value ?? 0, 4);
    for (const kit of actor.items.filter(i => i.type === "fieldkit" && i.system.kitType === "trauma")) {
      if ((kit.system.usage ?? 0) < max) {
        await kit.update({ "system.usage": max });
        lines.push(fmt("EMBERBORN.Duty.KitRestocked", { name: actor.name, kit: kit.name, die: die(max) }));
      }
    }
  }
  return lines.length ? lines : [loc("EMBERBORN.Duty.NoKits")];
}

/** Send an outcome to the GM (or apply it here, on the GM's client). */
function report(actor, outcome) {
  if (game.user.isGM) return applyOutcome(actor, outcome);
  if (!game.users.activeGM) return ui.notifications.warn(loc("EMBERBORN.NeedGM"));
  game.socket.emit(SOCKET, { scope: "clan", action: "outcome", userId: game.user.id, actorUuid: actor.uuid, outcome });
}

async function handleSocket({ scope, action, userId, actorUuid, outcome }) {
  if (scope !== "clan" || action !== "outcome" || !game.users.activeGM?.isSelf) return;
  const user = game.users.get(userId);
  const actor = await fromUuid(actorUuid);
  if (!user || actor?.type !== "character" || !actor.testUserPermission(user, "OWNER")) return;
  const kinds = [...Object.keys(E.duties), "discovery", "search", "feed", "guards"];
  if (!kinds.includes(outcome?.kind)) return;
  return applyOutcome(actor, outcome);
}

export function registerClanSocket() {
  game.socket.on(SOCKET, handleSocket);
}

/** The roll spec Emberborn adds to a check: advantage in a scouted tile is applied by the pentraRollCheck hook. */
function checkSpec({ skill, label, difficulty, note, hunt, advantage }) {
  const state = getState();
  const penalty = hunt ? E.weather[state.weather]?.hunt ?? 0 : 0;
  return {
    type: "skill", key: skill, label, note,
    options: { difficulty: difficulty ?? "routine" },
    extraModifiers: penalty ? [{ label: loc(`EMBERBORN.Weather.${state.weather}`), value: penalty }] : [],
    emberborn: { advantage: !!advantage }
  };
}

/** Pick a skill when a duty allows several (Inspire Clan), or Routine/Stressed/Challenging for Feed the People. */
async function choose(title, label, options) {
  const html = Object.entries(options).map(([k, v]) => `<option value="${k}">${foundry.utils.escapeHTML(v)}</option>`).join("");
  return DialogV2.prompt({
    window: { title },
    content: `<div class="form-group"><label>${label}</label><select name="choice">${html}</select></div>`,
    ok: { label: loc("EMBERBORN.Choose"), callback: (event, button) => button.form.elements.namedItem("choice").value },
    rejectClose: false
  });
}

/**
 * A hero takes on a duty (Wilderness Clock) and makes its check (p. 5). Tend Injured uses up Trauma Kit supplies
 * first; Gather Medicine restocks the hero's own Trauma Kit on success.
 */
export async function doDuty(actor, kind, { projectId } = {}) {
  const state = getState();
  const duty = E.duties[kind];
  if (!duty) return null;
  if (state.duties[actor.id]) return ui.notifications.warn(fmt("EMBERBORN.Duty.AlreadyToday", { name: actor.name }));
  const wilderness = state.phase !== "settlement" || state.away;
  if (wilderness && !state.day) return ui.notifications.warn(loc("EMBERBORN.Duty.DawnFirst"));

  let skill = duty.skills[0];
  if (duty.skills.length > 1 && kind !== "project") {
    skill = await choose(dutyName(kind), loc("EMBERBORN.Skill"), Object.fromEntries(duty.skills.map(k => [k, loc(PENTRA_SKILL(k))])));
    if (!skill) return null;
  }
  let difficulty = duty.difficulty;
  if (kind === "project") {
    const project = state.projects.find(p => p.id === projectId);
    if (!project) return ui.notifications.warn(loc("EMBERBORN.Project.None"));
    if (project.needsTimber) return ui.notifications.warn(fmt("EMBERBORN.Project.NeedTimber", { timber: E.projects[project.key].timber }));
    skill = project.phase === "research" ? "research" : "crafting";
  }

  // Tend Injured consumes from the Trauma Kit (p. 5): a usage check on it.
  if (duty.trauma) {
    const kit = actor.items.filter(i => i.type === "fieldkit" && i.system.kitType === "trauma" && i.system.usage > 0)
      .sort((a, b) => b.system.usage - a.system.usage)[0];
    if (!kit) return ui.notifications.warn(fmt("EMBERBORN.Duty.NoTraumaKit", { name: actor.name }));
    const usage = await Rolls.rollUsage({ actor, label: kit.name, die: kit.system.usage, range: 2, onReduce: next => kit.update({ "system.usage": next }) });
    if (!usage) return null;
  }

  const projectName = kind === "project" ? loc(`EMBERBORN.Project.${state.projects.find(p => p.id === projectId).key}`) : null;
  const msg = await Rolls.rollCheck(actor, checkSpec({
    skill, difficulty, hunt: duty.hunt, advantage: wilderness && state.scouted,
    label: projectName ? fmt("EMBERBORN.Duty.ProjectLabel", { name: projectName }) : dutyName(kind),
    note: loc(`EMBERBORN.Duty.${kind}Hint`)
  }));
  if (!msg) return null;
  const success = !!msg.getFlag(SYSTEM, "success");

  if (kind === "medicine" && success) {
    const max = Math.max(actor.system.durabilityDie?.value ?? 0, 4);
    for (const kit of actor.items.filter(i => i.type === "fieldkit" && i.system.kitType === "trauma")) await kit.update({ "system.usage": max });
  }
  return report(actor, { kind, success, skill, projectId });
}

/** Discovery (p. 5): a Survival check, harder each day in the same tile, with advantage if it was scouted. */
export async function discover(actor) {
  const state = getState();
  if (state.discovered) return ui.notifications.warn(loc("EMBERBORN.Discovery.AlreadyToday"));
  if (!state.day) return ui.notifications.warn(loc("EMBERBORN.Duty.DawnFirst"));
  const difficulty = R.discoveryDifficulty(state.daysInTile);
  const msg = await Rolls.rollCheck(actor, checkSpec({
    skill: "survival", difficulty, advantage: state.scouted,
    label: loc("EMBERBORN.Discovery.Label"), note: loc("EMBERBORN.Discovery.Note")
  }));
  if (!msg) return null;
  return report(actor, { kind: "discovery", success: !!msg.getFlag(SYSTEM, "success"), skill: "survival" });
}

/** A lost clan member (p. 6): a Stressed Survival check to find them; failure loses them. */
export async function search(actor) {
  if (!getState().lostMember) return null;
  const msg = await Rolls.rollCheck(actor, checkSpec({ skill: "survival", difficulty: "stressed", label: loc("EMBERBORN.Search.Label") }));
  if (!msg) return null;
  return report(actor, { kind: "search", success: !!msg.getFlag(SYSTEM, "success"), skill: "survival" });
}

/** A weekly choice in the Settlement Clock (p. 7): Feed the People, Bolster the Guards, or Direct a Project. */
export async function weeklyChoice(actor, kind, { projectId } = {}) {
  const state = getState();
  if (state.duties[actor.id]) return ui.notifications.warn(fmt("EMBERBORN.Week.AlreadyChosen", { name: actor.name }));
  if (kind === "guards") return report(actor, { kind: "guards", success: true });
  if (kind === "project") return doDuty(actor, "project", { projectId });
  if (kind !== "feed") return null;
  const difficulty = await choose(loc("EMBERBORN.Duty.feed"), loc("EMBERBORN.Difficulty"), Object.fromEntries(
    Object.entries(E.feed).map(([k, food]) => [k, fmt("EMBERBORN.Week.FeedOption", { difficulty: loc(`PENTRA.Difficulty.${k}`), food })])
  ));
  if (!difficulty) return null;
  const msg = await Rolls.rollCheck(actor, checkSpec({ skill: "survival", difficulty, hunt: false, label: loc("EMBERBORN.Duty.feed") }));
  if (!msg) return null;
  return report(actor, { kind: "feed", success: !!msg.getFlag(SYSTEM, "success"), skill: "survival", difficulty });
}

/** Reset the whole clan to a new campaign (GM, with confirmation). */
export async function resetClan() {
  const ok = await DialogV2.confirm({ window: { title: loc("EMBERBORN.Clan.Reset") }, content: `<p>${loc("EMBERBORN.Clan.ResetConfirm")}</p>` });
  if (!ok) return null;
  return game.settings.set(MODULE, SETTING, defaultState());
}
