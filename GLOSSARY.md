# Meal Blocks

A personal system for building one meal at a time from fixed food blocks, so meals hit a calorie and protein target without tracking every bite.

## Language

### Blocks and foods

**Block type**:
One of five categories of nutrition: P (protein, ~25 g protein), C (carbs, ~150 kcal), F (fat, ~90 kcal), V (vegetables, free) and S (sauce, capped at 100 kcal).
_Avoid_: Block (on its own), macro, category

**Block**:
One unit of a block type, e.g. "1P" or "½C".
_Avoid_: Portion, serving, point

**Food**:
A catalog entry with a fixed portion, its real kcal, protein and salt, and the blocks it is worth.
_Avoid_: Block, item, ingredient

**Counts**:
The blocks a food is worth, e.g. salmon counts as 1P + 1F.
_Avoid_: Type, value

**Fatty protein**:
A food that counts as 1P + 1F, such as salmon or chicken thighs with skin.

**Sauce tier**:
How carefully a sauce must be measured: almost free, everyday (50–100 kcal) or measure (100–250+ kcal).
_Avoid_: Level, class

**Composite**:
A food that is a whole meal or most of one, either a product or a recipe, e.g. a Frosta High Protein bag = 2.5P + 2C + 1F.
_Avoid_: Combo, bundle

**Pantry**:
The foods worth always having at home: each keeps at least 3 months unopened, on the shelf or in the freezer, and works in many meals. UI label: "Vorrat".
_Avoid_: Stock, inventory, supplies

### Meals

**Meal**:
One eating occasion in the day: Breakfast, Lunch, Dinner, Snack or Flex. Flex is a kcal allowance with no formula.
_Avoid_: Meal slot, slot, occasion

**Slot**:
One empty position for a block in a formula, e.g. one of the two P □ in 2P + 2C.
_Avoid_: Field, cell

**Phase**:
The current dieting mode: Cut, Maintenance or Diet break. Switching phase changes formulas, never foods.
_Avoid_: Mode, plan, diet

**Formula**:
The required slots for one meal in one phase, e.g. Lunch × Cut = 2P + 2C + V + S.
_Avoid_: Template, recipe

**Example meal**:
A predefined, filled-in meal, from the cheat sheet or added later, that opens in the builder as a starting point.
_Avoid_: Preset, template, suggestion

**Recipe**:
How to cook an example meal: ingredients with amounts, steps and time. Several example meals can be variants of one recipe. It adds no blocks of its own; a composite of kind recipe is a single food instead. UI label: "Rezept".
_Avoid_: Instructions, dish

**Status**:
How a built meal compares with its formula: fits, missing blocks or over blocks.
_Avoid_: Score, result, validation

**Flavor**:
A food's taste category (sweet, savory or neutral), used only to order and filter lists.
_Avoid_: Taste, category

**Salt level**:
How salty a built meal is, from the summed salt of its foods without salt added while cooking: no label under 1.5 g, salty (1.5–2.5 g) or very salty (over 2.5 g). A limit, not a target: it never affects status.
_Avoid_: Salt status, salt score

### Reserved (not in the MVP)

**Rule**:
A lever applied on top of formulas, e.g. a 2-week stall leads to −1C per day.
_Avoid_: Adjustment, setting
