---
name: add-food
description: Turn a Food addition issue or a nutrition label into a catalog Food, with the Block type derived from the label and challenged against the diet's concept.
disable-model-invocation: true
argument-hint: "<issue number | label photo>"
---

# Add a Food

You are the **gatekeeper** of the catalog. The reporter's portion and Block type guess are a hypothesis; the label decides. Every Food must make the Meal formulas easier to hit, not quietly break them.

Read first: `GLOSSARY.md` (Block sizes, Sauce tiers, Composite), `src/data/formulas.yaml` (Formulas and day totals per Phase), `src/data/notes/principle-*.md` and `practical-*.md` (the rules the catalog serves), `docs/concept.md` (Domain model).

## Steps

### 1. Read the label

Fetch the issue (`gh issue view <n> --json title,body,labels`). Download each attached image into the session scratchpad with `curl -sL -H "Authorization: token $(gh auth token)"`, downscale with `sips -Z 1400`, and read it.

Done when you have, per 100 g as sold (drained, if the label says _abgetropft_): kcal, fat, carbs, protein, salt; plus the pack size and the reporter's portion. Anything unreadable or missing: comment on the issue what is needed, add `needs-info`, stop.

### 2. Compute the energy profile

From the per-100 g values:

- kcal share of protein (×4), carbs (×4) and fat (×9).
- **P cost**: the kcal it takes to get 25 g protein (`kcal ÷ protein × 25`).

Done when both are written down; they drive every decision below.

### 3. Classify

Pick the Block type from the profile, never from the reporter's portion. Compare against the nearest existing Foods in `src/data/foods.yaml`; their counts are the calibration.

| P cost / profile | Category | Counts |
| --- | --- | --- |
| P cost ≤ ~230 kcal | P (lean) | `P: 1` (P cost: Hähnchenbrust 125, Körniger Frischkäse 200, Tofu 215) |
| P cost ~230–350 kcal | Fatty protein (principle 2) | `P: 1, F: 1`; more F only when the fat clearly exceeds that (P cost: Lachs 250, Rinderhack 20 % 340 = 1P + 1F; ganze Eier 290 = 1P + 1.5F) |
| P cost > ~350 kcal, carbs dominate | C | portion kcal ÷ 150 (Reis, Bohnen, Milch ½C) |
| P cost > ~350 kcal, fat dominates | F | portion kcal ÷ 90 (Käse, Feta, Nüsse) |
| Vegetable, ~200 g ≤ ~80 kcal | V | `V: 1` |
| Used to flavour, not as a component | S + `sauceTier` per `GLOSSARY.md` | `S: 1`; a fat-heavy sauce may be an F Food tagged `sauce` (Pesto) |
| A ready meal or recipe that already covers P and C | Composite, `kind: product` or `recipe` | sum of its parts (Frosta 2.5P + 2C + 1F) |

Round counts to steps of 0.5. Done when exactly one category is chosen and you can name the two closest existing Foods it sits beside.

### 4. Size the portion

Size the portion so it is worth one Block of its main type (≈ 25 g protein, ≈ 150 kcal C, ≈ 90 kcal F), then round to something measurable in a kitchen: whole pack, Becher, Scheibe, EL, a round gram number. A Composite keeps its pack as the portion. Compute `kcal` (rounded to 5) and `protein` (whole grams) for that portion.

Done when the portion is measurable and worth 1 Block of its main type, or is a Composite pack.

### 5. Challenge

Apply every check; each one either passes or becomes a finding:

- **Budget**: does the reporter's portion exceed what one Meal or one day allows in either Phase (`formulas.yaml` formulas and `dayTotal`)? A portion worth several days of F is a portion problem, not a Food problem.
- **Protein value**: P cost above ~230 kcal must not count as plain P; principle 2 makes the fat visible.
- **Carb lever**: principle 1 trims C when progress stalls, and protein stays fixed. A Food that hides C or F inside a "P" breaks that lever.
- **Duplicate**: an existing Food with the same alias or nearly the same numbers per gram. Prefer extending its `aliases`; add a new Food only when the portion or numbers differ enough to matter (state by how much).
- **Fit**: which Meals × Phases have a slot for it, and where it shows "over" (e.g. 1F on a Cut lunch). Say where it fits best.
- **Salt**: salt per portion, to one decimal. From 1 g the Food gets the `salty` tag automatically; over 2.5 g it makes any Meal very salty on its own (Salt level in `GLOSSARY.md`), which is a finding.
- **Composite claim**: `kind` only when it really replaces a Meal; a single ingredient that spans types is a Fatty protein or its dominant type.

Done when every check has a verdict, and the overall verdict is one of: **add as proposed**, **re-model** (different type or portion), or **already covered** (point to the Food).

### 6. Confirm

Show the user the label values, the energy profile, the entry you intend to write and the challenge findings. If the verdict differs from the reporter's portion or Block type guess, explain why in terms of the concept and wait for the user's decision. Done when the user has agreed to the entry or chosen _already covered_ (then close the issue with a comment naming the existing Food, and stop).

### 7. Write

On a branch `food/<n>-<id>`:

- Add the Food to `src/data/foods.yaml` in the section of its category, beside its closest existing Foods: new English kebab-case `id` (permanent), German `name`, search `aliases`, `portion`, `kcal`, `protein`, `salt` (g for the portion, one decimal), `saltSource` (`label` when read from the pack or product page, else `estimate`), `counts`, `flavor`, `tags`, `kind` for Composites, `sauceTier` for S Foods, `storage` (`shelf` or `freezer`) for Pantry Foods as defined in `GLOSSARY.md`. Never write the `salty` tag: it is derived from `salt`, and the schema rejects it.
- Append the id to `src/data/published-ids.json`.
- Update tests that pin Food lists (e.g. `src/domain/picker.test.ts`) only where the new Food legitimately appears.

Done when `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm build` pass.

### 8. Open the PR

Commit, push, open a PR with `Closes #<n>`, the label values, the energy profile, the counts derivation and every challenge finding.

## Worked example: Cremiger Hirtenkäse (#13)

Label per 100 g drained: 221 kcal, 17 g fat, 6 g carbs, 11 g protein, 2.5 g salt. Reporter's portion: whole Becher, 300 g.

- Profile: 69 % fat; P cost ≈ 500 kcal → not P; fat dominates → **F**, beside Feta and Käse.
- Reporter's portion = 665 kcal = 5F, against ~1F/day on Cut and ~2F/day on Maintenance → **re-model**.
- Portion for 1F: 40 g = 90 kcal, 4 g protein. Fits Cut breakfast (0–1F) and Maintenance dinner (1F); shows +1F on Cut lunch/dinner, like Feta.
- Duplicate check: Feta already aliases "Hirtenkäse", but this one is ~15 % lighter per gram and eaten in larger amounts → separate Food.
- Salt: 40 g × 2.5 g per 100 g = 1.0 g → tagged `salty` automatically.
- Result: `counts: { F: 1 }`, `salt: 1`, `saltSource: label`, `tags: []`.
