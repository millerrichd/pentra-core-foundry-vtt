/**
 * Pentra: Edgeliner — the corporate-dystopia setting, built into the core system and switched on by the world's
 * Setting choice (see ../index.js).
 *
 * The core calls configure() at the very start of its init and init() at the end of it, and ready() on ready. The
 * core builds its data schemas lazily from its shared PENTRA config, so adding the new skills and the Strain trait in
 * configure() (before any document is prepared) gives every character and NPC real fields for them.
 */
import { PENTRA, Rolls } from "./core.js";
import { MODULE, TYPES, NEW_SKILLS, EDGELINER } from "./config.js";
import * as rules from "./rules.js";
import * as models from "./models.js";
import { EdgelinerItem, EdgelinerCombat, EdgelinerCombatant } from "./documents.js";
import { registerCheckHooks } from "./checks.js";
import * as Powers from "./powers.js";
import * as Hacking from "./hacking.js";
import * as Drones from "./drones.js";
import { EdgelinerCharacterSheet } from "./sheets/character-sheet.js";
import { EdgelinerItemSheet } from "./sheets/item-sheet.js";
import { DelveApp, registerDelveSetting, registerDelveSocket } from "./apps/delve.js";
import { PowerCaster } from "./apps/caster.js";

/** Edgeliner's item types: registered in every world, so its compendiums open whatever the setting. */
export const itemModels = {
  [TYPES.cyberware]: models.CyberwareModel,
  [TYPES.cyberdeck]: models.CyberdeckModel,
  [TYPES.deckmodule]: models.DeckModuleModel,
  [TYPES.deckprogram]: models.DeckProgramModel
};

/* -------------------------------------------------------------------------- */
/*  Rules additions to the core config                                        */
/* -------------------------------------------------------------------------- */

export function configure() {
  /** One Power skill per psychic discipline, totem aspect and word of power. Power, Occult and the Drain Die are core. */
  Object.assign(PENTRA.skills, NEW_SKILLS);
  /** Strain: how much cyberware the body can take. Talents and hindrances move it like any trait. */
  PENTRA.traits.strain = { label: "EDGELINER.Trait.strain", type: "number", base: EDGELINER.baseStrain };
}

/* -------------------------------------------------------------------------- */
/*  Init                                                                      */
/* -------------------------------------------------------------------------- */

export function init() {
  console.log("Pentra | Edgeliner | Initializing");

  CONFIG.EDGELINER = EDGELINER;
  game.edgeliner = {
    config: EDGELINER, rules, powers: Powers, hacking: Hacking, drones: Drones,
    delves: () => DelveApp.open(),
    caster: actor => new PowerCaster(actor).render({ force: true }),
    center: actor => Rolls.center(actor)
  };

  // Documents and data models (the core registered its own during its init, which ran first).
  CONFIG.Item.documentClass = EdgelinerItem;
  CONFIG.Combat.documentClass = EdgelinerCombat;
  CONFIG.Combatant.documentClass = EdgelinerCombatant;
  Object.assign(CONFIG.Actor.dataModels, {
    character: models.EdgelinerCharacterModel,
    npc: models.EdgelinerNPCModel
  });
  Object.assign(CONFIG.Item.dataModels, itemModels);

  // Sheets
  const { DocumentSheetConfig } = foundry.applications.apps;
  DocumentSheetConfig.registerSheet(Actor, MODULE, EdgelinerCharacterSheet, {
    types: ["character"], makeDefault: true, label: "EDGELINER.Sheet.Character"
  });
  DocumentSheetConfig.registerSheet(Item, MODULE, EdgelinerItemSheet, {
    types: Object.values(TYPES), makeDefault: true, label: "EDGELINER.Sheet.Item"
  });

  registerDelveSetting();
  registerCheckHooks();
  Hooks.on("renderChatMessageHTML", onRenderChatMessage);
  Hooks.on("renderActorDirectory", onRenderActorDirectory);
  for (const hook of ["createActor", "updateActor", "deleteActor", "updateItem", "createItem", "deleteItem", "createToken", "deleteToken"]) Hooks.on(hook, refreshEdgeliner);
}

export function ready() {
  registerDelveSocket();
}

/* -------------------------------------------------------------------------- */
/*  Chat cards                                                                */
/* -------------------------------------------------------------------------- */

function onRenderChatMessage(message, html) {
  for (const button of html.querySelectorAll("[data-edgeliner-action]")) {
    button.addEventListener("click", event => {
      event.preventDefault();
      switch (button.dataset.edgelinerAction) {
        case "resist": return Powers.resistPower(message, button.dataset.resistance);
        case "apply-direct": return Powers.applyDirect(message);
        case "apply-heal": return Powers.applyHealing(message);
        case "burst-disable": return Hacking.disableFromBurst(message);
      }
    });
  }
}

/* -------------------------------------------------------------------------- */
/*  Sidebar and sheet refreshes                                               */
/* -------------------------------------------------------------------------- */

/** A Delves button at the top of the Actors sidebar, beside the core's Clocks and Counters (GM and players). */
function onRenderActorDirectory(app, html) {
  if (html.querySelector(".edgeliner-delves-btn")) return;
  const actions = html.querySelector(".header-actions") ?? html.querySelector(".directory-header");
  if (!actions) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "edgeliner-delves-btn";
  button.innerHTML = `<i class="fa-solid fa-network-wired" inert></i> <span>${game.i18n.localize("EDGELINER.Delve.Title")}</span>`;
  button.addEventListener("click", () => DelveApp.open());
  actions.append(button);
}

/** Character sheets list their drones, and the Delve tracker shows decks: redraw them when those change. */
function refreshEdgeliner(doc) {
  // Drones show on their operator's sheet: refresh when one is bought, sold, changed, or placed on the scene.
  const actor = doc instanceof Actor ? doc : doc instanceof TokenDocument ? doc.actor : doc.parent;
  if (Drones.isDrone(actor) || actor?.type === "vehicle") {
    for (const app of foundry.applications.instances.values()) {
      if (app instanceof EdgelinerCharacterSheet && app.rendered) app.render();
    }
  }
  if (doc instanceof Item && doc.type === TYPES.cyberdeck) DelveApp.refresh();
}
