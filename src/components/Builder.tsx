import { useState } from "react";
import {
  evaluate,
  type BlockType,
  type CountedBlockType,
  type Deviation,
  type Formula,
  type MealFood,
  type SlotState,
} from "../domain/meal";

export interface BuilderFood extends MealFood {
  name: string;
  portion: string;
}

interface Props {
  foods: BuilderFood[];
  formula: Formula;
  phaseLabel: string;
  mealLabel: string;
}

const BLOCK_ORDER: BlockType[] = ["P", "C", "F", "V", "S"];

const accent: Record<BlockType, string> = {
  P: "bg-block-p",
  C: "bg-block-c",
  F: "bg-block-f",
  V: "bg-block-v",
  S: "bg-block-s",
};

const border: Record<BlockType, string> = {
  P: "border-block-p",
  C: "border-block-c",
  F: "border-block-f",
  V: "border-block-v",
  S: "border-block-s",
};

const formatNumber = (n: number) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 1 });

const formatCounts = (counts: MealFood["counts"]) =>
  BLOCK_ORDER.filter((b) => counts[b])
    .map((b) => `${formatNumber(counts[b] ?? 0)}${b}`)
    .join(" + ");

const formatDeviation = ({ kind, block, amount }: Deviation) =>
  `${formatNumber(amount)} ${block} ${kind === "over" ? "zu viel" : amount > 1 ? "fehlen" : "fehlt"}`;

function Slot({ block, state }: { block: CountedBlockType; state: SlotState }) {
  const base = "inline-block size-8 rounded-md border-2";
  const cls =
    state === "filled"
      ? `${accent[block]} ${border[block]}`
      : state === "over"
        ? `${accent[block]} border-warn opacity-60`
        : state === "required-empty"
          ? border[block]
          : `${border[block]} border-dashed opacity-60`;
  return (
    <span className={`${base} ${cls}`} data-slot={state} aria-hidden="true" />
  );
}

export default function Builder({
  foods,
  formula,
  phaseLabel,
  mealLabel,
}: Props) {
  const [picked, setPicked] = useState<string[]>([]);
  const byId = new Map(foods.map((f) => [f.id, f]));
  const pickedFoods = picked.flatMap((id) => byId.get(id) ?? []);
  const { totals, status, slots } = evaluate(formula, pickedFoods);

  const add = (id: string) => setPicked((p) => [...p, id]);
  const removeAt = (index: number) =>
    setPicked((p) => p.filter((_, i) => i !== index));

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="formula-heading"
        className="flex flex-col gap-3"
      >
        <h1 id="formula-heading" className="text-xl font-semibold">
          {phaseLabel} · {mealLabel}
        </h1>
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-2"
          data-testid="slots"
        >
          {slots.counted.map(({ block, slots: states }) => (
            <div key={block} className="flex items-center gap-1.5">
              <span className="w-5 font-bold">{block}</span>
              {states.map((state, i) => (
                <Slot key={i} block={block} state={state} />
              ))}
            </div>
          ))}
          {slots.V && (
            <span className="flex items-center gap-1.5">
              <span
                className={`${accent.V} inline-block size-3 rounded-full`}
                aria-hidden="true"
              />
              V frei
            </span>
          )}
          {slots.S && (
            <span className="flex items-center gap-1.5">
              <span
                className={`${accent.S} inline-block size-3 rounded-full`}
                aria-hidden="true"
              />
              S ≤ 100 kcal
            </span>
          )}
        </div>
      </section>

      <section
        aria-label="Zusammenfassung"
        className="bg-raised border-line flex flex-col gap-2 rounded-xl border p-4"
      >
        <p className="text-lg">
          <span data-testid="kcal">≈ {formatNumber(totals.kcal)} kcal</span>
          {" · "}
          <span data-testid="protein">
            ≈ {formatNumber(totals.protein)} g Protein
          </span>
        </p>
        <p
          data-testid="status"
          role="status"
          className={
            status.fits ? "text-fits font-semibold" : "text-warn font-semibold"
          }
        >
          {status.fits
            ? "Passt"
            : status.deviations.map(formatDeviation).join(" · ")}
        </p>
      </section>

      {pickedFoods.length > 0 && (
        <section
          aria-labelledby="picked-heading"
          className="flex flex-col gap-2"
        >
          <h2
            id="picked-heading"
            className="text-muted text-sm font-semibold uppercase"
          >
            Gewählt
          </h2>
          <ul className="flex flex-wrap gap-2">
            {pickedFoods.map((food, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => removeAt(i)}
                  aria-label={`${food.name} entfernen`}
                  className="border-line bg-raised flex min-h-11 items-center gap-2 rounded-full border px-3"
                >
                  {food.name}
                  <span className="text-muted" aria-hidden="true">
                    ×
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="foods-heading" className="flex flex-col gap-2">
        <h2
          id="foods-heading"
          className="text-muted text-sm font-semibold uppercase"
        >
          Lebensmittel hinzufügen
        </h2>
        <ul className="divide-line border-line bg-raised divide-y rounded-xl border">
          {foods.map((food) => {
            const main = BLOCK_ORDER.find((b) => food.counts[b]) ?? "P";
            return (
              <li key={food.id}>
                <button
                  type="button"
                  onClick={() => add(food.id)}
                  aria-label={`${food.name} hinzufügen`}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
                >
                  <span
                    className={`${accent[main]} inline-block h-8 w-1.5 shrink-0 rounded-full`}
                    aria-hidden="true"
                  />
                  <span className="flex flex-1 flex-col">
                    <span className="font-medium">{food.name}</span>
                    <span className="text-muted text-sm">
                      {food.portion} · ≈ {formatNumber(food.kcal)} kcal ·{" "}
                      {formatCounts(food.counts)}
                    </span>
                  </span>
                  <span className="text-2xl leading-none" aria-hidden="true">
                    +
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
