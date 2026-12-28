import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../../modules/settings/emberborn/rules.js";

test("weather from a d12: 1–4 clear, 5–7 light rain, 8–9 heavy rain, 10–11 light snow, 12 heavy snow", () => {
  assert.deepEqual([1, 4, 5, 7, 8, 9, 10, 11, 12].map(R.weatherFor),
    ["clear", "clear", "lightRain", "lightRain", "heavyRain", "heavyRain", "lightSnow", "lightSnow", "heavySnow"]);
});

test("Clan Condition drops on 2 or lower after the weather penalty", () => {
  assert.deepEqual(R.conditionCheck(12, 3, 0), { total: 3, dropped: false, die: 12 });
  assert.deepEqual(R.conditionCheck(12, 3, -1), { total: 2, dropped: true, die: 10 });
  assert.deepEqual(R.conditionCheck(12, 4, -2), { total: 2, dropped: true, die: 10 });
  assert.equal(R.conditionCheck(4, 1, 0).die, 0);
});

test("Tend Injured / Inspire raise the Clan Condition on its top two faces, never past d12", () => {
  assert.deepEqual(R.conditionRaise(8, 7), { raised: true, die: 10 });
  assert.deepEqual(R.conditionRaise(8, 6), { raised: false, die: 8 });
  assert.deepEqual(R.conditionRaise(12, 12), { raised: false, die: 12 });
  assert.deepEqual(R.conditionRaise(0, 4), { raised: false, die: 0 });
});

test("food: the starting clan of 30 and 4 heroes eat 7 a day; an expedition feeds only the heroes", () => {
  assert.equal(R.foodNeeded(30, 4), 7);
  assert.equal(R.foodNeeded(31, 4), 8);
  assert.equal(R.foodNeeded(30, 4, { expedition: true }), 1);
});

test("a Settlement Turn eats seven days' shares (v0.2)", () => {
  assert.equal(R.foodNeeded(30, 4, { days: 7 }), 49);
});

test("eating: shortfall is reported, leftovers spoil on 1–2 unless there's a granary", () => {
  assert.deepEqual(R.eat(10, 7, 1), { eaten: 7, short: 0, spoiled: true, food: 1 });
  assert.deepEqual(R.eat(10, 7, 3), { eaten: 7, short: 0, spoiled: false, food: 3 });
  assert.deepEqual(R.eat(5, 7, 1), { eaten: 5, short: 2, spoiled: false, food: 0 });
  assert.deepEqual(R.eat(10, 7, 1, { granary: true }), { eaten: 7, short: 0, spoiled: false, food: 3 });
});

test("travel: terrain cost plus the weather's", () => {
  assert.equal(R.travelCost("plains", "clear"), 1);
  assert.equal(R.travelCost("mountains", "heavySnow"), 6);
  assert.equal(R.travelCost("wetlands", "heavyRain"), 4);
});

test("discovery gets harder each day in the same tile", () => {
  assert.deepEqual([1, 2, 3, 4].map(R.discoveryDifficulty), ["routine", "stressed", "challenging", "advanced"]);
  assert.equal(R.discoveryDifficulty(99), "nearImpossible");
});

test("minor discoveries from a d12", () => {
  assert.equal(R.minorDiscovery(4).key, "berries");
  assert.equal(R.minorDiscovery(5).key, "smallGame");
  assert.equal(R.minorDiscovery(9).key, "defensible");
  assert.equal(R.minorDiscovery(11).key, "predator");
  assert.equal(R.minorDiscovery(12).key, "herbs");
});

test("nightfall range: 1–4, defensible and fire lower it by 2 (min 1), predators raise it by 2", () => {
  assert.equal(R.nightfallRange(), 4);
  assert.equal(R.nightfallRange({ defensible: true }), 2);
  assert.equal(R.nightfallRange({ defensible: true, fire: true }), 1);
  assert.equal(R.nightfallRange({ predator: true }), 6);
  assert.equal(R.nightfallRange({ predator: true, fire: true }), 4);
});

test("nightfall: an encounter resets the die to d12, a quiet night lowers it (not below d4)", () => {
  assert.deepEqual(R.nightfall(12, 3, 4), { encounter: true, die: 12 });
  assert.deepEqual(R.nightfall(12, 5, 4), { encounter: false, die: 10 });
  assert.deepEqual(R.nightfall(4, 4, 2), { encounter: false, die: 4 });
});

test("night encounters from a d6", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(r => R.encounterFor(r).key), ["lost", "lost", "infested", "infested", "creature", "creature"]);
});

