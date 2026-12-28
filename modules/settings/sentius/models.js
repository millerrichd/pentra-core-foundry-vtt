/**
 * Data models: the core character and NPC models, extended with the character's power tradition and deity, and
 * with the armor Sentius adds (enchanted armor, blocking shields).
 */
import { CoreModels } from "./core.js";
import { MODULE, SENTIUS } from "./config.js";
import { shieldArmor } from "./rules.js";

/**
 * Enchanted armor (+1 AR where it covers, while worn and unbroken) and shields the character is blocking with
 * (their AR on the locations they cover, while carried). Runs right after the core totals worn armor.
 * @param {object} system  The actor's system data
 */
function addSentiusArmor(system) {
  const items = system.parent?.items ?? [];
  if (!system.armor) return;
  const enchanted = { torso: 0, arms: 0, legs: 0, head: 0 };
  for (const item of items) {
    if (item.type !== "armor" || !item.system.equipped || item.system.isBroken || !item.getFlag(MODULE, "enchant")) continue;
    for (const loc of Object.keys(enchanted)) if (item.system.coverage[loc]) enchanted[loc] += SENTIUS.enchantBonus;
  }
  const blocking = items.filter(i => i.type === "weapon" && i.system.equipped && i.getFlag(MODULE, "shield") && i.getFlag(MODULE, "blocking"));
  const shield = shieldArmor(blocking.map(i => i.getFlag(MODULE, "shield")));
  for (const loc of Object.keys(system.armor)) system.armor[loc] += (enchanted[loc] ?? 0) + (shield[loc] ?? 0);
  system.sentiusArmor = { enchanted, shield, blocking: blocking.map(i => i.name) };
}

/**
 * The Power talent sets the tradition; an NPC has none, so the GM picks it on the Powers tab (an actor flag).
 * A Powers: Divine caster worships a deity (an actor flag).
 */
function prepareSentius(system) {
  const actor = system.parent;
  const talent = actor?.items.find(i => i.type === "talent" && i.getFlag(MODULE, "power"));
  const chosen = actor?.type === "npc" ? actor.getFlag(MODULE, "tradition") : null;
  system.powerTradition = talent?.getFlag(MODULE, "power") ?? (SENTIUS.traditions[chosen] ? chosen : null);
  system.deity = actor?.getFlag(MODULE, "deity") ?? null;
}

export class SentiusCharacterModel extends CoreModels.PentraCharacterModel {
  _prepareArmor() {
    super._prepareArmor();
    addSentiusArmor(this);
  }

  prepareDerivedData() {
    super.prepareDerivedData();
    prepareSentius(this);
  }
}

export class SentiusNPCModel extends CoreModels.PentraNPCModel {
  _prepareArmor() {
    super._prepareArmor();
    addSentiusArmor(this);
  }

  prepareDerivedData() {
    super.prepareDerivedData();
    prepareSentius(this);
  }
}
