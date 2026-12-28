# Emberborn

The **Emberborn** setting (core rules v0.15, *Setting Frameworks: Emberborn*), built into the core system: a clan of thirty cave dwellers, a world before fire, and night monsters raiding the caves. The heroes lead the clan across a hex-crawl to find fire, learn to keep it, and build a settlement. Pick it under the system's **Setting** choice. Its code is in `modules/settings/emberborn/`, its templates in `templates/emberborn/`, its text in `lang/en-emberborn.json`, and its compendiums are in the **Pentra Emberborn** folder.

This page was the Emberborn module's README; page numbers refer to the Emberborn v0.4 book. The settlement phase isn't in the v0.15 book, but is kept here. Since core v0.15, Heavy Weapons, Locks & Traps and Shooting aren’t Emberborn skills, the prehistoric Human picks its attribute boost, and Large Game hide clothing is AR 1.

## The Clan window

Open it from the **Clan** button at the top of the Actors sidebar, or **Open the Clan** on a character's Downtime tab. Everyone sees the same clan. The GM runs the clock and edits the numbers; players take duties and roll for their own heroes. A player's result is applied by the GM's client, so a GM must be connected.

The **heroes** are every player-owned character. They take duties, and they eat.

### Wilderness Clock (pp. 4–6)

| Step | How it works |
| --- | --- |
| **1. Dawn** | GM button. Starts a new day: rolls the weather (d12), keeps a carried flame alive, and rolls the **Clan Condition** usage die with the weather's penalty (2 or lower drops it a size; at 0 the clan is lost). Resets duties, Travel Points and camp. |
| **2. Duties** | Each hero picks one duty and rolls it from their row: Forage (+2 food), Hunt Small Game (+4), Hunt Large Game (+8), Gather Materials (+3 Timber), Gather Medicine (restocks your Trauma Kits), Scout, Prepare Camp, Tend Injured (uses your Trauma Kit), Inspire Clan (pick the skill), and Work on a Project once one is under way. Difficulty is preset, the weather's hunting penalty is applied, and a scouted tile gives advantage. Tend Injured and Inspire Clan roll the Clan Condition and raise it on its top two faces. |
| **3. Travel** | GM picks the terrain of the hex the clan moves into: its cost plus the weather's comes off the day's 4 Travel Points. Moving after a successful Scout gives advantage on everything in the new tile. Moving clears the tile's discoveries. |
| **4. Discovery** | Once a day, any hero rolls Survival: Routine on the first day in a tile, one step harder each day after. Tick **Exceptional discovery here** when the clan is in one of your exceptional spots: the first success finds it, and you reveal it. Otherwise a success rolls the minor-discovery d12 and applies it (food, defensible area, predator area, or Herbs restocking every Trauma Kit). |
| **5. Establish Camp** | GM button. The clan eats 1 Food Unit per 5 clan members plus 1 per 5 heroes; leftovers roll the d6 spoilage die (1–2 loses 2). A shortfall is reported. |
| **6. Nightfall** | GM button. The night die (d12, dropping a size each quiet night) against 1–4: −2 in a defensible area, −2 with fire (minimum 1), +2 in a predator area. An encounter resets it to d12 and rolls a d6: a lost clan member (any hero can search: Stressed Survival, failure loses them), infested food (−2), or night creatures. |

**Night raids (p. 6):** build the combat as usual, then **Start a night raid**. At the end of each round the raid die (d12) is rolled against 1 to the hostile creatures still standing; at 0 a clan member is carried off. **End the raid** with every hostile dead and the clan eats them: +1 Food Unit each. During a raid, heroes' attacks get advantage from a prepared camp, and +2 from Defense Barricades at the settlement.

### Fire (p. 6)

Tick **Eternal flame found** when the clan finds it. Two research projects open up: **Carry Fire** (d4: a flame that must be tended) and **Make Fire** (d12: fire anywhere). With a carried flame, Dawn rolls d12 in clear skies, d10 in light rain or snow, d6 in heavy, and it goes out on 1–2. Tick **Carried flame burning** when they relight it at the eternal flame. Fire lowers the Nightfall range.

### Settlement (pp. 7–8)

On the **Settlement & Projects** tab the GM can **Settle here**. The tab shows each terrain's Water, Fertility, Game, Timber, Stone and Security. The founding projects open up: Communal Pyre (3 Timber, d6), Lean-to Shelter (4 Timber, d8, houses 2, research once and build as many as needed) and Totem Pillar (3 Timber, d6). With a pyre, a totem and room for every clan member, **Begin the Settlement Clock**.

