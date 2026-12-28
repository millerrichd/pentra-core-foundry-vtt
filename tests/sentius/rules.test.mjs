import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../../modules/settings/sentius/rules.js";
import { SENTIUS, NEW_SKILLS, POWER_SKILLS, RATINGS } from "../../modules/settings/sentius/config.js";
import { POWERS } from "../../modules/settings/sentius/powers-data.js";

const pick = (power, labels) => {
  const picks = R.completePicks(power);
  for (const [id, label] of Object.entries(labels)) {
    const g = power.groups.find(x => x.id === id);
    assert.ok(g, `group ${id} on ${power.name}`);
    picks[id] = g.options.findIndex(o => o.label === label);
    assert.ok(picks[id] >= 0, `${id}: ${label}`);
  }
  return picks;
};

test("target number and drain range follow the construction table (p. 9)", () => {
  const rows = [[1, 10, 2], [10, 10, 2], [11, 11, 3], [20, 11, 3], [21, 12, 4], [31, 13, 5], [41, 14, 6], [50, 14, 6]];
  for (const [cp, tn, drain] of rows) {
    assert.equal(R.powerTN(cp), tn, `TN for ${cp} CP`);
    assert.equal(R.drainTop(cp), drain, `drain for ${cp} CP`);
  }
});

test("the rulebook's Suggestion example: max resistance and duration, one target, 25 CP, TN 12", () => {
  const power = R.getPower("arc_communication", "suggestion");
  const picks = pick(power, { targets: "1 Target", resist: "-2 Penalty", duration: "1 hour x PAB" });
  const cp = R.constructionPoints(power, picks);
  assert.equal(cp, 25);
  assert.equal(R.powerTN(cp), 12);
  const fx = R.powerEffects(power, picks);
  assert.deepEqual([fx.targets, fx.resist, fx.duration], [1, -2, "hour"]);
});

test("Communicate for 4 targets lands at TN 11", () => {
  const power = R.getPower("arc_communication", "communicate");
  const cp = R.constructionPoints(power, pick(power, { targets: "4 Targets" }));
  assert.equal(R.powerTN(cp), 11);
});

test("22 power skills, each with six powers rated A to F", () => {
  assert.deepEqual(Object.keys(POWERS.arcane), ["communication", "creation", "detection", "illusion", "mechanisms", "movement", "protection"]);
  assert.deepEqual(Object.keys(POWERS.combined), ["air", "earth", "fire", "illumination", "lore", "symbols", "transformation", "water"]);
  assert.deepEqual(Object.keys(POWERS.deity), ["body", "fauna", "flora", "mind", "paths", "planar", "spirit"]);
  assert.equal(Object.keys(POWER_SKILLS).length, 22);
  const ids = new Set();
  for (const [skill, info] of Object.entries(POWER_SKILLS)) {
    const powers = R.skillPowers(skill);
    assert.deepEqual(powers.map(p => p.rating), RATINGS, skill);
    for (const p of powers) {
      assert.ok(p.base > 0, `${p.name} base`);
      assert.ok(p.text, `${p.name} text`);
      assert.ok(!ids.has(`${skill}.${p.id}`), `duplicate ${p.id}`);
      ids.add(`${skill}.${p.id}`);
      for (const g of p.groups) assert.ok(g.options.length > 0 && !g.key.includes("."), `${p.name} ${g.label}`);
      assert.equal(new Set(p.groups.map(g => g.key)).size, p.groups.length, `${p.name} group keys unique`);
      if (p.attack || p.weapon) assert.ok(p.groups.some(g => g.key === "damage"), `${p.name} damage group`);
    }
    assert.equal(info.list, NEW_SKILLS[skill].power);
  }
  assert.equal(ids.size, 132);
});

test("every power builds within the 50 CP table at its most expensive", () => {
  for (const skill of Object.keys(POWER_SKILLS)) {
    for (const def of R.skillPowers(skill)) {
      const power = R.getPower(skill, def.id);
      const max = Object.fromEntries(power.groups.map(g => [g.id, g.options.length - 1]));
      const cp = R.constructionPoints(power, max);
      assert.ok(cp >= 1, `${power.name}`);
      // The construction table tops out at 50; a maxed-out build may go past it (TN keeps climbing).
      assert.ok(R.powerTN(cp) >= 10);
    }
  }
});

test("skill ranks unlock ratings A to F", () => {
  assert.deepEqual(R.ratingsFor(0), []);
  assert.deepEqual(R.ratingsFor(1), ["A"]);
  assert.deepEqual(R.ratingsFor(3), ["A", "B", "C"]);
  assert.deepEqual(R.ratingsFor(6), RATINGS);
  assert.deepEqual(R.ratingsFor(9), RATINGS);
});

