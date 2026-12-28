/**
 * Casting powers (p. 9): build the power, roll Power + skill against its target number through the core check (so
 * Edge, advantage and statuses all apply), then make the Drain Die usage check and post what it does.
 */
import { PENTRA, Rolls, CoreRules } from "./core.js";
import { MODULE, SYSTEM, SENTIUS } from "./config.js";
import * as R from "./rules.js";

const { renderTemplate } = foundry.applications.handlebars;
const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);

/** A selection names a power: { skill: "arc_communication", power: "suggestion" }. */
export const buildPower = sel => (sel?.skill && sel?.power ? R.getPower(sel.skill, sel.power) : null);

/** The Power Attribute Bonus (0, 2, 4, 6, 8). */
export const powerBonus = actor => actor.system.attributes.power?.bonus ?? 0;

/**
 * Everything the caster needs to see before casting: CP, TN, drain range, the roll, the odds.
 * @returns {object}
 */
export function castPreview(actor, power, picks) {
  const rank = actor.system.skills[power.skill] ?? 0;
  const cp = R.constructionPoints(power, picks);
  const { die, bonus } = actor.system.attributes.power;
  // A skill adds its full rank, as in every core check (core v0.7).
  const skill = CoreRules.skillBonus(rank);
  const flat = bonus + skill;
  const tn = R.powerTN(cp);
  const effects = R.powerEffects(power, picks);
  const problem = R.castProblem(power, { tradition: actor.system.powerTradition, rank, drainDie: actor.system.drainDie.value });
  return {
    cp, tn, rank, skill, die, bonus, flat, effects, problem,
    drainTop: R.drainTop(cp),
    drainDie: actor.system.drainDie.value,
    chance: Math.round(100 * R.successChance(die, flat, tn)),
    pab: bonus,
    noDuration: !!effects.duration && bonus <= 0
  };
}

/** Readable effect lines for the chat card. */
function effectLines(power, effects, pab, { success, wounds }) {
  const lines = [];
  const unit = u => loc(`SENTIUS.Unit.${u}${pab === 1 ? "" : "s"}`);
  const band = b => loc(PENTRA.rangeBands[b]);
  if (effects.targets) lines.push(fmt("SENTIUS.Effect.Targets", { n: effects.targets }));
  if (effects.self) lines.push(loc("SENTIUS.Effect.Self"));
  if (effects.radius) lines.push(fmt("SENTIUS.Effect.Radius", { band: band(effects.radius) }));
  if (effects.duration) {
    lines.push(pab > 0 ? fmt("SENTIUS.Effect.Duration", { amount: pab, unit: unit(effects.duration) }) : loc("SENTIUS.Effect.NoDuration"));
  }
  if (power.permanent) lines.push(loc("SENTIUS.Effect.UntilDestroyed"));
  if (effects.back) lines.push(fmt("SENTIUS.Effect.Back", { amount: pab, unit: unit(effects.back) }));
  if (effects.wall) lines.push(fmt("SENTIUS.Effect.Wall", { size: effects.wall }));
  if (effects.pace) lines.push(fmt("SENTIUS.Effect.Pace", { band: band(effects.pace) }));
  if (effects.ar) {
    const tags = [effects.heavyArmor && loc("SENTIUS.Effect.Heavy"), effects.hardenedArmor && loc("SENTIUS.Effect.Hardened")].filter(Boolean);
    lines.push(fmt("SENTIUS.Effect.Armor", { ar: effects.ar * (effects.heavyArmor ? 2 : 1), heavy: tags.length ? ` (${tags.join(", ")})` : "" }));
    if (effects.hardenedArmor) lines.push(loc("SENTIUS.Effect.HardenedNote"));
  }
  if (effects.heal) lines.push(fmt(power.cauterize ? "SENTIUS.Effect.Cauterize" : "SENTIUS.Effect.Heal", { n: effects.heal }));
  if (effects.stats) lines.push(fmt("SENTIUS.Effect.Stats", { stats: effects.stats }));
  if (effects.skillBonus) lines.push(fmt("SENTIUS.Effect.SkillBonus", { n: effects.skillBonus }));
  if (effects.usage) lines.push(fmt("SENTIUS.Effect.Usage", { die: `d${effects.usage}` }));
  if (effects.resist !== undefined) {
    const res = power.resist ? loc(PENTRA.resistances[power.resist]) : loc("SENTIUS.Effect.AnyResistance");
    lines.push(fmt("SENTIUS.Effect.Resist", { resistance: res, mod: effects.resist > 0 ? `+${effects.resist}` : `${effects.resist}`, tn: SENTIUS.resistTN }));
  }
  if (effects.damage) {
    const d = effects.damage;
    const profile = `${d.wounds}${d.heavy ? "×2" : ""} (${loc(PENTRA.increments[d.increment])})${d.breaching ? ` · ${loc("PENTRA.Weapon.BreachingShort")}` : ""}`;
    if (power.weapon) lines.push(fmt("SENTIUS.Effect.Weapon", { profile }));
    else if (success) lines.push(fmt("SENTIUS.Effect.Damage", { wounds, profile }));
  }
  if (power.ignoresArmor && effects.damage) lines.push(loc("SENTIUS.Effect.IgnoresArmor"));
  return lines;
}

