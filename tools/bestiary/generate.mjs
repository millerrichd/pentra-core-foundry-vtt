/**
 * Write the compendium sources (src/packs/bestiary-animals, src/packs/bestiary-creatures) from tools/bestiary/data.mjs.
 * Ids come from the names, so regenerating keeps them stable. Run with: npm run generate
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { ANIMALS, CREATURES, GEAR } from "./data.mjs";

export const ATTRIBUTES = ["charm", "finesse", "intellect", "knowledge", "might", "power"];
export const RESISTANCES = ["fortitude", "mind", "reflex"];
/** Book die -> attribute rank (core: d12+0, d10+2, d8+4, d6+6, d4+8). */
export const RANKS = { "d12+0": 0, "d10+2": 1, "d8+4": 2, "d6+6": 3, "d4+8": 4 };
/** Core Martial Arts damage by rank, for the notes. */
const MARTIAL_ARTS = [[1, "odd"], [1, "odd"], [1, "even"], [1, "even"], [2, "odd"], [2, "even"], [2, "every"]];

const STATS = { coreVersion: "14", systemId: "pentra-core-foundry-vtt", systemVersion: "0.6.0" };
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

export function id(seed) {
  const bytes = createHash("sha256").update(seed).digest();
  return Array.from(bytes.subarray(0, 16), b => ALPHABET[b % ALPHABET.length]).join("");
}

export function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function ranks(text, keys, name) {
  const dice = text.trim().split(/\s+/);
  if (dice.length !== keys.length) throw new Error(`${name}: expected ${keys.length} dice, got "${text}"`);
  return Object.fromEntries(keys.map((k, i) => {
    if (!(dice[i] in RANKS)) throw new Error(`${name}: unknown die ${dice[i]}`);
    return [k, { rank: RANKS[dice[i]] }];
  }));
}

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const wounds = (n, inc) => `${n} Wound${n === 1 ? "" : "s"} (${inc})`;

function notes(c) {
  const parts = [`<p>${esc(c.description)}</p>`];
  const list = (title, entries) => {
    if (!entries?.length) return;
    parts.push(`<p><strong>${title}:</strong></p><ul>${entries.map(([n, t]) => `<li><strong>${esc(n)}:</strong> ${esc(t)}</li>`).join("")}</ul>`);
  };
  list("Hindrances", c.hindrances);
  list("Talents", c.talents);
  const [n, inc] = MARTIAL_ARTS[c.skills.martial_arts ?? 0];
  parts.push(`<p><strong>Attacks:</strong> Martial Arts ${c.skills.martial_arts ?? 0}; ${wounds(n, inc)} [${esc(c.strike)}]. Strength Class adds to this when rolled.</p>`);
  if (c.healthNote) parts.push(`<p><strong>Health:</strong> ${c.health} (${esc(c.healthNote)}).</p>`);
  if (c.spells) parts.push(`<p><strong>Spells:</strong> ${esc(c.spells)}${c.tradition ? " In Sentius, its Powers tab is already set to cast from Of Combined: put the ranks into its Of Combined skills (Stats tab, show all skills)." : ""}</p>`);
  return parts.join("");
}

function coverage(code) {
  return { torso: code.includes("T"), arms: code.includes("A"), legs: code.includes("L"), head: code.includes("H") };
}

function item(actorId, spec, sort) {
  const _id = id(`${actorId}:${spec.name}`);
  const base = {
    _id, name: spec.name, type: spec.type, img: spec.img, effects: [], folder: null, sort,
    ownership: { default: 0 }, flags: {}, _stats: STATS, _key: `!actors.items!${actorId}.${_id}`
  };
  if (spec.type === "armor") {
    base.system = {
      description: `<p>${esc(spec.description)}</p>`, legal: true, ar: spec.ar, coverage: coverage(spec.coverage),
      evasion: spec.evasion, size: "normal", cost: { die: spec.natural ? 0 : 6, multiplier: 1 }, layerable: !!spec.natural,
      heavy: !!spec.heavy, hardened: !!spec.hardened, durability: 8, equipped: true
    };
  } else if (spec.type === "ability") {
    base.system = {
      description: `<p>${esc(spec.description)}</p>`, kind: spec.kind, area: spec.area ?? "",
      resistance: spec.resistance ?? "", difficulty: spec.difficulty ?? "routine", wounds: spec.wounds ?? 0,
      ignoreArmor: !!spec.ignoreArmor, fire: !!spec.fire, failText: spec.failText ?? "",
      followResistance: spec.followResistance ?? "", followDifficulty: spec.followDifficulty ?? "routine",
      followText: spec.followText ?? "", amount: spec.amount ?? 0
    };
  } else {
    base.system = {
      description: `<p>${esc(spec.description)}</p>`, legal: true, category: spec.category, skill: spec.skill,
      wounds: spec.wounds, increment: spec.increment, range: spec.range, hands: 1, heavy: false, breaching: false,
      burning: false, poison: spec.poison ?? 0, reloadActions: 0, underwater: spec.underwater, size: "normal",
      cost: { die: 4, multiplier: 1 }, slot: "primary"
    };
  }
  return base;
}

export function actor(c, sort) {
  const _id = id(`pentra-bestiary:${c.name}`);
  const gear = [...(c.armor ?? []), ...(c.gear ?? []).map(k => GEAR[k]), ...(c.weapons ?? []),
    ...(c.abilities ?? []).map(a => ({ type: "ability", ...a }))];
  const items = gear.map((g, i) => item(_id, g, (i + 1) * 100000));
  // The book gives Evasion after armor; store the base so the sheet shows the book's number.
  const armorEvasion = gear.filter(g => g.type === "armor").reduce((sum, g) => sum + g.evasion, 0)
    - (gear.filter(g => g.type === "armor").length >= 3 ? 1 : 0);
  return {
    _id, name: c.name, type: "npc", img: c.img,
    system: {
      attributes: ranks(c.attributes, ATTRIBUTES, c.name),
      resistances: ranks(c.resistances, RESISTANCES, c.name),
      skills: { ...c.skills },
      languages: (c.languages ?? []).map(l => ({ name: l.name, value: l.value, native: false, free: false })),
      size: c.size,
      strengthClass: "",
      notes: notes(c),
      health: { value: c.health, max: c.health },
      evasion: { base: c.evasion - armorEvasion },
      initiativeDie: { value: c.initiative }
    },
    items, effects: [], folder: null, sort, ownership: { default: 0 }, _stats: STATS,
    // Sentius reads an NPC's tradition from this flag (harmless without Sentius).
    flags: c.tradition ? { "pentra-core-foundry-vtt": { tradition: c.tradition } } : {},
    prototypeToken: {
      name: c.name, actorLink: false, disposition: -1, bar1: { attribute: "health" },
      texture: { src: c.img },
      ...({ tiny: { width: 0.5, height: 0.5 }, large: { width: 2, height: 2 }, huge: { width: 3, height: 3 }, massive: { width: 4, height: 4 } }[c.size] ?? {})
    },
    _key: `!actors!${_id}`
  };
}

export const PACKS = { animals: ANIMALS, creatures: CREATURES };

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [pack, list] of Object.entries(PACKS)) {
    const dir = path.join("src/packs", `bestiary-${pack}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    list.forEach((c, i) => {
      const doc = actor(c, (i + 1) * 100000);
      fs.writeFileSync(path.join(dir, `${slug(c.name)}_${doc._id}.json`), `${JSON.stringify(doc, null, 2)}\n`);
    });
    console.log(`Wrote ${list.length} ${pack}`);
  }
}