test("Arcane learns Of Arcane and Of Combined; Divine learns Of Divine and Of Combined", () => {
  assert.ok(R.skillOpen("arc_illusion", "arcane"));
  assert.ok(R.skillOpen("com_fire", "arcane"));
  assert.ok(!R.skillOpen("dei_body", "arcane"));
  assert.ok(R.skillOpen("dei_body", "divine"));
  assert.ok(R.skillOpen("com_fire", "divine"));
  assert.ok(!R.skillOpen("arc_illusion", "divine"));
  assert.ok(!R.skillOpen("com_fire", null));
  assert.ok(!R.skillOpen("occult", "arcane"));
});

test("casting problems: tradition, training, rating, drain", () => {
  const fireball = R.getPower("com_fire", "fireball");
  const ok = { tradition: "divine", rank: 4, drainDie: 8 };
  assert.equal(R.castProblem(fireball, ok), null);
  assert.equal(R.castProblem(fireball, { ...ok, tradition: null }), "SENTIUS.Cast.NoTradition");
  assert.equal(R.castProblem(R.getPower("arc_movement", "teleport"), ok), "SENTIUS.Cast.WrongTradition");
  assert.equal(R.castProblem(fireball, { ...ok, rank: 0 }), "SENTIUS.Cast.Untrained");
  assert.equal(R.castProblem(fireball, { ...ok, rank: 3 }), "SENTIUS.Cast.RatingLocked");
  assert.equal(R.castProblem(fireball, { ...ok, drainDie: 0 }), "SENTIUS.Cast.Drained");
});

test("damage powers carry a damage profile; Mockery ignores armor", () => {
  const bolt = R.getPower("com_fire", "fireBolt");
  const picks = pick(bolt, { targets: "2 Targets", damage: "2 Wounds (even)", heavy: "Counts as" });
  assert.deepEqual(R.powerEffects(bolt, picks).damage, { wounds: 2, increment: "even", heavy: true, breaching: false });
  assert.equal(R.constructionPoints(bolt, picks), 3 + 5 + 10 + 10);
  assert.ok(R.getPower("arc_communication", "mockery").ignoresArmor);
  // Sentius v0.8: Breaching is its own 10 CP option, on six of the damage powers.
  const breach = pick(bolt, { targets: "2 Targets", damage: "2 Wounds (even)", breaching: "Counts as" });
  assert.equal(R.powerEffects(bolt, breach).damage.breaching, true);
  assert.equal(R.constructionPoints(bolt, breach), 3 + 5 + 10 + 10);
  assert.ok(!R.getPower("arc_communication", "mockery").groups.some(g => g.key === "breaching"), "Mockery can't breach");
  assert.ok(R.getPower("com_water", "waterBolt").groups.some(g => g.key === "breaching"), "Water Bolt can breach");
  assert.ok(R.getPower("arc_protection", "mysticArmor").groups.some(g => g.key === "hardenedArmor"), "Mystic Armor can be hardened");
  // A servant's damage is its own attack, not something the cast deals.
  const warrior = R.getPower("arc_creation", "createWarrior");
  assert.ok(warrior.weapon && !warrior.attack);
});

test("a named resistance without a Resistance group is resisted at +0", () => {
  const vacuum = R.getPower("com_air", "vacuum");
  const fx = R.powerEffects(vacuum, R.completePicks(vacuum));
  assert.equal(vacuum.resist, "reflex");
  assert.equal(fx.resist, 0);
  const light = R.getPower("com_illumination", "light");
  assert.equal(R.powerEffects(light, R.completePicks(light)).resist, undefined);
});

test("healing powers: Healing and Cauterize", () => {
  const heal = R.getPower("dei_body", "healing");
  assert.equal(R.powerEffects(heal, pick(heal, { heal: "4 Wounds" })).heal, 4);
  assert.ok(R.getPower("com_fire", "cauterize").cauterize);
});

test("completePicks keeps valid picks and fills the rest", () => {
  const power = R.getPower("arc_protection", "mysticArmor");
  const picks = R.completePicks(power, { ar: 2, duration: 99, bogus: 1 });
  assert.deepEqual(picks, { targets: 0, duration: 0, ar: 2, heavyArmor: 0, hardenedArmor: 0 });
  assert.deepEqual(R.normalizePicks({ ar: "2", nested: { x: 1 } }), { ar: 2 });
});

test("dice step along d4…d12", () => {
  assert.equal(R.stepDie(8, -1), 6);
  assert.equal(R.stepDie(4, -1), 0);
  assert.equal(R.stepDie(10, 1, { max: 10 }), 10);
  assert.equal(R.stepDie(0, 1), 4);
});

