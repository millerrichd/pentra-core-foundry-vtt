import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ANIMALS, CREATURES } from "../tools/bestiary/data.mjs";
import { actor, id, PACKS } from "../tools/bestiary/generate.mjs";

const CORE_SKILLS = ["animal_handling", "deception", "insight", "intimidation", "leadership", "performance", "persuasion",
  "acrobatics", "boating", "driving", "heavy_weapons", "locks_traps", "piloting", "riding", "shooting", "sleight_of_hand",
  "sneaking", "assess_enemy", "awareness", "crafting", "disguise", "electronics", "etiquette", "evaluate", "hacking",
  "mechanics", "medicine", "survival", "academics", "general_knowledge", "occult", "research", "science", "streetwise",
  "athletics", "martial_arts", "melee_weapons", "thrown"];
const SIZES = ["tiny", "small", "medium", "large", "huge", "massive"];
const all = [...ANIMALS, ...CREATURES];
const byName = name => actor(all.find(c => c.name === name), 0);

test("every entry in the book's table of contents is here", () => {
  assert.equal(ANIMALS.length, 24);
  assert.equal(CREATURES.length, 19);
  assert.equal(new Set(all.map(c => c.name)).size, all.length);
});

test("every stat block uses core skills, sizes, dice and Initiative Dice", () => {
  for (const c of all) {
    const doc = actor(c, 0);
    for (const key of Object.keys(doc.system.skills)) assert.ok(CORE_SKILLS.includes(key), `${c.name}: ${key}`);
    for (const v of Object.values(doc.system.skills)) assert.ok(v >= 0 && v <= 6, c.name);
    assert.ok(SIZES.includes(c.size), c.name);
    assert.ok([4, 6, 8, 10, 12].includes(c.initiative), c.name);
    assert.equal(Object.keys(doc.system.attributes).length, 6, c.name);
    assert.ok(c.strike && "martial_arts" in c.skills, `${c.name} needs a Martial Arts strike`);
  }
});

test("book dice become core attribute ranks", () => {
  const dragon = byName("Dragon, Fire").system;
  assert.deepEqual(Object.fromEntries(Object.entries(dragon.attributes).map(([k, v]) => [k, v.rank])),
    { charm: 1, finesse: 1, intellect: 2, knowledge: 2, might: 3, power: 2 });
  assert.deepEqual(Object.fromEntries(Object.entries(dragon.resistances).map(([k, v]) => [k, v.rank])),
    { fortitude: 2, mind: 1, reflex: 0 });
  assert.equal(dragon.health.max, 24);
  assert.equal(dragon.size, "huge");
});

test("natural armor and gear become worn items", () => {
  const dragon = byName("Dragon, Ice");
  const hide = dragon.items.find(i => i.name === "Tough Hide");
  assert.equal(hide.system.ar, 5);
  assert.ok(hide.system.hardened, "v0.2: dragons have Hardened armor");
  assert.ok(!hide.system.heavy);

  const hydra = byName("Hydra").items[0].system;
  assert.equal(hydra.ar, 3);
  assert.ok(hydra.heavy, "v0.2: the hydra has Heavy armor (AR 6 on the sheet)");
  assert.ok(!hydra.hardened);
  for (const name of ["Troll", "Wyvern", "Tortoises"]) {
    const s = byName(name).items[0].system;
    assert.ok(!s.heavy && !s.hardened, name);
  }
  assert.deepEqual(hide.system.coverage, { torso: true, arms: true, legs: true, head: true });
  assert.ok(hide.system.equipped);
  assert.equal(hide.system.durability, 8, "starts at a d8 Durability Die");

  const tortoise = byName("Tortoises").items[0];
  assert.equal(tortoise.system.ar, 3);
  assert.deepEqual(tortoise.system.coverage, { torso: true, arms: false, legs: false, head: false });

  const giant = byName("Hill Giant");
  assert.deepEqual(giant.items.map(i => i.name), ["Leather Armor", "Club", "Rocks"]);
  const rocks = giant.items.find(i => i.name === "Rocks").system;
  assert.equal(rocks.skill, "thrown");
  assert.equal(rocks.wounds, 2);
  assert.equal(giant.system.languages[0].value, 4);
});

