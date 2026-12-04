# Loadout: choosing what you carry into a fight

Status: noted, not started. Raised while fixing fights where people used blade arts with no
blade in hand (the combat eligibility gate, stage 1 of the combat restructure).

## Why

Gear now decides what a fighter can do, not just how hard they hit:

- a blade art needs a blade in hand, and a technique reaches only as far as the weapon held,
  unless the technique names its own reach (a leap, a flying slash), which replaces the
  weapon's rather than adding to it;
- a longer weapon (a polearm, a chain) strikes at mid;
- armour trades protection for speed, and a focus sharpens a verb or an art;
- tools (kunai, shuriken, tags, smoke) ride into a fight as `CombatantSetup.items`.

Everyone the game sets up is armed by their kit (`armedFor`, `issuedWeapon`), but the player
only has the gear chest at home (`GearLocker` on the home page): a slot list with take off and
swap. That is not enough once the weapon decides which of your techniques work and from where.

## What the page should be

A loadout page the player can reach from the Shinobi tab (and the chest at home), designed
desktop first, then arranged for the phone:

- **Slots**: weapon in hand (and an off hand or a second blade where the class allows),
  armour, focus, and the pouch of tools, each showing what is worn and the spares owned.
- **What it changes**: for the weapon in hand, which of your techniques it enables or
  rules out, and each one's reach with it (read from the same rules the fight uses:
  `reachIn`, the gate's means check), so a swap shows its cost before you make it.
- **Armour and focus**: the trade-off said in words (protection against speed, what a focus
  sharpens), never numbers in prose; numbers as chips.
- **Pouch**: tools carried and how many, against what the pouch holds.
- **Saved loadouts** (later): a named set per kind of job, picked before a mission.

## Rules to respect

- View model in `game/views/` (the UI computes no rules), actions through `dispatch`.
- Disabled choices say why ("Needs a blade in hand. Equip one first.").
- Save shape changes need a migration and a test.
- Works on a wide window and at 390px.
