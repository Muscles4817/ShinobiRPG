---
paths:
  - "src/systems/cooking/**"
  - "src/game/stove.ts"
  - "src/game/pantry.ts"
  - "src/game/hunger.ts"
  - "src/game/snacks.ts"
  - "src/content/shared/kitchen.ts"
  - "src/content/shared/*Recipes.ts"
  - "src/content/shared/recipes.ts"
  - "src/content/shared/waters.ts"
  - "src/content/shared/fish.ts"
  - "src/content/shared/desert.ts"
  - "src/content/validateRecipes.ts"
  - "src/content/packs/*/recipes.ts"
  - "src/content/packs/*/kitchen.ts"
  - "src/game/views/kitchen.ts"
  - "src/game/views/stove.ts"
  - "src/game/views/cookbook.ts"
---

# Cooking, meals and hunger

**Decision 18, continued: meals** (the gear half is in `.claude/rules/combat-gear.md`).

A home-cooked recipe sets `character.meal`; its `buff` is another `ModifierSpec` in
`characterModifiers` and `spendTime` clears it when the day ends. **Cooking is a skill**
(`systems/cooking`, `GameState.cooking`): recipes are learned (three `starter`s, cookbooks at a
grocer, people's `recipes` lessons, a job's `reward.recipeId`), each has a `rank` (a cook manages
one above their grade) and a mastery from times cooked, and every dish has one role
(`docs/design/cooking-plan.md`): its buff may also make hard work cheaper (`energyCost`, read
through `hardWorkEnergy`), sleep heal more (`sleepHealing`), injuries mend sooner (`injuryNights`),
time with people count for more (`bondGain`, `warmed`) or your own job checks sharper (`checks`,
`yourCheckValue`); `health`/`chakra` come back as you eat. Dishes are cooked by hand at the stove
(`game/stove.ts`: three beats against the recipe's `method`, giving a `mealQuality` that scales the
dish through `buffAt`/`amountAt`) or as usual; `experiment` puts pantry ingredients together to
discover recipes. Ingredients are bought or gathered: `wilds` places (woods, river, shore, marsh,
mountain water, desert) are foraged (`forage`) and fished (`fish`, by spot) once a day each, drawing
from `finds` by season, hour and cooking grade (`shared/wilds.ts`, `shared/waters.ts`,
`shared/desert.ts`, fish in `shared/fish.ts`). A fish has a **family** (white, oily, freshwater,
shellfish), and a recipe slot may take any fish of one (`FamilyCount`): the cook's chosen fish
first, then the cheapest, and the dish is named for it (`game/pantry.ts`; read a recipe's
ingredients only through it). A dish cooked well brings its `provision` into the day's fights
(`CombatantSetup.provisions`, rules in `rules/provisions.ts`: fortified, steady, antidote, second
wind); never a stat. A `snack` (tea, sweets) sits beside the meal for the next stretch of the day
(`snacks.ts`). A pack's own dishes live in `packs/<id>/recipes.ts`, taught by its people and books;
travelling merchants (`Stall.visits`, `game/merchants.ts`) bring other regions' food. Hunger works
the same way: the player sees a Hunger meter (100 − satiety), and each stage (`hungerLevel`:
peckish, hungry, starving) is a `ModifierSpec` plus a fight-strength multiplier in `game/hunger.ts`;
starving also blocks hard work (`weakFromHunger`).

## Recipes

**Add an ingredient or recipe:** ingredients go in `shared/kitchen.ts` (sold at a market stall's
`ingredientIds`) or `shared/wilds.ts` (found in a `wilds` place's `finds` or a fishing spot's
`catches`; a fish needs a `length` and, unless only its own dishes take it, a `family`); recipes go
in `shared/recipes.ts` (or a pack's own list) with a `rank`, one role (don't make a bigger copy of
another dish's buff) and a way to learn it: a cookbook (`CookbookDef`, sold at a stall's
`cookbookIds`), a person's `recipes`, or a job's `reward.recipeId` (validated). **Add a meal
effect:** a field on `ModifierSpec` combined in `combine`, worded in `describeSpec`, read at one
hook in `game/`.
