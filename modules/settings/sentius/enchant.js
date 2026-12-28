/**
 * Work on a Project: enchanting (p. 8). A caster with a Power talent rolls an unskilled Power check against the
 * standard target number to give one of their weapons +1 to hit, or a suit of armor +1 AR, until the next dawn.
 * The same check, plus one level of their Power attribute, makes it permanent.
 */
import { Rolls } from "./core.js";
import { MODULE, SYSTEM, SENTIUS } from "./config.js";
import { enchantKind, enchantProblem } from "./rules.js";

const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** The item's enchantment ({permanent, by}) or null. */
export const enchantmentOf = item => item?.getFlag(MODULE, "enchant") ?? null;

/** A short label for an enchanted item ("+1 to hit, until dawn"). */
export function enchantLabel(item) {
  const e = enchantmentOf(item);
  if (!e) return "";
  return fmt(`SENTIUS.Enchant.Label.${enchantKind(item.type)}`, {
    bonus: SENTIUS.enchantBonus, when: loc(e.permanent ? "SENTIUS.Enchant.Permanent" : "SENTIUS.Enchant.UntilDawn")
  });
}

/** Warn and report that nothing happened (so the city day's lifestyle isn't used up). */
function warn(text) {
  ui.notifications.warn(text);
  return null;
}

/** Post a short chat line for the actor. */
function announce(actor, icon, text) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="pentra chat-card"><p><i class="fa-solid ${icon}"></i> ${text}</p></div>`
  });
}

/**
 * Enchanting is a city downtime activity (Work on a Project): it needs the day's lifestyle, and uses it up.
 */
export function enchantItem(actor) {
  return Rolls.cityActivity(actor, () => enchantAttempt(actor));
}

/** Open the enchanting dialog for a caster, roll, and enchant the chosen item on a success. */
async function enchantAttempt(actor) {
  const tradition = actor.system.powerTradition;
  if (!tradition) return warn(fmt("SENTIUS.Enchant.NotCaster", { name: actor.name }));
  const candidates = actor.items.filter(i => enchantKind(i.type) && !enchantmentOf(i)?.permanent);
  if (!candidates.length) return warn(fmt("SENTIUS.Enchant.NoItems", { name: actor.name }));

  const { DialogV2 } = foundry.applications.api;
  const options = candidates.map(i => {
    const current = enchantmentOf(i) ? ` (${esc(enchantLabel(i))})` : "";
    return `<option value="${i.id}">${esc(i.name)} · ${esc(loc(`SENTIUS.Enchant.Kind.${enchantKind(i.type)}`))}${current}</option>`;
  }).join("");
  const choice = await DialogV2.prompt({
    window: { title: fmt("SENTIUS.Enchant.Title", { name: actor.name }), icon: "fa-solid fa-wand-magic-sparkles" },
    content: `<p class="hint">${esc(loc("SENTIUS.Enchant.Hint"))}</p>
      <div class="form-group"><label>${esc(loc("SENTIUS.Enchant.Item"))}</label><select name="enchantItem">${options}</select></div>
      <div class="form-group"><label>${esc(loc("SENTIUS.Enchant.MakePermanent"))}</label><input type="checkbox" name="permanent"></div>
      <p class="hint">${esc(fmt("SENTIUS.Enchant.PermanentHint", { power: actor.system.attributes.power?.formatted ?? "" }))}</p>`,
    ok: {
      label: loc("SENTIUS.Enchant.Roll"), icon: "fa-solid fa-dice-d12",
      // Read by namedItem: a field called "item" would collide with the built-in elements.item() method.
      callback: (event, button) => {
        const els = button.form.elements;
        return { id: els.namedItem("enchantItem").value, permanent: els.namedItem("permanent").checked };
      }
    },
    rejectClose: false
  });
  if (!choice) return null;
  const item = actor.items.get(choice.id);
  if (!item) return null;

  const powerRank = actor.system.attributes.power?.rank ?? 0;
  const problem = enchantProblem({ type: item.type, enchant: enchantmentOf(item) }, { tradition, powerRank, permanent: choice.permanent });
  if (problem) return warn(fmt(problem, { name: actor.name, item: item.name }));

  // The check: an unskilled Power roll against the standard target number.
  const msg = await Rolls.rollCheck(actor, {
    type: "attribute", key: "power",
    label: fmt("SENTIUS.Enchant.RollLabel", { item: item.name }),
    note: loc(choice.permanent ? "SENTIUS.Enchant.RollNotePermanent" : "SENTIUS.Enchant.RollNote")
  });
  if (!msg) return null;
  if (!msg.getFlag(SYSTEM, "success")) {
    return announce(actor, "fa-wand-magic-sparkles", esc(fmt("SENTIUS.Enchant.Failed", { name: actor.name, item: item.name })));
  }

  // Permanent: the caster gives up one level of Power (d6+6 → d8+4), on a success only.
  if (choice.permanent) await actor.update({ "system.attributes.power.rank": powerRank - 1 }, { pentraBypass: true });
  await item.setFlag(MODULE, "enchant", { permanent: !!choice.permanent, by: actor.name });
  return announce(actor, "fa-wand-magic-sparkles", esc(fmt(choice.permanent ? "SENTIUS.Enchant.DonePermanent" : "SENTIUS.Enchant.Done", {
    name: actor.name, item: item.name, effect: enchantLabel(item), power: actor.system.attributes.power?.formatted ?? ""
  })));
}

/** At dawn (after a night's rest) temporary enchantments on the actor's items fade. */
export async function expireEnchantments(actor) {
  const fading = actor.items.filter(i => enchantmentOf(i) && !enchantmentOf(i).permanent);
  if (!fading.length) return;
  for (const item of fading) await item.unsetFlag(MODULE, "enchant");
  return announce(actor, "fa-sun", esc(fmt("SENTIUS.Enchant.Faded", { name: actor.name, items: fading.map(i => i.name).join(", ") })));
}

/** GM: take an enchantment off an item. */
export function removeEnchantment(item) {
  if (!game.user.isGM || !enchantmentOf(item)) return;
  return item.unsetFlag(MODULE, "enchant");
}
