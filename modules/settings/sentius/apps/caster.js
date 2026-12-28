/**
 * The power builder: choose a power, pick one option from each of its groups, watch the Construction Points, target
 * number, drain range and odds update, then cast it (or save the build for one-click casting).
 */
import { PENTRA } from "../core.js";
import { MODULE, SENTIUS, POWER_SKILLS } from "../config.js";
import * as R from "../rules.js";
import { buildPower, castPreview, castPower } from "../powers.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);

/** Saved builds live on the actor. */
export const savedBuilds = actor => (actor.getFlag(MODULE, "builds") ?? []).map(b => ({ ...b, picks: R.normalizePicks(b.picks) }));

/** The Power skills the actor's tradition opens and they have ranks in, in the rulebook's order. */
export function knownSkills(actor) {
  const tradition = actor.system.powerTradition;
  return Object.keys(POWER_SKILLS)
    .filter(key => R.skillOpen(key, tradition) && (actor.system.skills[key] ?? 0) > 0)
    .map(key => ({ key, rank: actor.system.skills[key], ...POWER_SKILLS[key] }));
}

export class PowerCaster extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {Actor} actor
   * @param {object} [sel]    Initial power selection ({skill, power})
   * @param {object} [picks]  Initial picks
   * @param {object} [build]  The saved build being edited ({id, name}): Save then updates it in place.
   */
  constructor(actor, sel = null, picks = {}, { build = null, ...options } = {}) {
    super({ ...options, id: `sentius-caster-${actor.id}-${build?.id ?? "new"}` });
    this.actor = actor;
    this.sel = sel ?? this.#defaultSelection();
    this.picks = { ...picks };
    this.buildId = build?.id ?? null;
    this.buildName = build?.name ?? "";
  }

  static DEFAULT_OPTIONS = {
    classes: ["pentra", "sentius", "caster"],
    tag: "form",
    window: { title: "SENTIUS.Caster.Title", icon: "fa-solid fa-hand-sparkles", resizable: true },
    position: { width: 520, height: "auto" },
    form: { handler: PowerCaster.#onChange, submitOnChange: true, closeOnSubmit: false },
    actions: {
      cast: PowerCaster.#onCast,
      save: PowerCaster.#onSave,
      saveNew: PowerCaster.#onSaveNew
    }
  };

  static PARTS = { body: { template: `systems/${MODULE}/templates/sentius/apps/caster.hbs` } };

  get title() {
    return fmt("SENTIUS.Caster.TitleFor", { name: this.actor.name });
  }

  /** The first power the actor can cast. */
  #defaultSelection() {
    for (const k of knownSkills(this.actor)) {
      const first = R.skillPowers(k.key).find(p => R.ratingsFor(k.rank).includes(p.rating));
      if (first) return { skill: k.key, power: first.id };
    }
    return {};
  }

  /** @override */
  async _prepareContext() {
    const actor = this.actor;
    const tradition = actor.system.powerTradition;
    const ctx = {
      tradition, traditionLabel: tradition ? loc(SENTIUS.traditions[tradition].label) : null, buildName: this.buildName,
      editing: !!this.buildId && savedBuilds(actor).some(b => b.id === this.buildId)
    };
    if (!tradition) return { ...ctx, noTradition: true };

    // One option group per known skill; powers above the skill's rank are listed but locked.
    ctx.skillGroups = knownSkills(actor).map(k => {
      const unlocked = R.ratingsFor(k.rank);
      return {
        label: `${loc(PENTRA.skills[k.key].label)} (${k.rank})`,
        options: R.skillPowers(k.key).map(p => {
          const open = unlocked.includes(p.rating);
          return {
            value: `${k.key}.${p.id}`, disabled: !open,
            label: `${p.rating} · ${p.name}${open ? "" : ` — ${loc("SENTIUS.Caster.Locked")}`}`,
            selected: this.sel.skill === k.key && this.sel.power === p.id
          };
        })
      };
    });

    const power = buildPower(this.sel);
    if (!power) return { ...ctx, noPower: true };
    this.picks = R.completePicks(power, this.picks);
    const preview = castPreview(actor, power, this.picks);
    ctx.power = {
      name: power.name, text: power.text, rating: power.rating,
      list: loc(SENTIUS.powerLists[power.list].label),
      // Radios are named by group position ("pick:3"), so a group key never reaches Foundry's nested form parsing.
      groups: power.groups.map((g, gi) => ({
        id: g.id, index: gi, label: g.label,
        options: g.options.map((o, i) => ({ index: i, label: o.label, cp: o.cp, checked: i === this.picks[g.id] }))
      }))
    };
    const signed = n => (n >= 0 ? `+${n}` : `${n}`);
    ctx.preview = {
      ...preview,
      roll: `d${preview.die}${signed(preview.bonus)} ${signed(preview.skill)}`,
      problem: preview.problem ? fmt(preview.problem, { name: actor.name, power: power.name }) : null,
      drainDieLabel: preview.drainDie ? `d${preview.drainDie}` : "0"
    };
    return ctx;
  }

  /**
   * Read the form's current values into the selection and picks. Done before every save and cast too, so a
   * change that hasn't been submitted yet (a name still being typed) isn't lost.
   */
  #readForm(form = this.element) {
    if (!(form instanceof HTMLFormElement)) return;
    const value = name => {
      const el = form.elements.namedItem(name);
      if (!el) return undefined;
      return el instanceof RadioNodeList || el.type === "radio" ? (form.querySelector(`[name="${CSS.escape(name)}"]:checked`)?.value) : el.value;
    };
    const chosen = value("power");
    const sel = { ...this.sel };
    if (chosen) [sel.skill, sel.power] = chosen.split(".");
    const samePower = sel.skill === this.sel.skill && sel.power === this.sel.power;
    this.sel = sel;
    this.buildName = value("buildName") ?? this.buildName;
    // Picks belong to the power on screen: when the power changed, the old picks don't apply.
    if (samePower) {
      const power = buildPower(sel);
      const picks = {};
      power?.groups.forEach((g, gi) => {
        const v = value(`pick:${gi}`);
        if (v !== undefined) picks[g.id] = Number(v);
      });
      this.picks = { ...this.picks, ...picks };
    } else this.picks = {};
  }

  static #onChange(event, form) {
    this.#readForm(form);
    this.render();
  }

  static async #onCast() {
    this.#readForm();
    await castPower(this.actor, this.sel, this.picks, { name: this.buildName || null });
    this.render();
  }

  /** Save: updates the build being edited, or adds a new one. */
  static #onSave() {
    return this.#save(false);
  }

  /** Save as new: always adds a build, leaving the one being edited alone. */
  static #onSaveNew() {
    return this.#save(true);
  }

  async #save(asNew) {
    this.#readForm();
    const power = buildPower(this.sel);
    if (!power) return;
    const name = this.buildName.trim() || power.name;
    const entry = { name, sel: { skill: this.sel.skill, power: this.sel.power }, picks: R.completePicks(power, this.picks) };
    const builds = savedBuilds(this.actor);
    const index = asNew ? -1 : builds.findIndex(b => b.id === this.buildId);
    let next;
    if (index >= 0) {
      next = builds.map((b, i) => (i === index ? { ...b, ...entry } : b));
    } else {
      this.buildId = foundry.utils.randomID();
      next = [...builds, { id: this.buildId, ...entry }];
    }
    await this.actor.setFlag(MODULE, "builds", next);
    ui.notifications.info(fmt(index >= 0 ? "SENTIUS.Caster.UpdatedNote" : "SENTIUS.Caster.SavedNote", { name }));
    this.render();
  }
}