Projects use the core's project rules: a Research check (research phase) or a Crafting check (building), and on a success the progress die is rolled toward the project's die. Research-only projects (fire, tools, materials) are learned when the research finishes. Requirements (Stone Hammer before the other tools, Wood Logs before Barricades, and so on) are enforced. Timber is spent when building starts.

### Settlement Clock (pp. 7–8)

Each hero picks the week's work: **Feed the People** (Routine/Stressed/Challenging Survival for 28/56/112 food, crew 5), **Bolster the Guards** (advantage in combat this week, crew 5) or **Direct a Project** (crew of half the project's die). The window shows the crew in use against the clan's members. **End the week**: fields and Feed the People bring in food (several of each planting can be built; Brick Ovens add 6 per Wheat field; a Mill doubles it all), the clan eats seven days' food (1 Food Unit a day per 5 clan members, plus the heroes'), and leftovers may spoil (not with a Granary). During the month the food store can go into debt (negative), so the clan can go hungry for a week or two while the heroes research and catch up. At the end of every fourth turn (a month), each Food Unit still owed is a member who leaves (and the debt is cleared). If the store isn't in debt, each 2 Food Units draw a new member, who eats those 2, as long as there's empty housing (Lean-to 2, Housing 4). The window previews both before the month ends. **Explore** sends the heroes on a 7-day expedition back on the Wilderness Clock, feeding only themselves; **Return to the settlement** ends it.

## Also changed

| Rule | In Foundry |
| --- | --- |
| **Skill restrictions** (p. 2) | Driving, Piloting, Electronics, Hacking, Academics, Science and Streetwise are removed from every sheet. Anything driven on land or flown uses Riding. |
| **Gear** (p. 3) | Emberborn's gear is the only gear: the core's armor, weapon, field kit, vehicle and vehicle-mod compendiums are hidden from the sidebar in an Emberborn world. Compendiums: Hide Clothing (Small Game, Large Game); Bone Club, Bone Knife, Bone Spear, Flint Axe, Flint Knife, Flint Spear, Stone Hammer; Climbing, Reloading, Performance, Survival, Technical and Trauma Kits. The flint and stone weapons say which tool research they need. |
| **Power and Drain Die** | Core rules since core 0.6.0 (core rules v0.12): every character has the Power attribute and a Drain Die, even though Emberborn itself has no Power skills or powers. |
| **Downtime** | No lifestyles, no clinic and no Work a Gig. A Clan panel at the top of the Downtime tab shows the clan and the hero's duty. |

## Rules interpretations

These are places where the rulebook is ambiguous or silent. Each one is easy to change in `scripts/config.js` or `scripts/clan.js`.

- **Food for the heroes**: 1 Food Unit per 5 heroes, counted separately from the clan (4 heroes eat 1, matching the book's example).
- **Going hungry in the wilderness**: the book doesn't say what happens when food runs short on the Wilderness Clock. The camp card reports the shortfall and leaves the consequence to the GM.
- **Surplus** is the food still in store at the end of the month, after that week's meal and spoilage.
- **Food debt**: a week's shortfall is carried as a negative store and settled at the end of the month, which is how the book's monthly losses give the clan room to catch up.
- **Brick Ovens** add 6 Food Units for each Wheat field (one set of ovens is enough).
- **Heroes** eat alongside the clan in the settlement: 1 Food Unit a day per 5 heroes.
- **Night die**: it never drops below a d4.
- **Discovery after Challenging**: the fourth day in a tile is Advanced, and so on up the core's difficulty ladder.
- **Fire tonight**: a carried flame that's burning, firemaking, or the Communal Pyre while at the settlement.
- **Lean-to and Housing, plantings**: researched once, then each one built is its own construction project. Lean-tos cost 4 Timber each.
- **Crews** are only counted in the Settlement Clock. The founding projects need no crew.
- **Guards** bolstered for the week give the heroes advantage in any combat that week.
- **Flint and stone weapons** aren't blocked in Foundry: the item text says which research they need.
- **Gear prices** stay in Resource Die costs, as in the book. Selling and buying with the Resource Die still work.

Confirmed with the author: only Tend Injured and Inspire Clan raise the Clan Condition, and Emberborn's gear replaces the core gear entirely.
