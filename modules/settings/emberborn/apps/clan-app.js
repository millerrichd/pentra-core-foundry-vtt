/**
 * The Clan window: the clan's state, the Wilderness Clock (Dawn → Duties → Travel → Discovery → Camp → Nightfall),
 * fire, projects, the settlement and the Settlement Clock. Everyone can open it; players take duties and roll for
 * their own heroes, the GM runs the clock.
 */
import { CoreRules } from "../core.js";
import { EMBERBORN as E, MODULE } from "../config.js";
import * as R from "../rules.js";
import * as Clan from "../clan.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const loc = key => game.i18n.localize(key);
const fmt = (key, data) => game.i18n.format(key, data);
const die = faces => CoreRules.formatDie(faces);

export class ClanApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static #instance;

  static DEFAULT_OPTIONS = {
    id: "emberborn-clan",
    classes: ["pentra", "emberborn", "emberborn-clan"],
    window: { title: "EMBERBORN.Clan.Title", icon: "fa-solid fa-fire", resizable: true },
    position: { width: 640, height: 760 },
    actions: {
      dawn: () => Clan.dawn(),
      travel: ClanApp.#onTravel,
      camp: () => Clan.establishCamp(),
      nightfall: () => Clan.nightfall(),
      duty: ClanApp.#onDuty,
      discover: ClanApp.#onDiscover,
      search: ClanApp.#onSearch,
      weekly: ClanApp.#onWeekly,
      startProject: (event, target) => Clan.startProject(target.dataset.key),
      removeProject: ClanApp.#onRemoveProject,
      payTimber: (event, target) => Clan.payTimber(target.dataset.id),
      startRaid: () => Clan.startRaid(),
      raidRound: () => game.combat && Clan.raidRound(game.combat),
      endRaid: () => Clan.endRaid(),
      settleHere: () => Clan.settleHere(),
      beginSettlement: () => Clan.beginSettlement(),
      expedition: () => Clan.startExpedition(),
      endExpedition: () => Clan.endExpedition(),
      endWeek: () => Clan.endWeek(),
      reset: () => Clan.resetClan(),
      // Not "tab": Foundry v14 claims that action name for its own tab groups and never calls ours.
      clanTab: ClanApp.#onTab
    }
  };

  /** Open no taller than the screen (less room for the title bar and the hotbar); the body scrolls. */
  _initializeApplicationOptions(options) {
    const opts = super._initializeApplicationOptions(options);
    if (typeof opts.position?.height === "number") opts.position.height = Math.min(opts.position.height, Math.max(window.innerHeight - 100, 300));
    return opts;
  }

  static PARTS = { body: { template: `systems/${MODULE}/templates/emberborn/clan.hbs`, scrollable: [""] } };

  /** Which tab is showing: "clock", "projects" or "log". */
  #tab = "clock";

  static open() {
    this.#instance ??= new this();
    return this.#instance.render({ force: true });
  }

  static refresh() {
    if (this.#instance?.rendered) this.#instance.render();
  }

  /** @override */
  async _prepareContext() {
    const s = Clan.getState();
    const isGM = game.user.isGM;
    const settlement = s.phase === "settlement";
    const wilderness = !settlement || s.away;
    const heroes = Clan.heroes();
    const weather = s.weather ? E.weather[s.weather] : null;
    const fire = Clan.hasFire(s);

    const projectName = key => loc(`EMBERBORN.Project.${key}`);
    const activeProjects = s.projects.map(p => ({
      ...p, name: projectName(p.key), target: die(E.projects[p.key].die),
      progressLabel: p.progress ? die(p.progress) : "—",
      phaseLabel: loc(`EMBERBORN.Project.Phase.${p.phase}`),
      skill: loc(`PENTRA.Skill.${p.phase === "research" ? "research" : "crafting"}`),
      crew: R.projectCrew(E.projects[p.key].die),
      timber: E.projects[p.key].timber
    }));

    const dutyKeys = Object.keys(E.duties).filter(k => k !== "project" || s.projects.length);
    const heroRows = heroes.map(a => {
      const chosen = s.duties[a.id];
      return {
        id: a.id, uuid: a.uuid, name: a.name, img: a.img, owner: a.isOwner,
        chosen: chosen ? `${Clan.dutyName(chosen.duty)}${chosen.duty === "guards" ? "" : ` · ${loc(chosen.success ? "EMBERBORN.Success" : "EMBERBORN.Failure")}`}` : null,
        success: chosen?.success
      };
    });

    const groups = E.projectGroups.map(group => ({
      key: group,
      label: loc(`EMBERBORN.Project.Group.${group}`),
      projects: Object.entries(E.projects).filter(([, p]) => p.group === group).map(([key, p]) => {
        const problem = Clan.projectProblem(s, key);
        return {
          key, name: projectName(key), die: die(p.die), timber: p.timber, food: p.food,
          researchOnly: p.researchOnly, known: !!s.known[key], built: s.buildings[key] ?? 0,
          hint: loc(`EMBERBORN.Project.${key}Hint`), problem,
          canStart: isGM && !problem
        };
      })
    }));

    const attributes = terrain => E.settlementAttributes.map(k => ({ label: loc(`EMBERBORN.Settlement.${k}`), value: E.terrains[terrain]?.[k] ?? 0 }));
    const raidCombat = s.raid ? game.combats.get(s.raid.combatId) : null;
    const housing = R.housingSpace(s.buildings);

    return {
      isGM, tab: this.#tab, s, settlement, wilderness,
      dayLabel: settlement && !s.away ? fmt("EMBERBORN.Week.Label", { turn: s.turn + 1 }) : fmt("EMBERBORN.Dawn.DayLabel", { day: s.day || "—" }),
      condition: die(s.condition),
      conditionDice: [0, 4, 6, 8, 10, 12].map(d => ({ value: d, label: die(d), selected: d === s.condition })),
      nightDice: [4, 6, 8, 10, 12].map(d => ({ value: d, label: die(d), selected: d === s.nightDie })),
      conditionLost: s.condition === 0,
      nightDie: die(s.nightDie),
      nightRange: R.nightfallRange({ defensible: s.defensible, predator: s.predator, fire }),
      fire,
      fireStatus: loc(s.fire.make ? "EMBERBORN.Fire.Make" : s.fire.lit ? "EMBERBORN.Fire.Lit" : s.fire.carry ? "EMBERBORN.Fire.Out" : s.fire.found ? "EMBERBORN.Fire.Found" : "EMBERBORN.Fire.None"),
      weatherLabel: s.weather ? loc(`EMBERBORN.Weather.${s.weather}`) : loc("EMBERBORN.Weather.none"),
      weatherHint: Clan.weatherHint(s.weather),
      flameDie: weather && s.fire.lit && !s.fire.make ? die(weather.flame) : null,
      foodNeeded: R.foodNeeded(s.members, heroes.length, { expedition: s.away, days: wilderness ? 1 : E.mealsPerWeek }),
      month: { ...R.monthEnd({ food: s.food, members: s.members, space: R.housingSpace(s.buildings) }), owed: Math.max(-s.food, 0) },
      housingFree: Math.max(R.housingSpace(s.buildings) - s.members, 0),
      heroCount: heroes.length,
      terrainLabel: loc(`EMBERBORN.Terrain.${s.terrain}`),
      terrains: Object.entries(E.terrains).map(([key, t]) => ({
        key, label: loc(`EMBERBORN.Terrain.${key}`), cost: R.travelCost(key, s.weather), selected: key === s.terrain
      })),
      discoveryDifficulty: loc(`PENTRA.Difficulty.${R.discoveryDifficulty(Math.max(s.daysInTile, 1))}`),
      dutyOptions: dutyKeys.map(k => ({ key: k, label: Clan.dutyName(k), hint: loc(`EMBERBORN.Duty.${k}Hint`) })),
      weeklyOptions: ["feed", "guards", "project"].filter(k => k !== "project" || s.projects.length).map(k => ({ key: k, label: Clan.dutyName(k) })),
      heroRows,
      activeProjects,
      groups,
      buildings: Object.entries(s.buildings).filter(([, n]) => n > 0).map(([k, n]) => ({ name: projectName(k), count: n })),
      known: Object.keys(s.known).filter(k => s.known[k] && E.projects[k]?.researchOnly).map(projectName).join(", "),
      housing, housingNeeded: s.members,
      settlementReady: R.settlementReady(s.buildings, s.members),
      currentAttributes: attributes(s.terrain),
      settlementTerrainLabel: s.settlementTerrain ? loc(`EMBERBORN.Terrain.${s.settlementTerrain}`) : null,
      settlementAttributes: s.settlementTerrain ? attributes(s.settlementTerrain) : null,
      crew: Clan.crewInUse(s),
      weeklyFood: R.weeklyFood(s.buildings, s.weekFood),
      populationIn: E.populationEvery - (s.turn % E.populationEvery),
      raid: s.raid ? { die: die(s.raid.die), ...Clan.hostiles(raidCombat) } : null,
      canStartRaid: isGM && !s.raid && !!game.combat,
      log: s.log.map(l => ({ ...l, dayLabel: l.day ? fmt("EMBERBORN.Dawn.DayShort", { day: l.day }) : "" }))
    };
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    if (!game.user.isGM) return;
    // GM edits: numbers, die sizes, the current terrain and tile flags.
    for (const el of this.element.querySelectorAll("[data-clan-value]")) {
      el.addEventListener("change", () => Clan.setValue(el.dataset.clanValue, el.value));
    }
    for (const el of this.element.querySelectorAll("[data-clan-flag]")) {
      el.addEventListener("change", () => Clan.setFlag(el.dataset.clanFlag, el.checked));
    }
    for (const el of this.element.querySelectorAll("[data-clan-fire]")) {
      el.addEventListener("change", () => Clan.setFire(el.dataset.clanFire, el.checked));
    }
    this.element.querySelector("[data-clan-terrain]")?.addEventListener("change", ev => Clan.setTerrain(ev.target.value));
  }

  /** The hero this row is for, if the user may roll for them. */
  static #hero(target) {
    const actor = game.actors.get(target.closest("[data-actor-id]")?.dataset.actorId);
    if (!actor?.isOwner) {
      ui.notifications.warn(loc("EMBERBORN.NotYourHero"));
      return null;
    }
    return actor;
  }

  /** The duty (or weekly choice) and project picked on a hero's row. */
  static #picked(target) {
    const row = target.closest("[data-actor-id]");
    return { kind: row.querySelector("[name=duty]")?.value, projectId: row.querySelector("[name=project]")?.value || null };
  }

  static #onDuty(event, target) {
    const actor = ClanApp.#hero(target);
    if (!actor) return;
    const { kind, projectId } = ClanApp.#picked(target);
    return Clan.doDuty(actor, kind, { projectId });
  }

  static #onWeekly(event, target) {
    const actor = ClanApp.#hero(target);
    if (!actor) return;
    const { kind, projectId } = ClanApp.#picked(target);
    return Clan.weeklyChoice(actor, kind, { projectId });
  }

  static #onDiscover(event, target) {
    const actor = ClanApp.#hero(target);
    return actor && Clan.discover(actor);
  }

  static #onSearch(event, target) {
    const actor = ClanApp.#hero(target);
    return actor && Clan.search(actor);
  }

  static #onTravel() {
    const terrain = this.element.querySelector("[name=travelTo]")?.value;
    return terrain && Clan.travel(terrain);
  }

  static async #onRemoveProject(event, target) {
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: loc("EMBERBORN.Project.Remove") }, content: `<p>${loc("EMBERBORN.Project.RemoveConfirm")}</p>`
    });
    if (ok) return Clan.removeProject(target.dataset.id);
  }

  static #onTab(event, target) {
    this.#tab = target.dataset.tab;
    this.render();
  }
}
