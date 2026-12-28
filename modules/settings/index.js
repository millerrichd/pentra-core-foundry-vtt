/**
 * Settings: Edgeliner, Emberborn and Sentius are built into the core (core rules v0.15 prints them in the one book),
 * and each world picks one of them, or none ("Core only"), with the system's Setting choice.
 *
 * A setting is a set of stage functions the core calls for the chosen setting only:
 *   configure()  very start of the core's init: change the shared PENTRA config (skills, traits) before any
 *                document's schema is built;
 *   init()       end of the core's init: document classes, data models, sheets, world settings, hooks;
 *   ready()      on ready: sockets and anything that needs the world loaded.
 *
 * Other modules: the core calls Hooks.callAll("pentraRegisterSettings", registry) first thing in its init, so a module
 * listens for it (its scripts load before init) and:
 *   - registry.register({ id, label, configure, init, ready, extends }) adds a setting to the world's choice. With
 *     `extends: "sentius"` (any built-in id) the built-in's stages run first and the module's on top of them;
 *   - registry.extend(id, { configure, init, ready }) adds to an existing setting (a built-in or another module's).
 *     Its stages run after the setting's own, so anything it sets overrides the defaults.
 * A module's own compendiums appear beside the core's, and the active setting can be read with
 * game.pentra.setting (its id) or registry.isActive(id).
 */
import * as Edgeliner from "./edgeliner/main.js";
import * as Emberborn from "./emberborn/main.js";
import * as Sentius from "./sentius/main.js";

const SYSTEM = "pentra-core-foundry-vtt";
const KEY = "setting";
const STAGES = ["configure", "init", "ready"];

const settings = new Map();
const extensions = new Map();
let active = null;
/** The world's saved setting, when it names one that's no longer registered (its module was disabled). */
let missing = null;

function register(def) {
  if (!def?.id || typeof def.id !== "string") throw new Error("Pentra | a setting needs an id");
  if (settings.has(def.id)) console.warn(`Pentra | setting "${def.id}" registered twice: the later one wins`);
  settings.set(def.id, { label: def.id, ...def });
}

function extend(id, ext) {
  if (!extensions.has(id)) extensions.set(id, []);
  extensions.get(id).push(ext);
}

/** What other modules get from the pentraRegisterSettings hook (also game.pentra.settings). */
export const registry = {
  register,
  extend,
  get: id => settings.get(id),
  list: () => [...settings.values()],
  get active() { return active?.id ?? "core"; },
  isActive: id => (active?.id ?? "core") === id
};

register({ id: "core", label: "PENTRA.Setting.core", hint: "PENTRA.Setting.coreHint" });
register({ id: "edgeliner", label: "PENTRA.Setting.edgeliner", hint: "PENTRA.Setting.edgelinerHint", ...pick(Edgeliner) });
register({ id: "emberborn", label: "PENTRA.Setting.emberborn", hint: "PENTRA.Setting.emberbornHint", ...pick(Emberborn) });
register({ id: "sentius", label: "PENTRA.Setting.sentius", hint: "PENTRA.Setting.sentiusHint", ...pick(Sentius) });

function pick(mod) {
  return Object.fromEntries(STAGES.filter(s => typeof mod[s] === "function").map(s => [s, mod[s]]));
}

/** Item data models every world registers, whatever its setting, so every compendium opens. */
export const ITEM_MODELS = { ...Edgeliner.itemModels };

/** The chain of settings whose stages run: a module's setting that extends a built-in runs the built-in first. */
function chain(setting, seen = new Set()) {
  if (!setting || seen.has(setting.id)) return [];
  seen.add(setting.id);
  return [...chain(settings.get(setting.extends), seen), setting];
}

function run(stage) {
  for (const setting of chain(active)) {
    for (const part of [setting, ...(extensions.get(setting.id) ?? [])]) {
      try {
        part[stage]?.();
      } catch (err) {
        console.error(`Pentra | setting "${setting.id}" failed in ${stage}`, err);
      }
    }
  }
}

/** Very start of the core's init: collect the settings, register the choice, and run the active one's configure(). */
export function configure() {
  Hooks.callAll("pentraRegisterSettings", registry);
  game.settings.register(SYSTEM, KEY, {
    name: "PENTRA.Setting.Name",
    hint: "PENTRA.Setting.Hint",
    scope: "world", config: true, restricted: true, type: String, default: "core", requiresReload: true,
    choices: Object.fromEntries(registry.list().map(s => [s.id, s.label]))
  });
  const chosen = game.settings.get(SYSTEM, KEY);
  active = settings.get(chosen) ?? settings.get("core");
  if (active.id !== chosen) missing = chosen;
  console.log(`Pentra | Setting: ${active.id}`);
  run("configure");
}

/** End of the core's init. */
export function init() {
  run("init");
}

/** On ready (and a warning if the world's setting came from a module that isn't enabled any more). */
export function ready() {
  if (missing && game.user.isGM) {
    ui.notifications.warn(game.i18n.format("PENTRA.Setting.Missing", { id: missing }), { permanent: true });
  }
  run("ready");
}
