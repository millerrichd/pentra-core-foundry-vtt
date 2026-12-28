/**
 * The Pentra Bestiary (v0.2), transcribed stat block by stat block. tools/generate.mjs turns this into the
 * compendium sources under src/packs/. Edit here, then run `npm run generate` and `npm run build:packs`.
 *
 * Attributes are written as they appear in the book ("d10+2"); order: Charm, Finesse, Intellect, Knowledge, Might,
 * Power. Resistances: Fortitude, Mind, Reflex. Evasion is the number in the stat block (after any armor).
 * Martial Arts damage comes from the core table (it matches every stat block), so only the strike is named here.
 */

const LAND_SLOW = ["Reduced movement on land", "They can only move Very Close/Close on land."];
const NO_LAND = ["No land movement", "It cannot move on land."];
const AQUATIC = ["Aquatic", "Can swim Close/Far without a swimming check."];
const FLIGHT = name => ["Flight", `The ${name} can fly up to Close/Far range.`];
const SWOOP = name => ["Swoop", `If the ${name} can finish its movement in a straight line of at least Close range and manages to hit with its claws, the damage increases to (every) from (even).`];
const POUNCE = ["Pounce", "The cat leaps on its prey, bringing its weight to bear on the target. If it succeeds on an Athletics check, it does +1 Wound with its claws."];
const FASTER = ["Faster movement", "Can move Far/Very Far during combat, instead of Close/Far."];
const UNLIFE = ["Unlife", "Does not breathe and does not need to rest."];
const HIBERNATION = ["Hibernation", "Dragons prefer to sleep long hours, up to days at a time, without waking."];
const FIRE_VULN = name => ["Vulnerability to Fire", `The ${name} is afraid of fire and takes 1 Wound that does not heal from any source of fire.`];
const REGEN = n => ["Regeneration", `Able to regenerate ${n} Wounds per round; can recover from any damage to full health, unless the damage was from a fire source.`];
const POISON_TAIL = ["Poison tail", "On a successful tail stab, injects poison into the target. The target makes a Routine Fortitude resistance check or takes 3 Wounds, and each additional round makes an additional Routine Fortitude resistance check or takes 1 Wound until resisted."];
const BREATH = (kind, text, tag) => [`${kind} Breath`, `${text} 2 Wounds (even) [${tag}].`];
const CONE = what => `Breathes ${what} in a cone in front of it; the cone reaches all adjacent within Close Range.`;
const LANGUAGE = { name: "One of Choice", value: 4 };

/*
 * Rollable abilities (core "ability" items): breath weapons and gazes always reach their targets, who each make
 * a Routine Reflex check (Resist button on the card) and suffer on a failure. Regeneration and Resistance are
 * automatic. Poison attacks are weapons with the core's poison strength (moderate 2, deadly 3).
 */
const ABILITY_ICON = "icons/creatures/abilities";
const BREATH_ABILITY = (kind, area, text, { fire = false, img }) => ({
  name: `${kind} Breath`, kind: "resist", area, resistance: "reflex", difficulty: "routine", wounds: 2, fire, img,
  description: `${text} Everyone it reaches makes a Routine Reflex check; a failure takes 2 Wounds${fire ? " and sets them Burning" : ""}.`
});
const FIRE_BREATH = BREATH_ABILITY("Fire", "Cone: all adjacent within Close", "Breathes fire in a cone in front of it.", { fire: true, img: `${ABILITY_ICON}/dragon-fire-breath-orange.webp` });
const REGEN_ABILITY = n => ({
  name: "Regeneration", kind: "regeneration", amount: n, img: "icons/magic/life/heart-cross-strong-green.webp",
  description: `Regenerates ${n} Wounds at the end of each of its turns and can recover from any damage to full health, unless the damage was from a fire source.`
});
/** Bites and stings that poison: a Martial Arts strike with the core poison rider. */
const POISON_STRIKE = (name, wounds, increment, poison, img, description) => ({
  type: "weapon", name, wounds, increment, skill: "martial_arts", category: "melee", range: "melee", underwater: "reduced", poison, img, description
});