test("night raid: the die drops when the roll is within the creatures alive; at 0 a clan member is taken", () => {
  assert.deepEqual(R.raidRound(12, 3, 3), { reduced: true, die: 10, taken: false });
  assert.deepEqual(R.raidRound(12, 4, 3), { reduced: false, die: 12, taken: false });
  assert.deepEqual(R.raidRound(4, 1, 1), { reduced: true, die: 0, taken: true });
  assert.deepEqual(R.raidRound(8, 1, 0), { reduced: false, die: 8, taken: false });
});

test("a carried flame: d12 in clear skies, d10 in light rain or snow, d6 in heavy", () => {
  assert.equal(R.flameDie("clear"), 12);
  assert.equal(R.flameDie("lightSnow"), 10);
  assert.equal(R.flameDie("heavyRain"), 6);
});

test("the settlement needs a pyre, a totem and room for everyone", () => {
  assert.equal(R.housingSpace({ leanTo: 3, housing: 2 }), 14);
  assert.equal(R.settlementReady({ pyre: 1, totem: 1, leanTo: 15 }, 30), true);
  assert.equal(R.settlementReady({ pyre: 1, totem: 1, leanTo: 14 }, 30), false);
  assert.equal(R.settlementReady({ pyre: 0, totem: 1, leanTo: 15 }, 30), false);
});

test("project crews are half the die; requirements come from research", () => {
  assert.equal(R.projectCrew(4), 2);
  assert.equal(R.projectCrew(12), 6);
  assert.deepEqual(R.missingResearch("flintAxe", {}), ["stoneHammer"]);
  assert.deepEqual(R.missingResearch("flintAxe", { stoneHammer: true }), []);
  assert.deepEqual(R.missingResearch("granary", { stoneHammer: true }), ["stoneBlocks"]);
});

test("weekly food: plantings (several of each), ovens per wheat field, and the mill doubling everything", () => {
  assert.equal(R.weeklyFood({ berries: 1, fruitTrees: 1 }), 12);
  assert.equal(R.weeklyFood({ berries: 3, fruitTrees: 5 }), 52);
  assert.equal(R.weeklyFood({ wheat: 1, brickOvens: 1 }), 18);
  assert.equal(R.weeklyFood({ wheat: 2, brickOvens: 1 }), 36);
  assert.equal(R.weeklyFood({ brickOvens: 1 }), 0);
  assert.equal(R.weeklyFood({ cattle: 1, mill: 1 }, 8), 48);
});

test("the settlement's weekly meal can run the store into debt; leftovers may still spoil", () => {
  assert.deepEqual(R.settlementMeal(20, 49, 1), { food: -29, spoiled: false });
  assert.deepEqual(R.settlementMeal(-29, 49, 1), { food: -78, spoiled: false });
  assert.deepEqual(R.settlementMeal(60, 49, 1), { food: 9, spoiled: true });
  assert.deepEqual(R.settlementMeal(60, 49, 1, { granary: true }), { food: 11, spoiled: false });
});

test("a week or two of debt costs nothing if it's paid back by the end of the month", () => {
  // Weeks 1–2 short, then Feed the People (Stressed, 56) and two berry fields catch up.
  let food = 20;
  food = R.settlementMeal(food, 49, 6).food;           // -29
  food = R.settlementMeal(food, 49, 6).food;           // -78
  food = R.settlementMeal(food + 56 + 8, 49, 6).food;  // -63
  food = R.settlementMeal(food + 112 + 8, 49, 6).food; // 8
  assert.equal(food, 8);
  assert.deepEqual(R.monthEnd({ food, members: 30, space: 30 }), { food: 8, members: 30, leave: 0, join: 0 });
});

test("end of the month: debt drives members away; surplus draws them, if there's housing", () => {
  assert.equal(R.populationDue(4), true);
  assert.equal(R.populationDue(3), false);
  assert.equal(R.populationDue(0), false);
  assert.deepEqual(R.monthEnd({ food: -12, members: 30, space: 30 }), { food: 0, members: 18, leave: 12, join: 0 });
  assert.deepEqual(R.monthEnd({ food: -50, members: 30, space: 30 }), { food: 0, members: 0, leave: 30, join: 0 });
  assert.deepEqual(R.monthEnd({ food: 9, members: 30, space: 40 }), { food: 1, members: 34, leave: 0, join: 4 });
  assert.deepEqual(R.monthEnd({ food: 40, members: 30, space: 34 }), { food: 32, members: 34, leave: 0, join: 4 });
  assert.deepEqual(R.monthEnd({ food: 40, members: 30, space: 30 }), { food: 40, members: 30, leave: 0, join: 0 });
});

test("a camp meal from a store in debt eats nothing and keeps the debt", () => {
  assert.deepEqual(R.eat(-10, 1, 1), { eaten: 0, short: 1, spoiled: false, food: -10 });
});