test("Evasion on the sheet matches the book after armor", () => {
  // Leather Armor is -1 Evasion, so the stored base is one higher than the book's 12.
  assert.equal(byName("Medusa").system.evasion.base, 13);
  assert.equal(byName("Wolf").system.evasion.base, 10);
  assert.equal(byName("Troll").system.evasion.base, 9);
});

test("talents, hindrances and attacks are written into the notes", () => {
  const hydra = byName("Hydra").system.notes;
  assert.match(hydra, /Vulnerability to Fire/);
  assert.match(hydra, /Regeneration:<\/strong> Able to regenerate 3 Wounds/);
  assert.match(hydra, /Martial Arts 5; 2 Wounds \(even\) \[bite\/claws\]/);
  assert.match(hydra, /3 per head/);
  assert.match(byName("Dragon, Ice").system.notes, /Four Spells of Choice.*15 Ranks/);
});

test("dragons cast from Of Combined in Sentius; nothing else casts", () => {
  for (const c of [...ANIMALS, ...CREATURES]) {
    const flag = actor(c, 0).flags["pentra-core-foundry-vtt"]?.tradition;
    assert.equal(flag, c.name.startsWith("Dragon") ? "combined" : undefined, c.name);
  }
  assert.match(byName("Kangaroo").system.notes, /Martial Arts 4; 2 Wounds \(odd\) \[kick\]/);
});

test("ids are stable and the generated sources are up to date", () => {
  assert.equal(id("pentra-bestiary:Zombie"), byName("Zombie")._id);
  for (const [pack, list] of Object.entries(PACKS)) {
    const dir = path.join("src/packs", `bestiary-${pack}`);
    const files = fs.readdirSync(dir);
    assert.equal(files.length, list.length, `${pack}: run npm run generate`);
    for (const c of list) {
      const doc = actor(c, 0);
      const file = files.find(f => f.endsWith(`_${doc._id}.json`));
      assert.ok(file, `${c.name} missing from ${dir}: run npm run generate`);
      const saved = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      assert.deepEqual(saved.system, doc.system, `${c.name} is stale: run npm run generate`);
    }
  }
});

test("special attacks are usable items: breath, gazes, poison, regeneration, resistance", () => {
  const abilities = name => byName(name).items.filter(i => i.type === "ability").map(i => i.system);
  for (const name of ["Dragon, Fire", "Chimera"]) {
    const [breath] = abilities(name);
    assert.equal(breath.kind, "resist");
    assert.equal(breath.resistance, "reflex");
    assert.equal(breath.difficulty, "routine");
    assert.equal(breath.wounds, 2);
    assert.ok(breath.fire, `${name}: fire breath sets Burning`);
  }
  for (const name of ["Dragon, Ice", "Dragon, Electrical"]) {
    const [breath] = abilities(name);
    assert.equal(breath.wounds, 2);
    assert.ok(!breath.fire, name);
  }
  const stone = abilities("Medusa")[0];
  assert.equal(stone.followResistance, "fortitude");
  assert.equal(stone.followDifficulty, "stressed");
  assert.equal(abilities("Whale")[0].wounds, 0);
  assert.equal(abilities("Hydra")[0].kind, "regeneration");
  assert.equal(abilities("Hydra")[0].amount, 3);
  assert.equal(abilities("Troll")[0].amount, 2);
  assert.equal(abilities("Ooze")[0].kind, "halveWounds");

  const poison = name => byName(name).items.find(i => i.type === "weapon" && i.system.poison);
  assert.equal(poison("Snake, Venomous").system.poison, 2);
  assert.equal(poison("Manticore").system.poison, 3);
  assert.equal(poison("Wyvern").system.poison, 3);
  assert.equal(poison("Manticore").system.skill, "martial_arts");
  // Poison strikes do the creature's Martial Arts damage (Manticore rank 4: 2 Wounds odd).
  assert.deepEqual([poison("Manticore").system.wounds, poison("Manticore").system.increment], [2, "odd"]);
});