/** Gear the book gives humanoids. */
export const GEAR = {
  leather: { type: "armor", name: "Leather Armor", ar: 2, coverage: "ALT", evasion: -1, img: "systems/pentra-core-foundry-vtt/assets/noun_medieval_armor_orange@512.webp", description: "Soft leather hides woven into a tunic and leggings that protect the body from harm." },
  club: { type: "weapon", name: "Club", wounds: 1, increment: "odd", skill: "melee_weapons", category: "melee", range: "melee", underwater: "swing", img: "systems/pentra-core-foundry-vtt/assets/noun_melee_weapon_orange@512.webp", description: "A heavy wooden club." },
  shortSword: { type: "weapon", name: "Short Sword", wounds: 1, increment: "even", skill: "melee_weapons", category: "melee", range: "melee", underwater: "swing", img: "systems/pentra-core-foundry-vtt/assets/noun_melee_weapon_orange@512.webp", description: "A sword whose blade is about forearm length; often rusted or rotted." },
  rocks: { type: "weapon", name: "Rocks", wounds: 2, increment: "odd", skill: "thrown", category: "ranged", range: "close", underwater: "reduced", img: "icons/commodities/stone/boulder-grey.webp", description: "Large rocks hurled at a foe." }
};

/** Natural armor (hide, shell): an always-worn armor piece. */
const hide = (name, ar, coverage, { heavy = false, hardened = false } = {}) => ({
  type: "armor", name, ar, coverage, evasion: 0, natural: true, heavy, hardened,
  img: "icons/commodities/leather/scales-green.webp",
  description: ["Natural armor.", heavy && "Heavy Armor: its AR counts double.", hardened && "Hardened Armor: only Breaching weapons get through."].filter(Boolean).join(" ")
});

const ICON = "icons/creatures";

