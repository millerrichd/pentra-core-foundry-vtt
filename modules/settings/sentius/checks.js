/**
 * Listeners on the core system's extension points (and a few Foundry hooks) that put Sentius's rules into every
 * check and rest.
 */
import { PENTRA } from "./core.js";
import { MODULE, SENTIUS, POWER_SKILLS } from "./config.js";
import { skillOpen } from "./rules.js";
import { expireEnchantments } from "./enchant.js";

const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);

/** pentraRollCheck: an enchanted weapon hits at +1. */
export function onRollCheck(actor, ctx) {
  const { spec, isAttack } = ctx;
  if (!isAttack || spec.unarmed || !spec.weapon?.getFlag?.(MODULE, "enchant")) return;
  ctx.modifier += SENTIUS.enchantBonus;
  ctx.parts.push(`${fmt("SENTIUS.Enchant.HitPart", { name: spec.weapon.name })} +${SENTIUS.enchantBonus}`);
}

/** pentraRest: the dawn ends temporary enchantments. (Lost Drain comes back in the core's rest.) */
export async function onRest(actor) {
  await expireEnchantments(actor);
}

/**
 * Players can only put points into the Power skills their Power talent opens (Arcane: Of Arcane and Of Combined;
 * Divine: Of Divine and Of Combined). The GM is never blocked.
 */
export function onPreUpdateActor(actor, changed, options, userId) {
  if (actor.type !== "character" || options.pentraBypass || game.users.get(userId)?.isGM) return;
  const skills = changed.system?.skills ?? {};
  const prev = actor._source.system.skills;
  const tradition = actor.system.powerTradition;
  for (const [key, value] of Object.entries(skills)) {
    const info = POWER_SKILLS[key];
    if (!info || !(value > (prev[key] ?? 0)) || skillOpen(key, tradition)) continue;
    ui.notifications.warn(fmt(tradition ? "SENTIUS.Power.SkillLocked" : "SENTIUS.Power.SkillNeedsTalent", {
      skill: loc(PENTRA.skills[key].label), list: loc(SENTIUS.powerLists[info.list].label)
    }));
    actor.sheet?.render();
    return false;
  }
}

export function registerCheckHooks() {
  Hooks.on("pentraRollCheck", onRollCheck);
  Hooks.on("pentraRest", onRest);
  Hooks.on("preUpdateActor", onPreUpdateActor);
}
