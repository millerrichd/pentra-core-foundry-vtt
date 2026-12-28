/**
 * The core character sheet with Emberborn's additions: a Clan panel at the top of the Downtime tab (what the clan
 * needs today and the hero's duty), and the modern city activities Emberborn doesn't have taken away.
 */
import { PentraCharacterSheet, CoreRules } from "../core.js";
import { EMBERBORN } from "../config.js";
import * as Clan from "../clan.js";
import { ClanApp } from "../apps/clan-app.js";

const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

export class EmberbornCharacterSheet extends PentraCharacterSheet {
  static DEFAULT_OPTIONS = {
    classes: ["emberborn"],
    actions: {
      openClan: () => ClanApp.open()
    }
  };

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    this.#addClanPanel();
    this.#removeMissingActivities();
  }

  /** The clan at a glance, and this hero's duty for the day (or choice for the week). */
  #addClanPanel() {
    const root = this.element;
    root.querySelector(".emberborn-clan-panel")?.remove();
    const tab = root.querySelector(".downtime-tab");
    if (!tab) return;
    const s = Clan.getState();
    const duty = s.duties[this.actor.id];
    const today = duty
      ? fmt("EMBERBORN.Sheet.Duty", { duty: Clan.dutyName(duty.duty) })
      : loc(s.phase === "settlement" && !s.away ? "EMBERBORN.Sheet.NoChoice" : "EMBERBORN.Sheet.NoDuty");
    const panel = document.createElement("section");
    panel.className = "panel downtime-panel emberborn-clan-panel";
    panel.innerHTML = `
      <header><h3><i class="fa-solid fa-fire"></i> ${esc(loc("EMBERBORN.Clan.Title"))}</h3></header>
      <div class="activity">
        <button type="button" data-action="openClan"><i class="fa-solid fa-people-roof"></i> ${esc(loc("EMBERBORN.Sheet.Open"))}</button>
        <span class="hint">${esc(fmt("EMBERBORN.Sheet.Summary", {
          members: s.members, food: s.food, condition: CoreRules.formatDie(s.condition)
        }))} <strong>${esc(today)}</strong></span>
      </div>`;
    tab.prepend(panel);
  }

  /** No clinics in the Before Common Era, and no paid work. */
  #removeMissingActivities() {
    for (const action of EMBERBORN.removedCityActions) {
      this.element.querySelectorAll(`.downtime-tab [data-action="${action}"]`).forEach(el => el.closest(".activity")?.remove());
    }
  }
}
