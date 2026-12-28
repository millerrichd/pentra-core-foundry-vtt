/**
 * The core character and NPC sheets with the Sentius Powers tab (powers-tab.js). The character sheet also gets
 * Sentius's additions to the core tabs: Centering and enchanting on the Downtime tab,
 * a Block toggle on shields, and a marker on enchanted gear.
 */
import { PENTRA, PentraCharacterSheet, PentraNPCSheet } from "../core.js";
import { MODULE } from "../config.js";
import * as R from "../rules.js";
import { SentiusPowersMixin } from "./powers-tab.js";
import { enchantItem, enchantmentOf, enchantLabel, removeEnchantment } from "../enchant.js";

const TEMPLATES = `systems/${MODULE}/templates/sentius/actor`;
const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

export class SentiusCharacterSheet extends SentiusPowersMixin(PentraCharacterSheet) {
  static DEFAULT_OPTIONS = {
    classes: ["sentius"],
    actions: {
      enchant: SentiusCharacterSheet.#onEnchant,
      removeEnchant: SentiusCharacterSheet.#onRemoveEnchant,
      toggleBlock: SentiusCharacterSheet.#onToggleBlock
    }
  };

  static PARTS = (() => {
    const core = PentraCharacterSheet.PARTS;
    const parts = {};
    for (const [key, part] of Object.entries(core)) {
      parts[key] = part;
      if (key === "gear") parts.powers = { template: `${TEMPLATES}/tab-powers.hbs`, scrollable: [""] };
    }
    return parts;
  })();

  static TABS = (() => {
    const core = PentraCharacterSheet.TABS.primary;
    const tabs = [...core.tabs];
    tabs.splice(tabs.findIndex(t => t.id === "gear") + 1, 0, { id: "powers", icon: "fa-solid fa-hand-sparkles" });
    return { primary: { ...core, tabs } };
  })();

  /* ------------------------------------------------------------------------ */
  /*  Rendering: additions to the core tabs                                   */
  /* ------------------------------------------------------------------------ */

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    this.#addPowerDowntime();
    this.#addEnchantDowntime();
    this.#decorateGear();
  }

  /** A night of rest (Camp, or a Day of rest in the city) ends enchantments made until dawn: say so for casters. */
  #addPowerDowntime() {
    const root = this.element;
    root.querySelectorAll(".sentius-drain-note").forEach(el => el.remove());
    if (!this.actor.system.powerTradition) return;
    for (const kind of ["camp", "city"]) {
      const hint = root.querySelector(`.downtime-tab [data-action="rest"][data-kind="${kind}"]`)?.closest(".activity")?.querySelector(".hint");
      if (!hint) continue;
      const note = document.createElement("span");
      note.className = "sentius-drain-note";
      note.textContent = ` ${loc("SENTIUS.Drain.RestNote")}`;
      hint.append(note);
    }
  }

  /** Work on a Project (p. 8): casters can enchant a weapon or armor. A row in the City downtime panel. */
  #addEnchantDowntime() {
    const root = this.element;
    root.querySelectorAll(".sentius-enchant").forEach(el => el.remove());
    if (!this.actor.system.powerTradition || !this.isEditable) return;
    const panel = root.querySelector('.downtime-tab [data-action="rest"][data-kind="city"]')?.closest(".downtime-panel");
    if (!panel) return;
    const row = document.createElement("div");
    row.className = "activity sentius-enchant";
    row.innerHTML = `<button type="button" data-action="enchant"><i class="fa-solid fa-wand-magic-sparkles"></i> ${esc(loc("SENTIUS.Enchant.Button"))}</button>
      <span class="hint">${esc(loc("SENTIUS.Enchant.DowntimeHint"))}</span>`;
    const more = panel.querySelector(":scope > p.hint");
    if (more) more.before(row);
    else panel.append(row);
  }

  /** Enchanted gear gets a marker; carried shields get a Block toggle. */
  #decorateGear() {
    const root = this.element;
    root.querySelectorAll(".sentius-enchanted, .sentius-block").forEach(el => el.remove());
    for (const row of root.querySelectorAll(".item-row[data-item-id]")) {
      const item = this.actor.items.get(row.dataset.itemId);
      if (!item) continue;
      const name = row.querySelector(".item-name");
      if (enchantmentOf(item) && name) {
        const mark = document.createElement("span");
        mark.className = "sentius-enchanted";
        mark.dataset.tooltip = `${enchantLabel(item)}${game.user.isGM ? ` · ${loc("SENTIUS.Enchant.RemoveHint")}` : ""}`;
        mark.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i>`;
        if (game.user.isGM) mark.dataset.action = "removeEnchant";
        name.after(mark);
      }
      const shield = item.type === "weapon" ? item.getFlag(MODULE, "shield") : null;
      const controls = row.querySelector(".controls");
      if (shield && controls && item.system.equipped) {
        const blocking = !!item.getFlag(MODULE, "blocking");
        const toggle = document.createElement("a");
        toggle.className = `sentius-block${blocking ? " active" : ""}`;
        toggle.dataset.action = "toggleBlock";
        toggle.dataset.tooltip = fmt(blocking ? "SENTIUS.Shield.Blocking" : "SENTIUS.Shield.Block", {
          ar: shield.ar, locations: R.coverageFrom(shield.coverage).map(l => loc(PENTRA.hitLocations[l].label)).join(", ")
        });
        toggle.innerHTML = `<i class="fa-solid fa-shield${blocking ? "" : "-halved"}"></i>`;
        controls.prepend(toggle);
      }
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Actions                                                                 */
  /* ------------------------------------------------------------------------ */

  static #onEnchant() {
    return enchantItem(this.actor);
  }

  static #onRemoveEnchant(event, target) {
    return removeEnchantment(this._getItem(target));
  }

  /** Declare (or stop) blocking with a carried shield. */
  static #onToggleBlock(event, target) {
    const item = this._getItem(target);
    if (!item || !this.isEditable) return;
    return item.setFlag(MODULE, "blocking", !item.getFlag(MODULE, "blocking"));
  }
}

/**
 * The core NPC sheet with the Sentius Powers tab in place of the core one: the GM picks the NPC's tradition there
 * (a creature has no Power talent), and it builds and casts like a character.
 */
export class SentiusNPCSheet extends SentiusPowersMixin(PentraNPCSheet) {
  static DEFAULT_OPTIONS = { classes: ["sentius"] };

  static PARTS = { ...PentraNPCSheet.PARTS, powers: { template: `${TEMPLATES}/tab-powers.hbs`, scrollable: [""] } };
}