export const ANIMALS = [
  {
    name: "Alligator/Crocodile", img: `${ICON}/reptiles/lizard-iguana-green.webp`,
    description: "These are your average water-dwelling creatures with large snapping jaws. Larger ones live in more remote areas.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 10, health: 6, size: "medium",
    hindrances: [LAND_SLOW],
    talents: [AQUATIC, ["Rollover", "They can grapple with their jaws, then roll over in the water. This causes 1 Wound (odd) for each successful grapple."]],
    skills: { athletics: 2, awareness: 2, martial_arts: 2, sneaking: 3 }, strike: "bite"
  },
  {
    name: "Bear, Black/Brown", img: `${ICON}/abilities/bear-roar-bite-brown.webp`,
    description: "The smaller black or brown bears are represented by this entry. A favorite tactic is to grapple, then bite into the restrained foe.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 11, health: 6, size: "medium",
    skills: { athletics: 2, awareness: 2, martial_arts: 1, sneaking: 2 }, strike: "bite/claw"
  },
  {
    name: "Bear, Grizzly/Polar", img: `${ICON}/abilities/bear-roar-bite-brown-green.webp`,
    description: "This entry is for large bears like grizzlies or polar bears. As with their smaller cousins, the favorite tactic is to grapple, then bite.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 6, evasion: 9, health: 6, size: "large",
    skills: { athletics: 3, awareness: 2, martial_arts: 2, sneaking: 2 }, strike: "bite/claw"
  },
  {
    name: "Bull", img: `${ICON}/mammals/ox-bull-horned-glowing-orange.webp`,
    description: "Bulls are normally fairly docile until humans enrage them.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 6, evasion: 9, health: 6, size: "large",
    talents: [["Charge", "If the bull can charge in a straight line of at least Close range and manages to hit with its horns, the damage increases to (every) from (even)."]],
    skills: { athletics: 3, awareness: 2, martial_arts: 2 }, strike: "horn"
  },
  {
    name: "Cat, Bobcat/Leopard", img: `${ICON}/abilities/cougar-pounce-stalk-black.webp`,
    description: "These are smaller wild cats that stalk prey.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d10+2",
    initiative: 6, evasion: 11, health: 6, size: "medium",
    talents: [POUNCE],
    skills: { athletics: 2, awareness: 2, martial_arts: 2, sneaking: 4 }, strike: "bite/claw"
  },
  {
    name: "Cat, House", img: `${ICON}/mammals/cat-hunched-glowing-red.webp`,
    description: "This is your more traditional house cat that would be kept as a pet.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d12+0 d12+0", resistances: "d12+0 d12+0 d10+2",
    initiative: 6, evasion: 12, health: 6, size: "tiny",
    skills: { athletics: 2, awareness: 2, martial_arts: 0, sneaking: 4 }, strike: "bite/claw"
  },
  {
    name: "Cat, Lion/Tiger", img: `${ICON}/abilities/lion-roar-yellow.webp`,
    description: "These are large cats that stalk prey in the prairies and forests.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d10+2",
    initiative: 6, evasion: 11, health: 6, size: "large",
    talents: [POUNCE],
    skills: { athletics: 3, awareness: 2, martial_arts: 3, sneaking: 4 }, strike: "bite/claw"
  },
  {
    name: "Dog/Coyotes", img: `${ICON}/mammals/dog-husky-white-blue.webp`,
    description: "This is your classic pet dog that is medium-sized and classic coyotes.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 10, health: 6, size: "medium",
    skills: { athletics: 3, awareness: 2, martial_arts: 2, sneaking: 1 }, strike: "bite"
  },
  {
    name: "Eagle", img: `${ICON}/birds/raptor-hawk-flying.webp`,
    description: "Eagles are the largest of the natural birds of prey that rule the skies.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d10+2",
    initiative: 8, evasion: 11, health: 6, size: "medium",
    hindrances: [LAND_SLOW],
    talents: [FLIGHT("eagle"), SWOOP("eagle")],
    skills: { acrobatics: 3, athletics: 2, awareness: 3, martial_arts: 2, sneaking: 2 }, strike: "claws"
  },
  {
    name: "Elephant", img: `${ICON}/mammals/ox-buffalo-horned-green.webp`,
    description: "Large pachyderms that are fairly docile and hunted for their ivory tusks.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d10+2 d10+2 d12+0",
    initiative: 6, evasion: 9, health: 6, size: "large",
    talents: [["Prehensile trunk", "Trunks are prehensile; they can pick up and carry objects with their trunks."]],
    skills: { athletics: 4, awareness: 2, martial_arts: 2 }, strike: "horn"
  },
  {
    name: "Falcon/Hawk", img: `${ICON}/birds/raptor-owl-flying-moon.webp`,
    description: "Smaller birds of prey that hunt the small game.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 12, health: 6, size: "small",
    hindrances: [LAND_SLOW],
    talents: [FLIGHT("falcon/hawk")],
    skills: { athletics: 1, awareness: 3, martial_arts: 1, sneaking: 2 }, strike: "claws"
  },
  {
    name: "Gorilla", img: `${ICON}/magical/humanoid-giant-forest-blue.webp`,
    description: "These large apes are powerhouses of might and strength.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 12, health: 6, size: "large",
    skills: { athletics: 3, awareness: 2, martial_arts: 2 }, strike: "punch"
  },
  {
    name: "Horse/Zebra", img: `${ICON}/mammals/deer-movement-leap-green.webp`,
    description: "Horses are used as mounts and beasts of burden throughout history. Wild ones tend to buck and attempt to bash people trying to tame them with their hooves.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d10+2 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 6, evasion: 11, health: 6, size: "large",
    talents: [FASTER],
    skills: { athletics: 3, awareness: 2, martial_arts: 1 }, strike: "hooves"
  },
  {
    name: "Kangaroo", img: `${ICON}/mammals/rabbit-movement-glowing-green.webp`,
    description: "These Australian animals hop on their hind legs and do a lot of damage with their kicks.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d8+4 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 10, health: 6, size: "medium",
    skills: { athletics: 3, awareness: 2, martial_arts: 4 }, strike: "kick"
  },
  {
    name: "Monkey", img: `${ICON}/mammals/humanoid-cat-skulking-teal.webp`,
    description: "These small mammals tend to throw feces.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 11, health: 6, size: "small",
    skills: { athletics: 3, awareness: 2, martial_arts: 2, thrown: 3 }, strike: "punch"
  },
  {
    name: "Rabbit", img: `${ICON}/mammals/rabbit-movement-glowing-green.webp`,
    description: "Small game that is typically eaten in the wild.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d12+0 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 4, evasion: 9, health: 6, size: "tiny",
    skills: { athletics: 1, awareness: 2, martial_arts: 0, sneaking: 5 }, strike: "kick"
  },
  {
    name: "Shark, Bull", img: `${ICON}/fish/fish-shark-swimming.webp`,
    description: "This covers smaller bull sharks and white tips.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 12, health: 6, size: "medium",
    hindrances: [NO_LAND], talents: [AQUATIC],
    skills: { athletics: 3, awareness: 2, martial_arts: 1, sneaking: 2 }, strike: "bite"
  },
  {
    name: "Shark, Great White", img: `${ICON}/fish/fish-shark-swimming.webp`,
    description: "Great white sharks are the largest modern sharks that swim in the oceans.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 6, evasion: 12, health: 6, size: "large",
    hindrances: [NO_LAND], talents: [AQUATIC],
    skills: { athletics: 4, awareness: 2, martial_arts: 4, sneaking: 2 }, strike: "bite"
  },
  {
    name: "Snake, Constrictors", img: `${ICON}/reptiles/snake-poised-white.webp`,
    description: "This is your python, boa constrictor, and other snakes that squeeze their foes.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 10, health: 6, size: "medium",
    talents: [["Constrict", "On a successful grapple, does damage equal to 1 Wound (even)."]],
    skills: { athletics: 4, awareness: 2, martial_arts: 0, sneaking: 2 }, strike: "bite"
  },
  {
    name: "Snake, Venomous", img: `${ICON}/reptiles/snake-fangs-bite-green.webp`,
    description: "This is your viper, cobras, and other poisonous snakes.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d10+2 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 12, health: 6, size: "small",
    talents: [["Poison bite", "On a successful bite, injects poison into the target. The target makes a Routine Fortitude resistance check or takes 2 Wounds, and each additional round makes an additional Routine Fortitude resistance check or takes 1 Wound until resisted."]],
    skills: { athletics: 3, awareness: 2, martial_arts: 3, sneaking: 2 }, strike: "bite",
    weapons: [POISON_STRIKE("Poison Bite", 1, "even", 2, `${ABILITY_ICON}/fang-tooth-poison-green.webp`, "A venomous bite (moderate poison).")]
  },
  {
    name: "Tortoises", img: `${ICON}/reptiles/turtle-shell-glowing-green.webp`,
    description: "Tortoises are large, slow-moving turtles that are typically found in the desert. They have thick armored shells.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d12+0 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 9, health: 6, size: "medium",
    hindrances: [LAND_SLOW], talents: [["Armor", "AR 3 (T): a thick shell."]],
    armor: [hide("Shell", 3, "T")],
    skills: { athletics: 3, awareness: 2, martial_arts: 1 }, strike: "bite"
  },
  {
    name: "Turtle", img: `${ICON}/reptiles/turtle-shell-glowing-green.webp`,
    description: "Sea turtles born on land but that spend most of their lives in the sea.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d12+0 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 10, health: 6, size: "medium",
    hindrances: [LAND_SLOW], talents: [["Armor", "AR 2 (T): a shell."], AQUATIC],
    armor: [hide("Shell", 2, "T")],
    skills: { athletics: 4, awareness: 2, martial_arts: 1 }, strike: "bite"
  },
  {
    name: "Whale", img: `${ICON}/fish/fish-bluefin-yellow-blue.webp`,
    description: "These large mammals that swim in the ocean can swallow someone whole without realizing it.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d12+0 d12+0", resistances: "d12+0 d12+0 d12+0",
    initiative: 6, evasion: 12, health: 6, size: "huge",
    hindrances: [NO_LAND],
    talents: [AQUATIC, ["Swallow Whole", "On a successful bite, the target must make a Routine Reflex resistance check or be swallowed whole and be trapped inside the belly of the whale."]],
    abilities: [{
      name: "Swallow Whole", kind: "resist", area: "The creature it just bit", resistance: "reflex", difficulty: "routine", img: `${ABILITY_ICON}/mouth-teeth-rows-white.webp`,
      failText: "is swallowed whole and trapped inside the belly of the whale.",
      description: "Use after a successful bite: the target makes a Routine Reflex check or is swallowed whole and trapped inside the belly of the whale."
    }],
    skills: { athletics: 3, awareness: 2, martial_arts: 2 }, strike: "bite"
  },
  {
    name: "Wolf", img: `${ICON}/mammals/wolf-howl-moon-gray.webp`,
    description: "This is a large wolf canine, more powerful than a dog or coyote.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 6, evasion: 10, health: 6, size: "large",
    skills: { athletics: 4, awareness: 2, martial_arts: 4, sneaking: 2 }, strike: "bite"
  }
];

