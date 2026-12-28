/**
 * The Powers tab, shared by the character sheet and the NPC sheet: tradition, deity, Power and the Drain Die, the
 * powers each trained skill unlocks, building and casting. A character's tradition comes from their Power talent;
 * an NPC has none, so the GM picks it on the tab (stored as an actor flag).
 */
import { PENTRA, Rolls } from "../core.js";
import { MODULE, SENTIUS, POWER_SKILLS } from "../config.js";
import * as R from "../rules.js";
import { PowerCaster, savedBuilds } from "../apps/caster.js";
import { castPower, buildPower } from "../powers.js";

const loc = key => game.i18n.localize(key);
const die = n => (n ? `d${n}` : "0");

export const SentiusPowersMixin = Base => class SentiusPowers extends Base {
  static DEFAULT_OPTIONS = {
    actions: {
      openCaster: SentiusPowers.#onOpenCaster,
      castBuild: SentiusPowers.#onCastBuild,
      editBuild: SentiusPowers.#onEditBuild,
      deleteBuild: SentiusPowers.#onDeleteBuild,
      center: SentiusPowers.#onCenter
    }
  };

  /** Under Power, only the skills the tradition opens. @override */
  _prepareSkills(attribute) {
    const skills = super._prepareSkills(attribute);
    if (attribute !== "power") return skills;
    const tradition = this.actor.system.powerTradition;
    return skills.filter(s => R.skillOpen(s.key, tradition));
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.sentius = { ...context.sentius, powers: this._preparePowers() };
    return context;
  }

  _preparePowers() {
    const actor = this.actor;
    const sys = actor.system;
    const tradition = sys.powerTradition;
    const npc = actor.type === "npc";
    const out = {
      tradition, traditionLabel: tradition ? loc(SENTIUS.traditions[tradition].label) : null,
      npc,
      traditions: npc
        ? Object.fromEntries(Object.entries(SENTIUS.traditions).map(([k, t]) => [k, loc(t.label)]))
        : null,
      attribute: sys.attributes.power?.formatted,
      pab: sys.attributes.power?.bonus ?? 0,
      drain: { value: die(sys.drainDie.value), max: die(sys.drainDie.max), full: sys.drainDie.value >= sys.drainDie.max, empty: !sys.drainDie.value }
    };
    if (!tradition) return out;

    if (tradition === "divine") {
      const deity = SENTIUS.deities[sys.deity];
      out.deity = sys.deity;
      out.deities = Object.fromEntries(Object.entries(SENTIUS.deities).map(([k, d]) => [k, d.name]));
      out.deityInfo = deity ? { titles: deity.titles.join(" · "), takeaways: deity.takeaways } : null;
    }

    out.lists = R.traditionLists(tradition).map(list => {
      const skills = Object.entries(POWER_SKILLS).filter(([, info]) => info.list === list).map(([key]) => {
        const rank = sys.skills[key] ?? 0;
        const unlocked = R.ratingsFor(rank);
        return {
          key, rank, label: loc(PENTRA.skills[key].label),
          powers: R.skillPowers(key).map(p => ({ id: p.id, name: p.name, rating: p.rating, text: p.text, locked: !unlocked.includes(p.rating) }))
        };
      });
      return {
        key: list, label: loc(SENTIUS.powerLists[list].label),
        trained: skills.filter(s => s.rank > 0),
        untrained: skills.filter(s => s.rank <= 0).map(s => s.label).join(", ")
      };
    });
    out.anyTrained = out.lists.some(l => l.trained.length);

    out.builds = savedBuilds(actor).map(b => {
      const power = buildPower(b.sel);
      if (!power) return { ...b, broken: true };
      const picks = R.completePicks(power, b.picks);
      const cp = R.constructionPoints(power, picks);
      return { ...b, power: power.name, cp, tn: R.powerTN(cp), drain: R.drainTop(cp) };
    });
    return out;
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    const deity = this.element.querySelector("select.deity-select");
    deity?.addEventListener("change", event => {
      event.stopPropagation();
      this.actor.setFlag(MODULE, "deity", deity.value);
    });
    const tradition = this.element.querySelector("select.tradition-select");
    tradition?.addEventListener("change", event => {
      event.stopPropagation();
      this.actor.setFlag(MODULE, "tradition", tradition.value || null);
    });
  }

  static async #onOpenCaster(event, target) {
    const { skill, power } = target.dataset;
    const sel = skill && power ? { skill, power } : null;
    // A new-power builder is already open: close it so this one starts on the power clicked.
    await foundry.applications.instances.get(`sentius-caster-${this.actor.id}-new`)?.close();
    return new PowerCaster(this.actor, sel).render({ force: true });
  }

  _build(target) {
    const id = target.closest("[data-build-id]")?.dataset.buildId;
    return savedBuilds(this.actor).find(b => b.id === id);
  }

  static #onCastBuild(event, target) {
    const b = this._build(target);
    if (b) return castPower(this.actor, b.sel, b.picks, { name: b.name });
  }

  static #onEditBuild(event, target) {
    const b = this._build(target);
    if (!b) return;
    // One editor per build: bring an open one forward instead of opening a second.
    const open = foundry.applications.instances.get(`sentius-caster-${this.actor.id}-${b.id}`);
    if (open) return open.bringToFront();
    return new PowerCaster(this.actor, b.sel, b.picks, { build: b }).render({ force: true });
  }

  static #onDeleteBuild(event, target) {
    const b = this._build(target);
    if (b) return this.actor.setFlag(MODULE, "builds", savedBuilds(this.actor).filter(x => x.id !== b.id));
  }

  /** Centering (core rules): recover one size of the Drain Die. */
  static #onCenter() {
    return Rolls.center(this.actor);
  }
};
