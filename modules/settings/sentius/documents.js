/**
 * The core Item document with Sentius's rules layered on: one Power talent per character and ancestral languages
 * (the Calari's choice of attribute boost is a core feature now).
 */
import { PENTRA, PentraItem } from "./core.js";
import { MODULE, SENTIUS } from "./config.js";
import { languagesForAncestry } from "./rules.js";

const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);

export class SentiusItem extends PentraItem {
  /** @override */
  async _preCreate(data, options, user) {
    const actor = this.parent;
    // Hard rule first, so a talent that's refused never charges Karma (core asks for it in super._preCreate).
    if (actor instanceof Actor && !options.pentraBypass && this.#powerRuleProblem(actor)) return false;
    return super._preCreate(data, options, user);
  }

  /**
   * The Power talents: only one per character (p. 4: "No other Powers talent"). A hard rule, the GM included.
   * @returns {boolean} true if blocked
   */
  #powerRuleProblem(actor) {
    if (this.type !== "talent" || !this.getFlag(MODULE, "power")) return false;
    const other = actor.items.find(i => i.type === "talent" && i.getFlag(MODULE, "power"));
    if (!other) return false;
    ui.notifications.warn(fmt("SENTIUS.Power.OnlyOne", { name: this.name, other: other.name }));
    return true;
  }

  /** An ancestry names the native language. @override */
  _onCreate(data, options, userId) {
    super._onCreate(data, options, userId);
    const actor = this.parent;
    if (userId !== game.user.id || this.type !== "ancestry" || actor?.type !== "character") return;
    const language = this.getFlag(MODULE, "language");
    if (!language) return;
    const names = Object.fromEntries(Object.keys(SENTIUS.languages).map(k => [k, loc(`SENTIUS.Language.${k}`)]));
    const next = languagesForAncestry(actor._source.system.languages ?? [], language, {
      names, nativeRank: PENTRA.nativeLanguageRank
    });
    actor.update({ "system.languages": next }, { pentraBypass: true });
  }
}
