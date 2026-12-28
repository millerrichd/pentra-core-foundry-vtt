/**
 * Pentra: Sentius — the classic-fantasy setting, built into the core system and switched on by the world's Setting
 * choice (see ../index.js).
 *
 * The core calls configure() at the very start of its init, init() at the end of it, and ready() on ready. The core
 * builds its data schemas lazily from its shared PENTRA config, so changing the skills in configure() (before any
 * document is prepared) gives every character and NPC real fields for them.
 */
import { PENTRA, Rolls } from "./core.js";
import { MODULE, SENTIUS, NEW_SKILLS, REMOVED_SKILLS } from "./config.js";
import * as rules from "./rules.js";
import * as models from "./models.js";
import { SentiusItem } from "./documents.js";
import { registerCheckHooks } from "./checks.js";
import * as Powers from "./powers.js";
import * as Enchant from "./enchant.js";
import { SentiusCharacterSheet, SentiusNPCSheet } from "./sheets/character-sheet.js";
import { PowerCaster } from "./apps/caster.js";

/* -------------------------------------------------------------------------- */
/*  Rules additions to the core config                                        */
/* -------------------------------------------------------------------------- */

export function configure() {
  /** One Power skill per arcane, combined and deity skill. Power, Occult and the Drain Die are core. */
  Object.assign(PENTRA.skills, NEW_SKILLS);
  /** Driving, Piloting, Electronics and Hacking aren't used in Sentius. */
  for (const key of REMOVED_SKILLS) delete PENTRA.skills[key];
  /** With Driving and Piloting gone, carts and wagons are driven with Riding. */
  Object.assign(PENTRA.vehicleSkills, SENTIUS.vehicleSkills);
}

/* -------------------------------------------------------------------------- */
/*  Init                                                                      */
/* -------------------------------------------------------------------------- */

export function init() {
  console.log("Pentra | Sentius | Initializing");

  CONFIG.SENTIUS = SENTIUS;
  game.sentius = {
    config: SENTIUS, rules, powers: Powers, enchant: Enchant,
    caster: actor => new PowerCaster(actor).render({ force: true }),
    center: actor => Rolls.center(actor)
  };

  // Documents and data models (the core registered its own during its init, which ran first).
  CONFIG.Item.documentClass = SentiusItem;
  Object.assign(CONFIG.Actor.dataModels, {
    character: models.SentiusCharacterModel,
    npc: models.SentiusNPCModel
  });

  const { DocumentSheetConfig } = foundry.applications.apps;
  DocumentSheetConfig.registerSheet(Actor, MODULE, SentiusCharacterSheet, {
    types: ["character"], makeDefault: true, label: "SENTIUS.Sheet.Character"
  });
  DocumentSheetConfig.registerSheet(Actor, MODULE, SentiusNPCSheet, {
    types: ["npc"], makeDefault: true, label: "SENTIUS.Sheet.NPC"
  });

  registerCheckHooks();
  Hooks.on("renderChatMessageHTML", onRenderChatMessage);
}

/* -------------------------------------------------------------------------- */
/*  Chat cards                                                                */
/* -------------------------------------------------------------------------- */

function onRenderChatMessage(message, html) {
  for (const button of html.querySelectorAll("[data-sentius-action]")) {
    button.addEventListener("click", event => {
      event.preventDefault();
      switch (button.dataset.sentiusAction) {
        case "resist": return Powers.resistPower(message, button.dataset.resistance);
        case "apply-direct": return Powers.applyDirect(message);
        case "apply-heal": return Powers.applyHealing(message);
      }
    });
  }
}
