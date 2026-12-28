# Bestiary

Ready-to-use NPCs from the Bestiary chapter of the core rules v0.15, in the **Pentra Bestiary** compendium folder of every world. The animals suit modern worlds; the fantastical creatures suit Emberborn, Sentius and Edgeliner.

The stat blocks live in `tools/bestiary/data.mjs`; `npm run generate:bestiary` rewrites `src/packs/bestiary-animals` and `src/packs/bestiary-creatures` from them, then `npm run build:packs` compiles them.

## Compendiums

Both are in the **Pentra Bestiary** compendium folder.

| Compendium | Contents |
|---|---|
| Bestiary: Animals (24) | Alligator/Crocodile, Bear (Black/Brown, Grizzly/Polar), Bull, Cat (Bobcat/Leopard, House, Lion/Tiger), Dog/Coyotes, Eagle, Elephant, Falcon/Hawk, Gorilla, Horse/Zebra, Kangaroo, Monkey, Rabbit, Shark (Bull, Great White), Snake (Constrictors, Venomous), Tortoises, Turtle, Whale, Wolf |
| Bestiary: Fantastical Creatures (19) | Chimera, Dire Wolf, Dragon (Fire, Electrical, Ice), Griffin, Hawkbear, Hill Giant, Hydra, Manticore, Medusa, Ogre, Ooze, Saber-toothed Tiger, Skeleton, Troll, Unicorn, Wyvern, Zombie |

## How the stat blocks map onto the NPC sheet

- **Attributes and resistances** are set from the book's dice (d12+0 to d4+8). Power is included, since it is a core attribute.
- **Initiative Die, Health, Size and skills** are copied from the book. Strength Class is left to follow Size, because it matches Size in every entry.
- **Evasion:** the sheet shows the book's number. For creatures wearing Leather Armor, the stored base is one higher to offset the armor's −1.
- **Bites, claws and kicks** use the sheet's Unarmed (Martial Arts) attack. The core Martial Arts table matches every stat block, and Strength Class is added when rolled. The notes name the strike (for example `[bite/claws]`).
- **Natural armor** is a worn armor item: Tough Hide or Thick Hide on dragons, the hydra, the troll and the wyvern, and Shell on the tortoise and turtle. The dragons' hide is AR 5 and **Hardened** (only Breaching weapons get through); the hydra's is AR 3 and **Heavy** (counts double).
- **Gear:** Leather Armor, Club, Short Sword and Rocks (thrown, 2 Wounds odd) are worn or carried.
- **Language: One of Choice 4** is a language entry. Rename it in play.
- **Spells:** the three dragons cast from Of Combined. With Sentius, their Powers tab is already set to the Combined-only tradition; put their spell ranks into Of Combined skills and they build and cast like a character. In other settings the Powers tab tracks Power and the Drain Die only.
- **Special attacks are on the sheet** (the Abilities list and Weapons):
  - **Breath weapons** (Fire, Ice, Lightning Breath on the dragons and the Chimera) always reach their targets. Select or target everyone in the cone or line, click the breath, then **Resist (Reflex)** on the card: each one makes a Routine Reflex check, and a failure takes 2 Wounds (armor applies; hardened armor doesn't stop a breath, since it isn't a weapon). Fire Breath also sets them Burning.
  - **Stone Sight** (Medusa): Routine Reflex to look away, then a Stressed Fortitude check on a failure; the card says what's left (one more Stressed Fortitude check at the end of their next turn, or petrified).
  - **Swallow Whole** (Whale): use it after a successful bite; Routine Reflex or swallowed.
  - **Poison Bite** (Venomous Snake, moderate) and **Poison Tail** (Manticore and Wyvern, deadly) are Martial Arts weapons. When their damage is applied, the target makes a Routine Fortitude check or takes 2 or 3 Wounds and becomes Poisoned.
  - **Regeneration** (Hydra 3, Troll 2) heals at the end of the creature's turn, even from 0 Health, except wounds from fire (Fire Breath, Burning, flamethrowers).
  - **Resistance** (Ooze) halves every physical hit, rounded down.
- **Everything else** (flight, swimming, Charge, Swoop, Pounce, Head Strikes, Split, Rollover, Constrict, Healing Horn and the rest) is written into the NPC's notes for the GM to apply.
