# Meal Block Website – MVP Concept

Nov 24, 2026 · @Philipp Hinrichsen

## Overview

The MVP is a personal, mobile-first website for building one meal at a time from fixed food blocks, so meals fit a calorie and protein target without tracking every bite.

The underlying system: every food belongs to a block with roughly fixed numbers. A **P** block is about 25 g protein, a **C** block about 150 kcal of carbs, an **F** block about 90 kcal of fat, **V** (vegetables) is free and **S** (sauce) is capped at 100 kcal. Each meal follows a formula such as *Lunch (cut) = 2P + 2C + V + S*. Any food can be swapped for another of the same block type without changing the totals.

The site answers one question at each meal: what can I eat now that fits the formula?

## Scope

The MVP builds one meal at a time, for personal use, with no accounts and no backend.

|  | Items |
| --- | --- |
| In the MVP | Block catalog, meal builder, phase switch (Cut / Maintenance / Diet break), shareable meal links, generated print page |
| Later (needs accounts) | Week plan, synced plans across devices, shopping list |
| Later (other) | Weight tracking with the adjust-carbs hint, family mode with one meal and different plates |
| Out | Automatic meal suggestions: blocks match in numbers but not in taste, so suggestions could combine things like Magerquark and chicken breast |

## Domain model

Everything is data in the repo; every page is a view on it.

| Concept | What it is | Example |
| --- | --- | --- |
| Block | A food with portion, kcal, protein, tags and how many slots it fills (`counts`) | Chicken breast, 120 g raw = 1P |
| Formula | Slots per meal, per phase | Lunch × Cut = 2P + 2C + V + S |
| Phase | Cut, Maintenance or Diet break; switching changes formulas, not foods | Maintenance lunch = 2P + 3C + V + S |
| Composite | A product or recipe that fills several slots at once | Frosta High Protein bag = 2.5P + 2C + 1F |
| Rule | A lever on top of the formulas | Stall for 2 weeks → −1C per day |

Using `counts` instead of a single type field means fatty proteins and composites need no special cases:

```yaml
- id: chicken-breast
  name: Chicken breast
  portion: 120 g raw
  kcal: 130
  protein: 26
  counts: { P: 1 }
  flavor: savory
  tags: [family, quick]

- id: salmon
  name: Salmon
  portion: 130 g raw
  kcal: 260
  protein: 26
  counts: { P: 1, F: 1 }
  flavor: savory
```

Formulas are data as well:

```yaml
cut:
  lunch: { P: 2, C: 2, V: true, S: true }
maintenance:
  lunch: { P: 2, C: 3, V: true, S: true }
```

Each block carries a `flavor` tag (sweet, savory or neutral). In the MVP it only sorts lists and filters the catalog.

## Meal builder

The builder turns a formula into empty slots that you fill by hand, with live totals.

1. Pick the phase and meal slot, for example Cut → Lunch. The last phase is remembered.
2. The formula appears as empty slots: `P □ □ · C □ □ · V ✓ · S ○`.
3. Tap a slot to open matching blocks. Choosing a block fills a slot; choosing it again fills the next.
4. A live summary shows approximate kcal, protein and a status: fits, 1C missing, or +1F over.
5. Share or bookmark the meal as a URL.

How the rules behave:

- **Multi-slot foods** fill several slots. Salmon fills 1P and adds 1F as an extra when the formula has no F slot.
- **Composites** fill everything at once. A Frosta bag fills 2.5P + 2C + 1F and shows "½ P over".
- **Over-filling** is allowed but visible. The system builds awareness, not hard limits.
- **Totals** add up the real values of each food, not block averages. Two P of shrimp show fewer kcal than two P of cottage cheese.
- **Flavor sorting:** once a savory block is picked, savory and neutral blocks list first and sweet ones last. Nothing is hidden or picked automatically.

## Screens

Four screens, all mobile-first for use in the kitchen and the supermarket.

| Screen | Purpose |
| --- | --- |
| Builder (start page) | Pick phase and slot, fill slots, see totals and status, share the meal link |
| Catalog | Browse all blocks by type (P, C, F, V, S), flavor and tags |
| Recipes | How to cook the example meals: ingredients for 1 or 4 portions, steps, totals per portion, link to the builder |
| Print | The cheat sheet, generated from the same data; print or save as PDF from the browser |

## Architecture

A static site with all data in the repo: no backend, no database, no accounts.

| Part | Choice | Why |
| --- | --- | --- |
| Framework | Astro + Tailwind | Content collections hold the blocks; a schema validates every entry at build time, so a typo breaks the build instead of the plan |
| Interactivity | One island for the builder (Preact or React) | Everything else stays static HTML |
| State | Meal in the URL, e.g. `?phase=cut&slot=lunch&b=chicken-breast,rice,rice`; phase in localStorage | Meals become links to bookmark or share; nothing to store |
| Print | `/print` page with print CSS | Replaces the hand-made PDF; updates whenever the data does |
| Hosting | Vercel or S3 + CloudFront | Static output deploys anywhere |

## Decisions and next steps

The first build step is the data, because everything else renders from it.

| Decision | Choice |
| --- | --- |
| Audience | Personal use for now; public use would need accounts and per-user blocks |
| MVP unit | One meal at a time; the week plan waits for accounts |
| Suggestions | None; manual picks only, flavor tag sorts lists |
| Storage | Static data in the repo, meals as URLs |

- [ ] Convert the cheat sheet and later additions (milk, Harzer, shrimp, couscous, peanut butter and others) into YAML files
- [ ] Scaffold Astro with the content schema and an empty builder
- [ ] Build the builder island with live totals and status
- [ ] Add the catalog and print pages
