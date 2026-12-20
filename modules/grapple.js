/**
 * Grappling (core v0.10, sizes v0.12): grab a target with Athletics against its Evasion, hold it, throw it, or break free.
 *
 * - Grab: Athletics vs the target's Evasion (a slow, armored foe is easier to hold than a quick, wiry one). Strength
 *   Class shifts it a tier (3) per class: up to three tiers easier when you're stronger, a tier harder when you're one
 *   class weaker, and not possible when you're two or more weaker. On a success the target is Restrained.
 * - Hold: costs an action each round; nothing to roll.
 * - Throw: Athletics vs Stressed (12), shifted the same way. Success: Close range, your direction. Failure: Very
 *   Close, their direction. Either way the hold ends.
 * - Escape: Athletics (brute force, shifted by Strength Class against the grappler) or Acrobatics (slip the hold, no
 *   Strength Class) against the grappler's Evasion. Success ends the hold.
 *
 * Who holds whom lives in two flags: `grappledBy` on the held actor and `grappling` on the grappler (actor UUIDs).
 * Changing a creature the roller doesn't own goes through a chat-card button its owner (usually the GM) clicks.
 */
import { PENTRA } from "./config.js";
import { strengthTierShift, grappleBands } from "./rules.js";
import { rollCheck, singleTarget, reachProblem, strengthOf } from "./rolls.js";

const SYSTEM = "pentra-core-foundry-vtt";
const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Drag and throw distances for this holder, as localized band names (bigger creatures go farther). */
export function bandsFor(actor) {
  const b = grappleBands(actor?.system?.size);
  return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, loc(PENTRA.rangeBands[v])]));
}

/** One difficulty tier in target-number points (Routine 9, Stressed 12, …). */
export const TIER = 3;
/** The throw's target number: Stressed. */
export const THROW_TN = () => PENTRA.difficulties.stressed.tn;

/**
 * The roll modifier for a Strength Class contest: +3 per tier easier, −3 per tier harder; null when the actor can't
 * do it through unaided strength.
 */
export function strengthModifier(mine, theirs) {
  const shift = strengthTierShift(mine, theirs);
  return shift === null ? null : -shift * TIER;
}

/** The creature an actor is holding, if the hold is still on. */
export function heldBy(actor) {
  const uuid = actor?.getFlag(SYSTEM, "grappling");
  const held = uuid ? fromUuidSync(uuid) : null;
  return held && held.getFlag(SYSTEM, "grappledBy") === actor.uuid && held.statuses?.has("restrained") ? held : null;
}

/** Who is holding this actor, if anyone known. */
export function grapplerOf(actor) {
  const uuid = actor?.getFlag(SYSTEM, "grappledBy");
  return uuid ? fromUuidSync(uuid) : null;
}

/** What the sheet shows: grab always; throw and release while holding; escape while restrained. */
export function grappleContext(actor) {
  const held = heldBy(actor);
  const restrained = actor.statuses?.has("restrained");
  const by = restrained ? grapplerOf(actor) : null;
  return { held: held ? { name: held.name } : null, restrained, by: by ? { name: by.name } : null };
}

/** A Strength Class line for the roll card, or a warning and null when it can't be done. */
function strengthLine(actor, other, { mine = strengthOf(actor), theirs = strengthOf(other) } = {}) {
  const value = strengthModifier(mine, theirs);
  const names = { mine: loc(PENTRA.creatureSizes[mine]), task: loc(PENTRA.creatureSizes[theirs]) };
  if (value === null) {
    ui.notifications.warn(fmt("PENTRA.Strength.Impossible", { name: actor.name, ...names }));
    return null;
  }
  return { label: fmt("PENTRA.Grapple.StrengthLine", names), value };
}

/* -------------------------------------------------------------------------- */
/*  Actions                                                                   */
/* -------------------------------------------------------------------------- */

/** Grab the targeted creature: Athletics vs its Evasion. */
export async function grab(actor, { skipDialog = false } = {}) {
  const target = singleTarget();
  if (!target?.actor) return ui.notifications.warn(loc("PENTRA.Grapple.NeedTarget"));
  if (target.actor === actor) return ui.notifications.warn(loc("PENTRA.Grapple.NotSelf"));
  const problem = reachProblem(actor, { unarmed: true, target });
  if (problem) return ui.notifications.warn(fmt("PENTRA.Grapple.NotAdjacent", { target: target.name }));
  const line = strengthLine(actor, target.actor);
  if (!line) return null;

  const tn = target.actor.system.evasion?.value ?? PENTRA.defaultTN;
  const message = await rollCheck(actor, {
    type: "skill", key: "athletics", tn, targetToken: target, skipDialog,
    label: fmt("PENTRA.Grapple.GrabLabel", { target: target.name }),
    note: loc("PENTRA.Grapple.GrabNote"),
    extraModifiers: [line]
  });
  if (!message?.getFlag(SYSTEM, "success")) return message;
  await actor.setFlag(SYSTEM, "grappling", target.actor.uuid);
  return setHold(target.actor, actor, true, fmt("PENTRA.Grapple.Grabbed", { actor: esc(actor.name), target: esc(target.name), drag: bandsFor(actor).drag }));
}