const DRAGON = {
  attributes: "d10+2 d10+2 d8+4 d8+4 d6+6 d8+4", resistances: "d8+4 d10+2 d12+0",
  initiative: 6, evasion: 11, health: 24, size: "huge",
  hindrances: [HIBERNATION],
  armor: [hide("Tough Hide", 5, "ALTH", { hardened: true })],
  skills: { athletics: 3, awareness: 2, martial_arts: 5 }, strike: "bite/claws",
  /** Casts from Of Combined (Sentius): the NPC's tradition there. */
  tradition: "combined"
};
const SPELLS = (count, ranks) => `${count} Spells of Choice from Of Combined (Sentius): ${ranks} Ranks total divided between.`;

export const CREATURES = [
  {
    name: "Chimera", img: `${ICON}/mammals/beast-horned-scaled-glowing-orange.webp`,
    description: "A fire-breathing hybrid monster with the front of a lion, a goat's head rising from its back, and a serpent for a tail.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 8, evasion: 10, health: 8, size: "large",
    talents: [BREATH("Fire", CONE("fire"), "fire")],
    abilities: [FIRE_BREATH],
    skills: { athletics: 3, awareness: 2, martial_arts: 3 }, strike: "bite/claws"
  },
  {
    name: "Dire Wolf", img: `${ICON}/mammals/wolf-shadow-black.webp`,
    description: "These are dark forest-dwelling wolves that are larger and more powerful than standard wolves.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d6+6 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 8, evasion: 10, health: 8, size: "large",
    skills: { athletics: 4, awareness: 2, martial_arts: 5, sneaking: 3 }, strike: "bite"
  },
  {
    ...DRAGON, name: "Dragon, Fire", img: `${ICON}/abilities/dragon-fire-breath-orange.webp`,
    description: "This is an intelligent dragon capable of magic. This particular one has a particular bent toward fire.",
    talents: [BREATH("Fire", CONE("fire"), "fire"), FLIGHT("dragon"), ["Tough Hide", "AR 5 (ALTH); Hardened Armor."]],
    abilities: [FIRE_BREATH],
    spells: SPELLS("Six", 20)
  },
  {
    ...DRAGON, name: "Dragon, Electrical", img: `${ICON}/abilities/dragon-breath-purple.webp`,
    description: "This dragon is as smart as its brethren and is aligned with electrical powers.",
    talents: [BREATH("Lightning", "Breathes a bolt of electrical energy in a straight line up to Close Range; everyone in the path is affected.", "electrical"), FLIGHT("dragon"), ["Tough Hide", "AR 5 (ALTH); Hardened Armor."]],
    abilities: [BREATH_ABILITY("Lightning", "Line: everyone in the path, up to Close", "Breathes a bolt of electrical energy in a straight line.", { img: `${ABILITY_ICON}/dragon-breath-purple.webp` })],
    spells: SPELLS("Six", 20)
  },
  {
    ...DRAGON, name: "Dragon, Ice", img: `${ICON}/abilities/dragon-ice-breath-blue.webp`,
    description: "A little more savage than the other dragons, it tends to stay secluded in the arctic wastes and controls ice and snow.",
    talents: [BREATH("Ice", CONE("ice"), "cold"), FLIGHT("dragon"), ["Tough Hide", "AR 5 (ALTH); Hardened Armor."]],
    abilities: [BREATH_ABILITY("Ice", "Cone: all adjacent within Close", "Breathes ice in a cone in front of it.", { img: `${ABILITY_ICON}/dragon-ice-breath-blue.webp` })],
    spells: SPELLS("Four", 15)
  },
  {
    name: "Griffin", img: `${ICON}/abilities/wings-birdlike-blue.webp`,
    description: "Hybrids of an eagle and a lion. They have been used as mounts by adventurous people.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 6, evasion: 11, health: 12, size: "large",
    talents: [FLIGHT("griffin"), SWOOP("griffin")],
    skills: { acrobatics: 3, athletics: 3, awareness: 2, martial_arts: 2 }, strike: "claws"
  },
  {
    name: "Hawkbear", img: `${ICON}/abilities/bear-roar-bite-brown-green.webp`,
    description: "These creatures are a hybrid of a bird of prey and a bear. They are more dangerous than either of the original natural animals.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d6+6 d12+0", resistances: "d8+4 d12+0 d12+0",
    initiative: 6, evasion: 9, health: 15, size: "large",
    skills: { athletics: 3, awareness: 2, martial_arts: 4, sneaking: 4 }, strike: "bite/claw"
  },
  {
    name: "Hill Giant", img: `${ICON}/magical/humanoid-giant-forest-blue.webp`,
    description: "These towering humanoids usually carry clubs. They are low on intelligence and like the taste of humanoid flesh.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d6+6 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 4, evasion: 8, health: 20, size: "huge",
    skills: { athletics: 3, awareness: 2, martial_arts: 2, melee_weapons: 3, thrown: 2 }, strike: "punch",
    languages: [LANGUAGE], gear: ["leather", "club", "rocks"]
  },
  {
    name: "Hydra", img: `${ICON}/reptiles/serpent-horned-green.webp`,
    description: "These dragon-like entities cannot fly but have five to seven heads that act independently. They also regenerate non-fire damage quickly and can even regrow severed heads.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d6+6 d12+0", resistances: "d8+4 d12+0 d12+0",
    initiative: 6, evasion: 11, health: 18, healthNote: "3 per head", size: "huge",
    hindrances: [FIRE_VULN("hydra")],
    talents: [["Head Strikes", "Each head that is alive gets to make its own attack on the initiative. Any additional actions from initiative are for the body."], REGEN(3), ["Tough Hide", "AR 3 (ALTH); Heavy Armor."]],
    armor: [hide("Tough Hide", 3, "ALTH", { heavy: true })],
    abilities: [REGEN_ABILITY(3)],
    skills: { athletics: 3, awareness: 2, martial_arts: 5 }, strike: "bite/claws"
  },
  {
    name: "Manticore", img: `${ICON}/abilities/stinger-poison-scorpion-brown.webp`,
    description: "The manticore is a mythical beast with the body of a lion, a humanoid face, and a scorpion tail. Some myths have them with large bat- or dragon-like wings.",
    attributes: "d10+2 d10+2 d12+0 d12+0 d6+6 d12+0", resistances: "d8+4 d12+0 d12+0",
    initiative: 6, evasion: 10, health: 12, size: "large",
    talents: [POISON_TAIL],
    weapons: [POISON_STRIKE("Poison Tail", 2, "odd", 3, `${ABILITY_ICON}/stinger-poison-scorpion-brown.webp`, "A scorpion-like tail stab (deadly poison).")],
    skills: { athletics: 4, awareness: 2, martial_arts: 4, sneaking: 3 }, strike: "bite",
    languages: [LANGUAGE]
  },
  {
    name: "Medusa", img: `${ICON}/reptiles/snake-fangs-bite-green-yellow.webp`,
    description: "Intelligent humanoids with snakes for hair possess the ability, if you look directly into their eyes, to turn you to stone, but not your possessions.",
    attributes: "d8+4 d10+2 d10+2 d12+0 d8+4 d12+0", resistances: "d10+2 d10+2 d12+0",
    initiative: 6, evasion: 12, health: 6, size: "medium",
    talents: [["Stone Sight", "The Medusa turns a person to stone who looks directly into her eyes. This is resisted with a Routine Reflex check to avoid looking; on a failure, you must make a Stressed Fortitude check, or your flesh turns to stone at the end of your next turn. You get one additional Stressed Fortitude check to resist, or you have been petrified."]],
    abilities: [{
      name: "Stone Sight", kind: "resist", area: "Anyone who meets her gaze", resistance: "reflex", difficulty: "routine",
      img: "icons/creatures/eyes/lizard-single-slit-green.webp",
      failText: "looks directly into her eyes.",
      followResistance: "fortitude", followDifficulty: "stressed",
      followText: "their flesh starts turning to stone. At the end of their next turn they get one more Stressed Fortitude check, or they are petrified.",
      description: "Anyone who looks directly into her eyes makes a Routine Reflex check to look away. On a failure: a Stressed Fortitude check, or their flesh turns to stone at the end of their next turn. They get one more Stressed Fortitude check to resist, or they have been petrified."
    }],
    skills: { athletics: 3, awareness: 3, martial_arts: 2, melee_weapons: 3 }, strike: "punch/snake hair bite",
    languages: [LANGUAGE], gear: ["leather", "shortSword"]
  },
  {
    name: "Ogre", img: `${ICON}/magical/humanoid-silhouette-green.webp`,
    description: "A large, bulbous humanoid that is super strong and typically green or pale-skinned.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 4, evasion: 8, health: 10, size: "large",
    skills: { athletics: 2, awareness: 2, martial_arts: 0, melee_weapons: 2 }, strike: "punch",
    languages: [LANGUAGE], gear: ["leather", "club"]
  },
  {
    name: "Ooze", img: `${ICON}/slimes/slime-movement-pseudopods-green.webp`,
    description: "A slime with enough awareness to move and consume; it always hungers and is not subtle.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d12+0 d12+0", resistances: "d10+2 d10+2 d12+0",
    initiative: 4, evasion: 8, health: 10, size: "medium",
    talents: [
      ["Split", "When attacked with a slashing weapon, it splits into two slimes; each has the health total it had after the attack."],
      ["Resistance", "For any physical attack it resists, it takes half the wound count, rounded down."]
    ],
    abilities: [{
      name: "Resistance", kind: "halveWounds", img: "icons/creatures/slimes/slime-bubble-green.webp",
      description: "For any physical attack it resists, it takes half the wound count, rounded down."
    }],
    skills: { athletics: 2, awareness: 1, martial_arts: 0 }, strike: "pseudopod"
  },
  {
    name: "Saber-toothed Tiger", img: `${ICON}/abilities/cougar-roar-rush-orange.webp`,
    description: "These prehistoric tigers have large teeth that extend down from their upper jaw, as long as short swords.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d10+2",
    initiative: 6, evasion: 10, health: 6, size: "large",
    talents: [POUNCE],
    skills: { athletics: 3, awareness: 2, martial_arts: 4, sneaking: 5 }, strike: "bite/claws"
  },
  {
    name: "Skeleton", img: "icons/svg/skull.svg",
    description: "Animated bones, powered by unlife. These skeletons typically wear rusted or rotted armor and carry rusted or rotted weapons.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d12+0 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 4, evasion: 8, health: 6, size: "medium",
    talents: [UNLIFE],
    skills: { athletics: 2, awareness: 2, martial_arts: 0, melee_weapons: 2 }, strike: "punch",
    gear: ["leather", "shortSword"]
  },
  {
    name: "Troll", img: `${ICON}/unholy/demon-hairy-winged-pink.webp`,
    description: "These humanoids are a bane to all travelers, weak only to fire and able to regenerate normal wounds; one can be a handful.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 6, evasion: 9, health: 6, size: "large",
    hindrances: [FIRE_VULN("troll")],
    talents: [REGEN(2), ["Tough Hide", "AR 2 (ALTH)."]],
    armor: [hide("Tough Hide", 2, "ALTH")],
    abilities: [REGEN_ABILITY(2)],
    skills: { athletics: 3, awareness: 2, martial_arts: 3 }, strike: "claws"
  },
  {
    name: "Unicorn", img: `${ICON}/mammals/unicorn-horned-white.webp`,
    description: "These magical horses with spiral horns are said to possess great magical potential.",
    attributes: "d10+2 d12+0 d10+2 d12+0 d8+4 d8+4", resistances: "d10+2 d10+2 d12+0",
    initiative: 6, evasion: 11, health: 6, size: "large",
    talents: [FASTER, ["Healing Horn", "Anyone touched by the horn out of compassion heals half their missing wounds."]],
    skills: { athletics: 3, awareness: 3, martial_arts: 3 }, strike: "hooves/horn"
  },
  {
    name: "Wyvern", img: `${ICON}/reptiles/dragon-winged-blue.webp`,
    description: "These are lesser dragons who have a poison tail. Their arms are also their wings.",
    attributes: "d12+0 d10+2 d12+0 d12+0 d8+4 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 8, evasion: 10, health: 10, size: "large",
    hindrances: [["Single-minded Focus", "Once the wyvern latches onto an idea, usually a meal, it does not let go of that idea."]],
    talents: [["Thick Hide", "AR 2 (ALTH)."], FLIGHT("wyvern"), POISON_TAIL],
    armor: [hide("Thick Hide", 2, "ALTH")],
    weapons: [POISON_STRIKE("Poison Tail", 1, "even", 3, `${ABILITY_ICON}/stinger-poison-green.webp`, "A tail stab (deadly poison).")],
    skills: { acrobatics: 3, athletics: 3, awareness: 2, martial_arts: 3 }, strike: "bite/claws/tail"
  },
  {
    name: "Zombie", img: `${ICON}/magical/spirit-undead-ghost-tan-teal.webp`,
    description: "Slow, wandering undead that has flesh rotting on its bones.",
    attributes: "d12+0 d12+0 d12+0 d12+0 d12+0 d12+0", resistances: "d10+2 d12+0 d12+0",
    initiative: 4, evasion: 8, health: 6, size: "medium",
    talents: [UNLIFE],
    skills: { athletics: 2, awareness: 1, martial_arts: 0 }, strike: "bite"
  }
];
