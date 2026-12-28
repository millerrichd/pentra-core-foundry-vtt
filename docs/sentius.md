# Sentius

The **Sentius** fantasy setting (core rules v0.15, *Setting Frameworks: Sentius*), built into the core system. Pick it under the system's **Setting** choice. Its code is in `modules/settings/sentius/`, its templates in `templates/sentius/`, its text in `lang/en-sentius.json`, and its compendiums are in the **Pentra Sentius** folder.

This page was the Sentius module's README; page numbers refer to the old Sentius book. Since core v0.15, characters no longer get Eltarus at 3 for free, and Science isn't a Sentius skill.

## What's implemented

| Rule | How it works in Foundry |
| --- | --- |
| **Power attribute** | The core's sixth attribute (core v0.12). It counts toward the 5 creation points like any other. |
| **Skills** | 22 Power skills (Occult is a core skill): 7 **Of Arcane** (Communication, Creation, Detection, Illusion, Mechanisms, Movement, Protection), 8 **Of Combined** (Air, Earth, Fire, Illumination, Lore, Symbols, Transformation, Water) and 7 **Of Divine** (Body, Fauna, Flora, Mind, Paths, Planar, Spirit). **Driving, Piloting, Electronics and Hacking are removed.** |
| **Power talents** | **Powers: Arcane** opens Of Arcane + Of Combined; **Powers: Divine** opens Of Divine + Of Combined. Only one per character (a hard rule, GM included). The Skills tab shows only the Power skills the talent opens, and players can only raise those. |
| **Drain Die** | A core trait since core 0.6.0, along with Centering, night-rest recovery and the Controlled/Uncontrolled Power talents and hindrance (core compendiums). **Center** on the Powers tab is the core's Centering. |
| **Breaching powers** | Sentius v0.8: Vacuum, Earthen Spikes, Fire Bolt, Fireball, Shock Bolt, Lightning Arc and Water Bolt can be **Breaching** (10 CP), which gets through hardened armor; Mockery can't. **Mystic Armor** can be **Hardened** (10 CP), which only Breaching weapons get through; the card says so, since power armor is applied by hand. |
| **Casting** | **Powers tab → Build a Power** opens the builder. Pick a power and one option from each group; Construction Points, TN (9 + 1 per started 10 CP: 1–10 CP is TN 10 … 41–50 is TN 14), drain range, the roll and the odds update as you go. Casting rolls Power + skill through the core check (Edge, advantage and statuses all apply), then makes the Drain Die usage check. The chat card lists the effect with buttons: **Apply damage** (armor applies; Mockery ignores it), **Heal** (Cauterize then burns for 1 wound), and **Resist** (a flat check against 12 with the power's modifier). **Save build** keeps a configured power on the Powers tab for one-click casting. |
| **Powers** | All 132 powers (pp. 10–33), six per skill. Skill rank 1 unlocks A-rated powers, rank 2 A–B … rank 6 A–F; locked powers show a lock. |
| **NPC casters** | The NPC sheet's **Powers** tab is the same as a character's. An NPC has no Power talent, so the GM picks its tradition there: Arcane, Divine, or **Combined only** (Of Combined skills alone, for creatures like the Bestiary's dragons). Its Power skills go on the Stats tab (show all skills); the Drain Die's current and maximum size are set on the tab, with Centering and a Night's Rest. Needs core 0.7.0. |
| **Deities** | A Powers: Divine character picks their deity on the Powers tab (Balcu, Bregaid, Dithne, Fioleen, Fodar, Gaveen, Guangal, Niagit, Teva); the tab shows their titles and key takeaways. |
| **Ancestries** | Calari (Charm or Finesse, asked when added), Caldien (Charm), Conzun (Finesse), Eltari (Finesse), Maupin (Might), Palynid (Intellect), Satyr (Knowledge), Talmac (Intellect), Tarnik (Might). |
| **Languages** | Adding an ancestry names the native language for it (Arni, Eltarus, Lynid, Maupinese, Panmin, Plisk, Talmanen; rank 4). Eltarus, the trade tongue, is learned like any other language (core v0.15); a free Eltarus left from before is dropped when the ancestry changes. |
| **Enchanting** | Work on a Project (p. 8): **Enchant an item** in the City downtime panel, for characters with a Power talent. Like every city activity, it needs the day's lifestyle and uses it up. An unskilled Power roll against the standard TN gives one of their weapons +1 to hit or armor +1 AR until dawn; ticking **Make it permanent** keeps it for good, at the cost of one level of Power. Enchanted gear shows a ✨ marker (the GM can click it to remove the enchantment). |
| **Shields** | Buckler (+1 AR arms), Medium Shield (arms, torso) and Tower Shield (arms, legs, torso). A carried shield gets a **Block** toggle on its weapon row; while blocking, its AR is added. They can also bash (0 wounds). |
| **Reach** | Halberd and Pike strike Very Close as well as Melee (needs core 0.5.3). |
| **Gear** | Every Sentius armor, melee and ranged weapon, field kit and vehicle is in this setting's compendiums, all legal. Use these rather than the core's, which include modern guns and mark swords and bows illegal. |
| **Vehicles** | Cart and Wagon (land, driven with **Riding**), Rowboat and Sailboat (sea, Boating). |

## Compendiums

Sentius Ancestries, Talents, Armor, Weapons (Melee and Ranged folders), Field Kits, Vehicles.

## Rules interpretations

These are places where the rulebook is ambiguous or silent. Each one is easy to change.

- **Drain on every cast**: the Drain Die usage check happens whether the cast succeeds or fails (as in Edgeliner).
- **Resistance without a named attribute** (Reduce Performance, Mind's Lore, Symbol of Fear/Pain, Break Symbol, Engulf, Banish Possession, Invoke Fear): the card offers all three resistances and the GM picks.
- **Resistance without a Resistance group**: Vacuum (Reflex) and Choke (Fortitude) name a resistance but give no modifier options, so they're resisted at +0.
- **Earth powers** have no ratings in their entries; they follow the table on p. 19 (Dig A … Transmute Earth F).
- **Communicate example** (p. 9) says 4 targets is 11 CP; base 4 + 9 is 13. Both are TN 11, so nothing changes in play.
- **Power TN**: the table on p. 9 (TN 10 for 1–10 CP … 14 for 41–50) is used. The text above it still says "the starting 7", and the worked examples still give the old TNs (9 and 10, now 11 and 12).
- **Water Bolt** says it sets the target on fire, which looks like a copy of Fire Bolt; the description leaves that out.
- **Effects that aren't automated** are shown on the chat card for the table to apply: durations, AR from Mystic Armor, advantage from Bolster powers and Enhance senses, −2 from Blur/Aura/Fog, summoned creatures' stats, walls, flight pace.
- **Enchanting**: only items the caster is holding. To enchant an ally's gear, take it (drag it from their sheet onto yours), enchant it, then hand it back with **Give to…** on the Gear tab; it moves without being bought again or copied, and keeps the enchantment. A temporary enchantment fades on the owner's next Camp or Day of rest (the dawn). The Power level is sacrificed only on a successful permanent roll. Enchanted armor adds +1 AR (not doubled by heavy armor).
- **Shield blocking** is a manual toggle: the book says "if actively declaring blocking" without saying what declaring costs, so the table rules it.
- **Hand Axe** "can be thrown accurately" but uses Melee Weapons; roll Thrown by hand if your table prefers.
- **Ancestry sizes**: the book gives none, so all are Medium.
- **Vehicles**: Driving is gone, so land vehicles (and any flying mount) use Riding.

## Core features it uses

Generic core features that exist for this setting:

| Change | Used for |
| --- | --- |
| A melee weapon whose range is set past Melee reaches out to that band (`meleeReaches` in core `rules.js`, checked in `reachProblem`) | Halberd and Pike |
| A `free` flag on language entries: no creation-point cost | Eltarus at 3 for everyone (until core v0.15) |
| `Rolls.cityActivity`: a city activity needs the day's lifestyle and uses it up | Enchanting |

The setting also uses the core hooks `pentraRollCheck` (enchanted weapons +1) and `pentraRest` (end enchantments; the core recovers Drain).