/** Throw the creature you're holding: Athletics vs Stressed. The hold ends either way. */
export async function throwHeld(actor, { skipDialog = false } = {}) {
  const held = heldBy(actor);
  if (!held) return ui.notifications.warn(loc("PENTRA.Grapple.NotHolding"));
  const line = strengthLine(actor, held);
  if (!line) return null;
  const message = await rollCheck(actor, {
    type: "skill", key: "athletics", tn: THROW_TN(), skipDialog,
    label: fmt("PENTRA.Grapple.ThrowLabel", { target: held.name }),
    note: fmt("PENTRA.Grapple.ThrowNote", bandsFor(actor)),
    extraModifiers: [line]
  });
  if (!message) return null;
  const success = message.getFlag(SYSTEM, "success");
  await actor.unsetFlag(SYSTEM, "grappling");
  return setHold(held, actor, false,
    fmt(success ? "PENTRA.Grapple.Thrown" : "PENTRA.Grapple.ThrownShort", { actor: esc(actor.name), target: esc(held.name), ...bandsFor(actor) }));
}

/** Let go of the creature you're holding. */
export async function release(actor) {
  const held = heldBy(actor);
  await actor.unsetFlag(SYSTEM, "grappling");
  if (!held) return null;
  return setHold(held, actor, false, fmt("PENTRA.Grapple.Released", { actor: esc(actor.name), target: esc(held.name) }));
}

/**
 * Break free: Athletics (brute force, Strength Class counts) or Acrobatics (slip the hold) against the grappler's
 * Evasion. Without a known grappler, the dialog asks for the target number.
 */
export async function escape(actor, skill = "athletics", { skipDialog = false } = {}) {
  if (!actor.statuses?.has("restrained")) return ui.notifications.warn(fmt("PENTRA.Grapple.NotRestrained", { name: actor.name }));
  const by = grapplerOf(actor);
  const extra = [];
  if (skill === "athletics" && by) {
    const line = strengthLine(actor, by);
    if (!line) return null;
    extra.push(line);
  }
  const message = await rollCheck(actor, {
    type: "skill", key: skill, tn: by?.system.evasion?.value ?? PENTRA.defaultTN, skipDialog,
    label: fmt(skill === "athletics" ? "PENTRA.Grapple.EscapeForce" : "PENTRA.Grapple.EscapeSlip", { grappler: by?.name ?? "?" }),
    note: by ? loc("PENTRA.Grapple.EscapeNote") : loc("PENTRA.Grapple.EscapeUnknown"),
    extraModifiers: extra
  });
  if (!message?.getFlag(SYSTEM, "success")) return message;
  return setHold(actor, by, false, fmt("PENTRA.Grapple.Escaped", { actor: esc(actor.name) }));
}

/* -------------------------------------------------------------------------- */
/*  Applying the hold                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Restrain (or free) the held creature. Done at once when the user owns it; otherwise a chat card with a button for
 * its owner (the GM) to click.
 */
async function setHold(held, grappler, on, text) {
  if (held.isOwner) {
    await applyHold(held, grappler?.uuid ?? null, on);
    return ChatMessage.create({ content: `<p><i class="fa-solid fa-hands"></i> ${text}</p>` });
  }
  const button = `<button type="button" data-pentra-action="apply-grapple"><i class="fa-solid fa-hands"></i> ${loc(on ? "PENTRA.Grapple.ApplyRestrain" : "PENTRA.Grapple.ApplyFree")}</button>`;
  return ChatMessage.create({
    content: `<div class="pentra chat-card"><p><i class="fa-solid fa-hands"></i> ${text}</p><div class="card-buttons">${button}</div></div>`,
    flags: { [SYSTEM]: { grapple: { heldUuid: held.uuid, grapplerUuid: grappler?.uuid ?? null, on } } }
  });
}

/** Set the Restrained status and the grappledBy flag on the held creature. */
export async function applyHold(held, grapplerUuid, on) {
  if (on) {
    if (!held.statuses.has("restrained")) await held.toggleStatusEffect("restrained", { active: true });
    if (grapplerUuid) await held.setFlag(SYSTEM, "grappledBy", grapplerUuid);
    return;
  }
  if (held.statuses.has("restrained")) await held.toggleStatusEffect("restrained", { active: false });
  if (held.getFlag(SYSTEM, "grappledBy")) await held.unsetFlag(SYSTEM, "grappledBy");
}

/** The chat-card button: the owner applies the change. */
export async function onApplyButton(message, button) {
  const g = message.getFlag(SYSTEM, "grapple");
  const held = g?.heldUuid ? fromUuidSync(g.heldUuid) : null;
  if (!held) return ui.notifications.warn(loc("PENTRA.Damage.NoTarget"));
  if (!held.isOwner) return ui.notifications.warn(fmt("PENTRA.Damage.NotOwner", { name: held.name }));
  await applyHold(held, g.grapplerUuid, g.on);
  button.disabled = true;
}


/**
 * Redraw any open sheet of a creature holding `actor`, so its Throw / Let go row follows the held creature's state
 * (the GM may be the one who restrains or frees it).
 */
export function refreshGrappler(actor) {
  if (!actor?.uuid) return;
  for (const app of foundry.applications.instances.values()) {
    if (app.rendered && app.document?.getFlag?.(SYSTEM, "grappling") === actor.uuid) app.render();
  }
}