/**
 * Cast a power.
 * @param {Actor} actor
 * @param {object} sel        Power selection (see buildPower)
 * @param {object} picks      Option index per group id
 * @param {object} [opts]
 * @param {string} [opts.name]  A saved build's name, for the card title
 */
export async function castPower(actor, sel, picks, { name = null } = {}) {
  const power = buildPower(sel);
  if (!power) return ui.notifications.warn(loc("SENTIUS.Cast.NoPower"));
  picks = R.completePicks(power, picks);
  const preview = castPreview(actor, power, picks);
  if (preview.problem) return ui.notifications.warn(fmt(preview.problem, { name: actor.name, power: power.name }));
  if (preview.noDuration) ui.notifications.info(loc("SENTIUS.Effect.NoDuration"));

  // The check: Power + the power's skill, against the power's TN.
  const title = name ? `${name} (${power.name})` : power.name;
  const msg = await Rolls.rollCheck(actor, {
    type: "skill", key: power.skill, tn: preview.tn, label: title,
    note: fmt("SENTIUS.Cast.Note", { cp: preview.cp, tn: preview.tn, drain: preview.drainTop })
  });
  if (!msg) return null;
  const success = !!msg.getFlag(SYSTEM, "success");
  const tn = msg.getFlag(SYSTEM, "tn") ?? preview.tn;
  const total = msg.rolls?.[0]?.total ?? 0;

  // Drain: a usage check on the Drain Die, failing on 1 to the drain range. Made whether the cast works or not.
  const drainDie = actor.system.drainDie.value;
  const drainRoll = await new Roll(`1d${drainDie}`).evaluate();
  const drained = drainRoll.total <= preview.drainTop;
  const nextDrain = drained ? R.stepDie(drainDie, -1) : drainDie;
  if (drained) await actor.update({ "system.drainDie.value": nextDrain }, { pentraMechanic: true });

  // What it does.
  const effects = preview.effects;
  const dmg = effects.damage && power.attack && success
    ? R.countWounds({ base: effects.damage.wounds, increment: effects.damage.increment, tn, total, heavy: effects.damage.heavy })
    : 0;
  const resistKeys = effects.resist !== undefined && success
    ? (power.resist ? [power.resist] : Object.keys(PENTRA.resistances)) : [];
  const healing = success && effects.heal ? effects.heal : 0;

  const content = await renderTemplate(`systems/${SYSTEM}/templates/sentius/chat/power.hbs`, {
    title, power: power.name, rating: power.rating, skill: loc(PENTRA.skills[power.skill].label), success,
    text: power.text,
    picks: R.pickLabels(power, picks),
    cp: preview.cp, tn,
    lines: effectLines(power, effects, preview.pab, { success, wounds: dmg }),
    drain: {
      rollHTML: await drainRoll.render(), top: preview.drainTop, drained,
      from: drainDie ? `d${drainDie}` : "0", to: nextDrain ? `d${nextDrain}` : "0"
    },
    damage: dmg > 0 ? { wounds: dmg, direct: !!power.ignoresArmor } : null,
    healing, cauterize: !!power.cauterize,
    resist: resistKeys.map(k => ({ key: k, label: loc(PENTRA.resistances[k]) })),
    resistMod: effects.resist ?? 0
  });
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content,
    rolls: [drainRoll],
    flags: {
      // Core's "Apply" button reads this, so armor and durability work as for any attack.
      // One scope (the core system's) holds both: the damage, and what this power's own buttons need.
      [SYSTEM]: {
        ...(dmg > 0 ? { damage: { wounds: dmg, piercing: R.armorPiercing({ increment: effects.damage.increment, tn, total }), location: "torso", locationLabel: loc(PENTRA.hitLocations.torso.label), breaching: !!effects.damage.breaching } } : {}),
        power: power.name, wounds: dmg, direct: !!power.ignoresArmor, heal: healing, cauterize: !!power.cauterize,
        resistMod: effects.resist ?? 0
      }
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Chat card buttons                                                         */
/* -------------------------------------------------------------------------- */

/** The tokens a button acts on: controlled first, else targeted. */
function chosenActors() {
  let tokens = canvas?.tokens?.controlled ?? [];
  if (!tokens.length) tokens = Array.from(game.user.targets);
  return tokens.map(t => t.actor).filter(Boolean);
}

/** Resist a power: a flat resistance check against 12, with the power's resistance modifier. */
export async function resistPower(message, key) {
  const flags = message.flags[MODULE] ?? {};
  const actors = chosenActors();
  if (!actors.length) return ui.notifications.warn(loc("PENTRA.Damage.NoTarget"));
  for (const actor of actors) {
    if (!actor.isOwner || !actor.system.resistances) continue;
    await Rolls.rollCheck(actor, {
      type: "resistance", key, tn: SENTIUS.resistTN,
      options: { modifier: flags.resistMod ?? 0 },
      label: fmt("SENTIUS.Cast.ResistLabel", { power: flags.power ?? "", resistance: loc(PENTRA.resistances[key]) })
    });
  }
}

/** Damage that ignores armor (Mockery): straight to Health, no durability check. */
export async function applyDirect(message) {
  const flags = message.flags[MODULE] ?? {};
  for (const actor of chosenActors()) {
    if (!actor.isOwner) {
      ui.notifications.warn(fmt("PENTRA.Damage.NotOwner", { name: actor.name }));
      continue;
    }
    await Rolls.applyWounds(actor, flags.wounds, "torso", { direct: true, source: flags.power });
  }
}

/** Healing powers. Cauterize always burns for 1 wound after it heals. */
export async function applyHealing(message) {
  const flags = message.flags[MODULE] ?? {};
  const actors = chosenActors();
  if (!actors.length) return ui.notifications.warn(loc("PENTRA.Damage.NoTarget"));
  for (const actor of actors) {
    if (!actor.isOwner) {
      ui.notifications.warn(fmt("PENTRA.Damage.NotOwner", { name: actor.name }));
      continue;
    }
    const health = await Rolls.healWounds(actor, flags.heal);
    ui.notifications.info(fmt("PENTRA.Medicine.Healed", { name: actor.name, amount: flags.heal, health, max: actor.system.health.max }));
    if (flags.cauterize) await Rolls.applyWounds(actor, 1, "torso", { direct: true, source: flags.power });
  }
}