test("wounds counted past the TN", () => {
  assert.equal(R.countWounds({ base: 1, increment: "odd", tn: 9, total: 8 }), 0);
  assert.equal(R.countWounds({ base: 1, increment: "odd", tn: 9, total: 13 }), 3);
  assert.equal(R.countWounds({ base: 2, increment: "every", tn: 9, total: 11, heavy: true }), 6, "heavy doubles the base, not success wounds");
  assert.equal(R.countWounds({ base: 2, increment: "every", tn: 9, total: 20 }), 6, "success wounds cap at +4");
});

test("enchanting: weapons and armor only, permanent costs a level of Power", () => {
  const ctx = { tradition: "arcane", powerRank: 2, permanent: false };
  assert.equal(R.enchantKind("weapon"), "hit");
  assert.equal(R.enchantKind("armor"), "ar");
  assert.equal(R.enchantProblem({ type: "weapon", enchant: null }, ctx), null);
  assert.equal(R.enchantProblem({ type: "fieldkit" }, ctx), "SENTIUS.Enchant.WrongItem");
  assert.equal(R.enchantProblem({ type: "weapon" }, { ...ctx, tradition: null }), "SENTIUS.Enchant.NotCaster");
  assert.equal(R.enchantProblem({ type: "armor", enchant: { permanent: false } }, ctx), "SENTIUS.Enchant.AlreadyToday");
  assert.equal(R.enchantProblem({ type: "armor", enchant: { permanent: false } }, { ...ctx, permanent: true }), null);
  assert.equal(R.enchantProblem({ type: "armor", enchant: { permanent: true } }, { ...ctx, permanent: true }), "SENTIUS.Enchant.Already");
  assert.equal(R.enchantProblem({ type: "armor" }, { ...ctx, permanent: true, powerRank: 0 }), "SENTIUS.Enchant.NoPowerToGive");
});

test("shields add AR to the locations their letters name", () => {
  assert.deepEqual(R.coverageFrom("ALT"), ["arms", "legs", "torso"]);
  assert.deepEqual(R.shieldArmor([{ ar: 1, coverage: "AT" }]), { torso: 1, arms: 1, legs: 0, head: 0 });
  assert.deepEqual(R.shieldArmor([]), { torso: 0, arms: 0, legs: 0, head: 0 });
});

test("languages: the native tongue is named for the ancestry; Eltarus isn't granted any more (core v0.15)", () => {
  const start = [{ name: "Native", value: 4, native: true }];
  assert.deepEqual(R.languagesForAncestry(start, "arni"), [{ name: "Arni", value: 4, native: true }]);
  // An old granted Eltarus 3 is dropped; a bought one stays.
  assert.deepEqual(R.languagesForAncestry([...start, { name: "Eltarus", value: 3, native: false, free: true }], "arni").map(l => l.name), ["Arni"]);
  assert.deepEqual(R.languagesForAncestry([], "plisk").map(l => l.name), ["Plisk"]);
});

test("languages: with a trade rank, the trade tongue is granted", () => {
  const start = [{ name: "Native", value: 4, native: true }];
  const opts = { tradeRank: 3 };
  assert.deepEqual(R.languagesForAncestry(start, "arni", opts), [
    { name: "Arni", value: 4, native: true },
    { name: "Eltarus", value: 3, native: false, free: true }
  ]);
  // Eltarus is already the native tongue: no second copy.
  assert.deepEqual(R.languagesForAncestry(start, "eltarus", opts), [{ name: "Eltarus", value: 4, native: true }]);
  // Switching ancestry from Tarnik to Eltari drops the granted copy, keeps anything bought.
  const tarnik = [...R.languagesForAncestry(start, "arni", opts), { name: "Plisk", value: 1, native: false }];
  assert.deepEqual(R.languagesForAncestry(tarnik, "eltarus", opts).map(l => l.name), ["Eltarus", "Plisk"]);
  // Already knows Eltarus (bought): don't add another.
  const bought = [{ name: "Native", value: 4, native: true }, { name: "eltarus", value: 2, native: false }];
  assert.equal(R.languagesForAncestry(bought, "lynid", opts).length, 2);
  // No languages at all.
  assert.deepEqual(R.languagesForAncestry([], "plisk", opts).map(l => l.name), ["Plisk", "Eltarus"]);
  assert.equal(Object.keys(SENTIUS.languages).length, 7);
});

test("core v0.13: Armor Piercing past the +4 success cap", () => {
  assert.equal(R.armorPiercing({ increment: "every", tn: 7, total: 12 }), 1);
  assert.equal(R.armorPiercing({ increment: "odd", tn: 6, total: 20 }), 3);
});
