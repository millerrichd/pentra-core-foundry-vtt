# Pentra: Five-Dice Engine — Core (Foundry VTT v14)

A Foundry VTT system for **Pentra: Five-Dice Engine**, implementing the Core Rules v0.5.

## Install for development

Symlink this folder into your Foundry data directory so the folder name matches the system id:

```sh
ln -s "$(pwd)" "$HOME/Library/Application Support/FoundryVTT/Data/systems/pentra-core-foundry-vtt"
```

Then create a world using **Pentra: Five-Dice Engine Core**.

```sh
npm install          # dev tooling (Foundry CLI for compendiums)
npm test             # rules math + derived data tests (plain Node, no Foundry needed)
npm run build:packs  # compile src/packs/*.json -> packs/ (close Foundry first)
npm run unpack       # pull compendium edits made in Foundry back into src/packs/
```

## What's implemented

| Rule | How it works in Foundry |
| --- | --- |
| **Attributes & Resistances** (d12+0 … d4+8) | Six attributes: Charm, Finesse, Intellect, Knowledge, Might and **Power** (core v0.12). Stored as a rank 0–4, so die + bonus always totals 12. Power has no skills in the core book; setting modules add them. |
| **Power and the Drain Die** | Every character has a Drain Die (d8; Uncontrolled Power d6, Controlled Power d10, Improved Controlled Power d12). Setting modules roll it when a power is used. **Centering** (short downtime, 10 minutes) recovers one die size, and a night's sleep (Camp or a Day of rest) recovers it all. Knowledge gains the **Occult** skill. NPCs have a Drain Die too (d8, or whatever the stat block says) on the NPC sheet's **Powers** tab, with Centering and a Night's Rest; a setting module whose creatures cast replaces that tab with its own. |
| **Checks** | Click any attribute, skill, resistance or language. Rolls `die + bonus + skill rank + mods` against a difficulty picked in the dialog: Routine 9, Stressed 12, Challenging 15, Advanced 18, Hardcore 21, Exceptional 24, Extraordinary 27, Near Impossible 30. Any skill rank can attempt any tier; resistances are only Routine or Stressed. Shift-click skips the dialog (Routine). |
| **Advantage / Disadvantage** | Advantage adds a d6; disadvantage subtracts a d6. They cancel one-for-one and never stack. |
| **Edge** | Gained automatically when any die shows its minimum or maximum (cap 6). Spend 2 in the roll dialog for advantage, or use **Support** (1 Edge: pick a skill and its skill bonus goes to an ally's roll, entered under Assistance; all helpers together give at most +6). The ↻ button resets Edge to its starting value for a new session. |
| **Creature abilities** | NPCs can have **Ability** items, listed on the NPC sheet. A *Targets resist* ability (breath weapons, gazes) posts a card; select or target everyone it reaches and click **Resist**: each makes the resistance check (Routine or Stressed), and a failure takes its wounds (armor applies unless it ignores armor; hardened armor doesn't stop it, as it isn't a weapon), can set them Burning, and can call for a second check. **Regeneration** heals at the end of the creature's turn, even from 0 Health, but never wounds from fire (Burning, burning weapons, fire abilities). **Halve physical wounds** takes half of every weapon or unarmed hit, rounded down. |
| **Poison** | Weapons can carry poison (weak 1, moderate 2, deadly 3 Wounds). When a hit's damage is applied, the target makes a Routine Fortitude check, or takes the wounds (no armor) and becomes **Poisoned** (a Fortitude check or 1 Wound at the end of each turn). |
| **Hindrances / Talents** | Items that shift one trait (die steps or points). Maximums are derived; current pools (Health, Edge, Death/Resource/Drain Die) shift when the item is added or removed. |
| **Ancestry** | Adding one raises its boosted attribute a rank (Human → Charm). |
| **Karma** | Turn on **Advance** on the Skills tab to see the cost buttons. Costs follow the rulebook (attribute: 2× next bonus; skill: next rank; talent: 10×owned+10; hindrance buy-off: 25). |
| **Attacks** | Rolled against the targeted token's Evasion, with hit location, cover, lighting, aim and push modifiers. Wounds use odd/even/every increments, with at most +4 from successes (core v0.12); each success past that is **Armor Piercing**, lowering the target's Armor Rating by 1 for that hit only, never below 0 and never through hardened armor (core v0.13). It doesn't change the durability check; a Heavy Weapon doubles its base wounds but not the success wounds or Strength Class (core v0.11). **Breaching** weapons (missiles, rockets/torpedoes, heavy bombs) get through hardened armor. Unarmed uses the Martial Arts table. |
| **Damage** | The chat card's **Apply** button subtracts the AR at the hit location, reduces Health, applies Shaken (and Head Wound on head hits), and makes one collective Durability usage check for the worn armor. At 0 Health, PCs become Unconscious and NPCs are marked defeated. |
| **Initiative** | Each combatant rolls their Initiative Die. A 1 drops the die and a max raises it for the rest of that combat. Everyone re-rolls each round (world setting). The tracker shows the die and the action count (1 per 6 points). Ties go to PCs. |
| **Usage dice** | Resource Die purchases (equal: 1–2, lower: 1, ×multiplier), selling, lifestyles, kit checks, Reloading Kit restock (every 6 shots is a reload; one check per reload at 1–reloads), and kit refresh. |
| **Armor** | Coverage (A/L/T/H), Evasion penalty, an extra −1 for three stacked pieces, heavy armor (×2 AR), **hardened** armor (a weapon without the Breaching tag does nothing to the location it covers, with no durability check), per-piece durability die, collective repair of all worn armor with one Crafting check (Technical Kit), and salvaging an identical suit to fix broken pieces. |
| **Death moves** | **Collapse & Risk a Scar** (Death Die vs rounds down) and **Blaze of Glory** (automatic 12 + skill bonus, double wounds). |
| **Vehicles** | Actors with their own sheet and token. Drag one from the Vehicles compendium onto a character to buy it (or the GM gifts it). Drag characters or NPCs onto the vehicle sheet to make them the driver or passengers. The driver rolls the vehicle's skill (land: Driving, sea: Boating, air: Piloting, mount: Riding) plus Handling to **Maneuver**, **Push** or **Collide**. Mounted weapons are fired by a crew member at −1, and anyone aboard firing a ranged weapon takes the same −1. Target a vehicle's token to attack it: its AR covers the whole vehicle, and its Durability Die degrades like armor. Hardened vehicles (the Battle Tank) take damage only from Breaching weapons; the attack card warns when a hit can't get through. **Repair** is a Crafting check with a Technical Kit and restores full Health. Players can mark damage on a vehicle but can't raise its Health by hand. **Modifications** come from the Vehicle Modifications compendium. Drop one on the vehicle to install it: it checks the rulebook limits, raises the cost a multiplier level (a Speed Class reduction lowers it two), stops at d12x6, and costs the owner d6 R.D. if the vehicle is already bought. Type, cost and stats are locked for players; the GM edits the base model and removes modifications. |
| **Attack modifiers** | The roll dialog adds range band (measured from your token to the target), firing in melee, allies and extra foes in melee, size difference (from the actors' sizes), surprise, smoke or fog, and drunk or drugged. **Run** on the Combat tab is −2 to everything until the end of your turn. Restrained halves Evasion (rounded up) and gives −2 with two-handed weapons. |
| **Movement** | Rulers label distances with their range band and color a token's drag green (move, up to Close), orange (run, up to Far, −2) or red (too far). In a running combat, moving past Close switches on Running (−2) automatically, and a player's token can't move more than Far in a turn (Close with a Leg Wound) A Restrained character's player can't move their token at all, in or out of combat; the GM can always move tokens. |
| **Hit locations** | Head: Head Wound (−2 until healed). Arm: Reflex check or drop what you're holding. Leg: Fortitude check or Leg Wound (one range band less movement until fully healed). |
| **Lingering damage** | At the end of each turn, Burning deals 1 wound. Poisoned rolls Fortitude: a success ends the poison, a failure deals 1 wound. Both ignore armor. |
| **Scars** | A failed Collapse & Risk a Scar roll lets the player choose an attribute to lower one die (from a chat button or the sheet). With nothing left to lower, the character dies. |
| **Size and Strength Class** | Every character, NPC and ancestry has a Size and a Strength Class (core v0.10). Strength Class matches Size unless the NPC sheet or the ancestry sets its own, and setting modules can raise it (an Edgeliner Exoskeleton). Huge creatures reach Very Close in melee and Massive creatures Close (core v0.12). Melee weapons and Martial Arts get Large +1 base wound, Huge +2, Massive +4, Tiny −1; the chat card shows it next to the damage profile. Might checks with a difficulty have a **Strength Class of the task** choice in the roll dialog (the targeted creature's class is marked, for grapples): each class you have over the task lowers the difficulty a tier, up to three; one class under raises it a tier; two or more under stops the roll (not possible through unaided strength). The Combat tab shows your Strength Class and where it comes from. |
| **Grappling** | **Grapple** sits under Unarmed on the Combat tab (and the NPC sheet). Target one adjacent creature: Athletics against its Evasion, +3 per Strength Class you have over it (up to +9), −3 when you're one class under, and not possible two or more under. On a success the target is Restrained (can't move on their own, Evasion halved, −2 with two-handed weapons); the holder can drag them Very Close, Close if Huge, Far if Massive. While you hold someone the sheet shows **Throw** (Athletics vs Stressed 12, same Strength Class shift; success throws them within Close range your way, failure only Very Close their way, a band farther for Huge and two for Massive; the hold ends) and **Let go**. A restrained creature gets **Break free** (Athletics vs the grappler's Evasion, Strength Class counts) and **Slip free** (Acrobatics, Strength Class doesn't). If the roller doesn't own the other creature, the chat card has a button for its owner (the GM) to apply or remove Restrained. Holding costs an action each round, and you need a hand free; neither is enforced. |
| **Projects** | On the Downtime tab: start any number of projects and name them; the GM sets each one's value (die × multiplier) and whether there are blueprints. Each day of work is a Research check (skipped with blueprints), then Crafting; on a success the progress die rolls and grows on its top two faces until it reaches the target (any multiplier adds a die size; d12 with a multiplier needs a 12 to reach the d14). |
| **Disease** | The GM drops a Disease item on a character (exposure): Fortitude at once, and again on every Camp rest or Day of rest; a success throws it off. While sick, the character is Diseased and the disease hampers one mechanic: −2 to all checks, −2 to one attribute's checks, or one trait (−1 die size, or −2 for numbers). |
| **Counters** | A **Counters** button at the top of the Actors sidebar. The GM adds any number of counters (1–12), each with a name, the condition that ticks it, public or GM-only, and whether it repeats. − / + tick it; every change goes to chat (whispered to the GM for private ones), and reaching 0 announces that it triggers. Players see public counters read-only. |
| **Battles** | The **Battles** tab of the Counters window. The GM sets each army's troops, leader (any character or NPC), fortifications and fearless (+2 each); starting gives the larger force an Army Strength Counter of 10 and the other its proportion. Each round both leaders roll Leadership (success: deal 1 or block 1), then a morale check at −1 per counter lost; a failure breaks the army (−2), one escape round is fought, and the winner is the side that didn't run (or the stronger, if both ran). 0 strength wipes an army out. Edge support goes in the roll's Assistance box (max +3); ✓ / ✗ record a result without a leader. Private until made public. |
| **Chase** | A **Chase** button at the top of the Actors sidebar (everyone) opens the vehicle range band chart. The GM drags vehicle actors onto a lane; the slowest is the anchor (crown to change). Each round rolls every vehicle's initiative die (1 drops it, max raises it) and gives it its speed class in movement. Owners **Move** (1 band along the facing; the anchor moving shifts everyone else), **Turn** (1 movement) or **Push** (once a round: 1 movement and a handling check, 2 bands on a success, none on a failure). Reaching Escape escapes the anchor; flying vehicles that didn't move are flagged. Range between vehicles is the bands between them: personal weapons and bombs need Drive-by, machine guns reach Very Close, rockets/torpedoes Close, missiles Far. Weapons fired from a pushed vehicle are −2, and rams need Impact / Drive-by. The crosshair picks a chase target for attacks and rams when vehicles aren't on the map. Several chases can run at once: drag a chip onto another chase, or split it off. Vehicles are hidden from players until the GM shows them. |
| **Underwater combat** | A water button in the Combat Tracker header (GM) flags the whole encounter as underwater (players see a banner). Weapon preferred ranges drop a band (melee stays melee); each weapon's **Underwater** setting marks swinging weapons (−2: swords, clubs, axes, staves), torpedoes (full range) and fire-based weapons (missiles: blocked). Swimming moves Very Close (Close as a run) on the ruler and is enforced. Without air (a SCUBA kit with usage left), after 5 rounds a breath usage check at the end of each turn from d6; at 0 the character is **Drowning** (−2 to everything but Athletics) and rolls the Death Die as a usage check each turn until it runs out and they die. NPCs use a d6 drowning die. **Surface** on the Combat tab resets breath; turning underwater off clears it for everyone. |
| **Clocks** (GM) | A **Clocks** button at the top of the Actors sidebar. Facility Raid: +10 minutes, and every 30 minutes the danger die (d4–d12). Travel: +1 hour with the mode's die (walk/horse d6, drive d8, boat d10, fly d12), and on an encounter the d4 type table. Camp: +4 hours or a full night with the setup's die (d6/d8/d10). A 1–2 means an encounter; results are whispered to the GM. |
| **Status effects** | Shaken, Burning, Poisoned, Diseased, Restrained, Head Wound, Unconscious, Prone, Dead. Shaken and Head Wound apply −2 automatically. |

## Compendiums

Every list in the rulebook ships as a compendium: Ancestries, Hindrances, Talents, Diseases (one per attribute including Power's Veil Sickness, plus Death Die, Drain Die, Edge, Evasion, Health and Initiative Die), Armor, Weapons (melee, ranged and vehicle), Field Kits, Vehicles, and the Example NPCs (Security Guard, Military Soldier, Wild Dog).

## Rules interpretations

These are places where the rulebook is ambiguous or contradicts itself. Each one is easy to change.

- **Broken armor** gives no protection (main text). The quick reference says "half".
- **Grappling**: the grab is against the target's Evasion and the escape against the grappler's (core v0.11). A Strength Class tier is worth 3 on the roll, the gap between difficulty tiers.
- **Heavy Weapons** double only the weapon's own base wounds. Anything added to the base (Strength Class, a module's `woundBonus`) is added after the doubling.
- **Hardened armor** on a character protects only the locations that piece covers. Collisions aren't weapons, so hardened armor doesn't stop them.
- **Strength Class tasks** are any Might check (attribute or skill) that uses a difficulty; the GM picks the task's class in the roll dialog, and "none" leaves the check alone. Tiers can't drop below Routine or rise above Near Impossible. The Strength Class wound bonus goes on melee weapons and Martial Arts only (not thrown or ranged weapons), and a Tiny creature's strike never drops below 0 base wounds.
- **Layered armor**: the worn pieces covering the hit location make one collective Durability check, rolling the weakest piece's die. On a failure, every piece drops a size together.
- **Selling**: below your Resource Die, it rises on the top *multiplier* faces. At or above it, it rises on the top two faces and repeats while the sale value still exceeds the die.
- **Handing gear over**: the rules don't cover it, so armor, weapons and field kits change hands as they are (no purchase, no copy; durability, usage and any setting flags go with them). Drag one from another character's or NPC's sheet onto yours, or use **Give to…** (✋) on the Gear tab. If you don't own both characters, the GM's client makes the move; a chat line records it.
- **City days**: each city activity (Day of rest, clinic, refresh kits, Socialize, a project day) needs that day's lifestyle paid first, and uses it up, pass or fail. Closing a dialog or an activity with nothing to do keeps the lifestyle. Buying, selling and Karma improvements aren't gated.
- **Non-combat TN** is 9 (changelog v0.2). The quick reference still says 12.
- **Grid**: 1 square = 1 yard (Very Close = 3 squares, Close = 6, Far = 12).
- **Range bands**: a weapon fires at most one band farther than preferred (−1), and up to three bands closer (−1, −2, −4); anything else is blocked.
- **Burning and poison** deal their wound straight to Health (no armor, no durability check), and still cause Shaken.
- **Leg Wound** lasts until the character is back to full Health, like a head wound.
- **Collisions** deal wounds equal to the successes past the target's Evasion (every), with no base wound, so a roll exactly equal to Evasion is a hit for 0. Crew take half, rounded up, and their armor applies.
- **Vehicle repair** uses Crafting, the general repair skill. It restores full Health and resets the Durability Die to its maximum.
- **Vehicle initiative** uses the driver's Initiative Die (d6 with no driver).
- **Chase weapon reach**: a weapon fires at its chase band or anything closer (machine guns can fire at Drive-by), never farther. Range between two vehicles is the number of bands between them, anchor or not.
- **Flamethrower** (core, ahead of the PDF): Very Close, Shooting, 2 Wounds (even), d8x2 R.D. Its **Burning** trait sets the target on fire when the damage is applied; it doesn't work underwater.
- **Chase push** is once a round, and the −2 to hit lasts for the rest of that round whether the check succeeded or not.

## Extension hooks for setting modules

Setting modules (Edgeliner, Sentius, …) extend the core through these hooks:

| Hook | Called | Listener can |
| --- | --- | --- |
| `pentraRollCheck(actor, ctx)` | In `rollCheck`, just before the dice roll | Change `ctx.modifier` (push a line onto `ctx.parts`), `ctx.skillValue`, `ctx.advantages` / `ctx.disadvantages`, `ctx.woundBonus`. `ctx.rangeCover` is the range + cover penalty already applied. |
| `pentraWoundsApplied(actor, { wounds, location, ar, taken, health, direct })` | At the end of `applyWounds` | React to a hit |
| `pentraRest(actor, kind)` | At the end of a Camp / Day of rest | Recover the module's own pools |
| `pentraNeedsAir(actor)` | Before an underwater breath check | Return `false` for someone who doesn't need air |

`rollCheck` also takes `fromToken`, to measure range and melee from another token (e.g. a remote drone).

Since 0.5.4 setting modules can raise or lower a creature's Strength Class in their own `prepareDerivedData` (after the core's): `system.adjustStrength(steps, sourceName)`. `system.strength` holds `{ base, value, steps, sources }`; `value` is the class to use.

Since 0.5.3 setting modules can also use these:

- **Reach weapons**: a melee weapon whose range is set past Melee (a Sentius halberd or pike at Very Close) can attack a target out to that band, not only adjacent ones.
- **Granted languages**: a language entry with `free: true` costs no creation points (it is still capped like any other language). Sentius uses it for the Eltarus every character knows at 3.
- **Setting die traits**: add a die trait to `PENTRA.traits` (e.g. Z-World's `survivalDie`) and store its current value at `system.<trait>.value`; hindrances and talents that name it then shift that value like the core's own dice.
- **No lifestyles**: set `PENTRA.useLifestyles = false` and the lifestyle row disappears from city downtime, and city activities no longer need one.
- **City activities**: wrap a setting's own city downtime activity in `Rolls.cityActivity(actor, () => doIt())` so it needs the day's lifestyle and uses it up. Return something truthy if the day was spent, `null` if nothing happened.

## Project layout

```
system.json            manifest (documentTypes, packs)
modules/main.js        init: config, data models, sheets, settings, hooks
modules/config.js      every rulebook table and constant
modules/rules.js       pure rules math (unit tested)
modules/models.js      TypeDataModels for actors and items
modules/documents.js   Actor/Item/Combat/Combatant classes
modules/rolls.js       checks, attacks, damage, usage dice, purchases
modules/vehicles.js    vehicle crew, driving, collisions, buying/selling (GM relay)
modules/sheets/        ApplicationV2 actor and item sheets
templates/             Handlebars templates
src/packs/             compendium source JSON (source of truth)
packs/                 compiled LevelDB compendiums
tests/                 node:test suites
```
