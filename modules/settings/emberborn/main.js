/**
 * Pentra: Emberborn — the Before Common Era survival and civilization-building setting, built into the core system
 * and switched on by the world's Setting choice (see ../index.js).
 *
 * The core calls configure() at the very start of its init, init() at the end of it, and ready() on ready. The core
 * builds its data schemas lazily from its shared PENTRA config, so removing skills in configure() (before any
 * document is prepared) keeps them off every sheet.
 */
import { PENTRA } from "./core.js";
import { EMBERBORN, MODULE, SYSTEM, REMOVED_SKILLS } from "./config.js";
import * as rules from "./rules.js";
import * as Clan from "./clan.js";
import { ClanApp } from "./apps/clan-app.js";
import { EmberbornCharacterSheet } from "./sheets/character-sheet.js";

/* -------------------------------------------------------------------------- */
/*  Rules changes to the core config                                          */
/* -------------------------------------------------------------------------- */

export function configure() {
  /** Driving, Piloting, Electronics, Hacking, Academics, Science and Streetwise don't exist yet. */
  for (const key of REMOVED_SKILLS) delete PENTRA.skills[key];
  /** With Driving and Piloting gone, anything that moves on land or in the air is ridden. */
  Object.assign(PENTRA.vehicleSkills, { land: "riding", air: "riding" });
  /** No money to pay rent with: city days don't cost a lifestyle. */
  PENTRA.useLifestyles = false;
}

/* -------------------------------------------------------------------------- */
/*  Init                                                                      */
/* -------------------------------------------------------------------------- */

export function init() {
  console.log("Pentra | Emberborn | Initializing");

  CONFIG.EMBERBORN = EMBERBORN;
  game.emberborn = { config: EMBERBORN, rules, clan: Clan, open: () => ClanApp.open() };

  // When the clan changes, the Clan window and the Clan panel on open character sheets follow.
  Clan.registerClanSetting(() => {
    ClanApp.refresh();
    for (const app of foundry.applications.instances.values()) {
      if (app instanceof EmberbornCharacterSheet && app.rendered) app.render();
    }
  });

  const { DocumentSheetConfig } = foundry.applications.apps;
  DocumentSheetConfig.registerSheet(Actor, MODULE, EmberbornCharacterSheet, {
    types: ["character"], makeDefault: true, label: "EMBERBORN.Sheet.Character"
  });

  Hooks.on("pentraRollCheck", onRollCheck);
  Hooks.on("updateCombat", onUpdateCombat);
  for (const hook of ["createCombatant", "deleteCombatant", "updateCombatant", "deleteCombat", "createCombat"]) {
    Hooks.on(hook, () => ClanApp.refresh());
  }
  Hooks.on("renderActorDirectory", onRenderActorDirectory);
  Hooks.on("renderCompendiumDirectory", onRenderCompendiumDirectory);
  // The hero list (who eats, who can take a duty) follows player-owned characters.
  for (const hook of ["createActor", "deleteActor", "updateActor"]) Hooks.on(hook, () => ClanApp.refresh());
}

export function ready() {
  Clan.registerClanSocket();
}

/* -------------------------------------------------------------------------- */
/*  Checks                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Emberborn's situational bonuses, added just before the dice are rolled:
 *  - advantage on every action in a scouted tile (p. 5), passed in the check's spec;
 *  - in a night raid, advantage for the heroes' attacks from a prepared camp (p. 5) and +2 from Barricades (p. 8);
 *  - in the week the guards were bolstered, advantage in combat (p. 7).
 */
function onRollCheck(actor, ctx) {
  if (ctx.spec?.emberborn?.advantage) ctx.advantages += 1;
  if (!ctx.isAttack || actor?.type !== "character") return;
  const state = Clan.getState();
  const inRaid = !!state.raid && state.raid.combatId === game.combat?.id;
  if (inRaid && state.campPrepared) ctx.advantages += 1;
  if (state.guards && state.phase === "settlement" && game.combat) ctx.advantages += 1;
  if (inRaid && (state.buildings.barricades ?? 0) > 0 && state.phase === "settlement" && !state.away) {
    ctx.modifier += EMBERBORN.barricadeBonus;
    ctx.parts.push(`${game.i18n.localize("EMBERBORN.Project.barricades")} +${EMBERBORN.barricadeBonus}`);
  }
}

/** At the end of every round of a night raid, the raid die is rolled (p. 6). */
function onUpdateCombat(combat, changed, options) {
  ClanApp.refresh();
  if (!game.users.activeGM?.isSelf || !("round" in changed) || changed.round <= 1 || options?.direction === -1) return;
  const raid = Clan.getState().raid;
  if (raid?.combatId === combat.id) Clan.raidRound(combat);
}

/**
 * Emberborn's gear is the only gear: the core's armor, weapons, kits and vehicles are hidden from the Compendium
 * sidebar. Only the sidebar changes, so picking another setting brings them back.
 */
function onRenderCompendiumDirectory(app, html) {
  for (const name of EMBERBORN.hiddenCorePacks) {
    html.querySelectorAll(`[data-pack="${SYSTEM}.${name}"]`).forEach(el => el.remove());
  }
}

/** A Clan button at the top of the Actors sidebar, for everyone. */
function onRenderActorDirectory(app, html) {
  const actions = html.querySelector(".header-actions") ?? html.querySelector(".directory-header");
  if (!actions || html.querySelector(".emberborn-clan-btn")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "emberborn-clan-btn";
  button.innerHTML = `<i class="fa-solid fa-fire" inert></i> <span>${game.i18n.localize("EMBERBORN.Clan.Title")}</span>`;
  button.addEventListener("click", () => ClanApp.open());
  actions.append(button);
}
