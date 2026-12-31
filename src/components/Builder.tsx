import { useEffect, useState } from "react";
import { withBase } from "../lib/url";
import ExampleMeals, { type ExampleMeal } from "./ExampleMeals";
import PickerSheet, { type SheetFood } from "./PickerSheet";
import { pickerOptions, type PickerOption } from "../domain/picker";
import { phasePreference } from "../domain/phase-preference";
import {
  DEFAULT_MEAL,
  DEFAULT_PHASE,
  MEALS,
  PHASES,
  decode,
  encode,
  type Meal,
  type MealState,
  type Phase,
} from "../domain/url-state";
import {
  SAUCE_CAP_KCAL,
  evaluate,
  saltLevel,
  type BlockType,
  type CountedBlockType,
  type MealFood,
  type SlotState,
} from "../domain/meal";
import { formulaFor, type FormulaTable } from "../domain/formulas";
import { formatNumber, formatStatus } from "../domain/format";
import {
  BLOCK_TYPE_LABEL,
  MEAL_LABEL,
  PHASE_LABEL,
  SALT_LEVEL_LABEL,
} from "../domain/labels";
import { BLOCK_BG, BLOCK_BORDER } from "../lib/block-classes";

export interface BuilderFood extends MealFood, SheetFood {
  formerIds?: string[];
}

interface Props {
  foods: BuilderFood[];
  formulas: FormulaTable;
  examples?: readonly ExampleMeal[];
}

const shareUrl = (state: MealState) =>
  new URL(withBase(`?${encode(state)}`), window.location.origin).href;

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Reads the Meal from the URL; without a Phase in the URL, the remembered Phase applies. */
function initialMeal(foods: BuilderFood[]) {
  const decoded = decode(new URLSearchParams(window.location.search), foods);
  return {
    phase: phasePreference(storage()).initial(decoded),
    phaseFromUrl: decoded.phaseFromUrl,
    meal: decoded.meal,
    foodIds: decoded.foodIds,
    unknownIds: decoded.unknownIds,
  };
}

/** A partly filled Slot: left half in the Block colour. */
const halfFill: Record<CountedBlockType, string> = {
  P: "bg-linear-to-r from-block-p from-50% to-transparent to-50%",
  C: "bg-linear-to-r from-block-c from-50% to-transparent to-50%",
  F: "bg-linear-to-r from-block-f from-50% to-transparent to-50%",
};

/** A row of toggle buttons; the current option is aria-pressed. */
function Switch<T extends string>({
  label,
  options,
  labels,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="border-line bg-raised flex rounded-full border p-1"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="aria-pressed:bg-ink aria-pressed:text-surface min-h-11 flex-1 rounded-full px-2 text-sm font-medium"
        >
          {labels[option]}
        </button>
      ))}
    </div>
  );
}

function Slot({ block, state }: { block: CountedBlockType; state: SlotState }) {
  const base = "inline-block size-8 rounded-md border-2";
  const cls =
    state === "filled"
      ? `${BLOCK_BG[block]} ${BLOCK_BORDER[block]}`
      : state === "partial"
        ? `${BLOCK_BORDER[block]} ${halfFill[block]}`
        : state === "over"
          ? `${BLOCK_BG[block]} border-warn opacity-60`
          : state === "required-empty"
            ? BLOCK_BORDER[block]
            : `${BLOCK_BORDER[block]} border-dashed opacity-60`;
  return (
    <span className={`${base} ${cls}`} data-slot={state} aria-hidden="true" />
  );
}

export default function Builder({ foods, formulas, examples = [] }: Props) {
  // Server render shows the default Meal; the URL is read after hydration.
  const [phase, setPhase] = useState<Phase>(DEFAULT_PHASE);
  /** The shown Phase came from the URL: it applies to this Meal only. */
  const [phaseFromUrl, setPhaseFromUrl] = useState(false);
  const [meal, setMeal] = useState<Meal>(DEFAULT_MEAL);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [unknownIds, setUnknownIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  /** The open picker: its title and options, ordered once when opened so rows don't jump while picking. */
  const [sheet, setSheet] = useState<{
    title: string;
    options: PickerOption<BuilderFood>[];
  } | null>(null);

  // Sync from the URL once after hydration; reading it during render would
  // mismatch the server-rendered default Meal.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const initial = initialMeal(foods);
    setPhase(initial.phase);
    setPhaseFromUrl(initial.phaseFromUrl);
    setMeal(initial.meal);
    setPicked(initial.foodIds);
    setUnknownIds(initial.unknownIds);
    setLoaded(true);
  }, [foods]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!loaded) return;
    window.history.replaceState(
      window.history.state,
      "",
      withBase(`?${encode({ phase, meal, foodIds: picked })}`),
    );
  }, [loaded, phase, meal, picked]);

  const formula = formulaFor(formulas, phase, meal);
  const byId = new Map(foods.map((f) => [f.id, f]));
  const pickedFoods = picked.flatMap((id) => byId.get(id) ?? []);
  const { totals, status, slots } = evaluate(formula, pickedFoods);
  const level = saltLevel(totals.salt);

  /** An explicit Phase switch: the only place the Phase is remembered. */
  const switchPhase = (next: Phase) => {
    setPhase(next);
    setPhaseFromUrl(false);
    phasePreference(storage()).remember(next);
  };

  /** A Meal switch drops a Phase that came from the URL (story 6). */
  const switchMeal = (next: Meal) => {
    setMeal(next);
    setPhase(
      phasePreference(storage()).afterMealSwitch({ phase, phaseFromUrl }),
    );
    setPhaseFromUrl(false);
  };

  const add = (id: string) => setPicked((p) => [...p, id]);
  const openPicker = (block: BlockType | null) =>
    setSheet({
      title: block
        ? `${block} · ${BLOCK_TYPE_LABEL[block]} wählen`
        : "Lebensmittel hinzufügen",
      options: pickerOptions(foods, pickedFoods, block),
    });
  const pickedCount = new Map<string, number>();
  for (const id of picked) pickedCount.set(id, (pickedCount.get(id) ?? 0) + 1);
  const removeAt = (index: number) =>
    setPicked((p) => p.filter((_, i) => i !== index));

  const share = async () => {
    const url = shareUrl({ phase, meal, foodIds: picked });
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${PHASE_LABEL[phase]} · ${MEAL_LABEL[meal]}`,
          url,
        });
      } catch {
        // Dismissing the share sheet is not an error.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareNotice("Link kopiert");
    } catch {
      setShareNotice(`Kopieren nicht möglich: ${url}`);
    }
  };

  useEffect(() => {
    if (!shareNotice) return;
    const timer = window.setTimeout(() => setShareNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [shareNotice]);

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="formula-heading"
        className="flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-3">
          <h1 id="formula-heading" className="text-xl font-semibold">
            {PHASE_LABEL[phase]} · {MEAL_LABEL[meal]}
          </h1>
          <button
            type="button"
            onClick={share}
            className="border-line bg-raised min-h-11 rounded-full border px-4 font-medium"
          >
            Teilen
          </button>
        </div>
        <Switch
          label="Phase"
          options={PHASES}
          labels={PHASE_LABEL}
          value={phase}
          onChange={switchPhase}
        />
        <Switch
          label="Mahlzeit"
          options={MEALS}
          labels={MEAL_LABEL}
          value={meal}
          onChange={switchMeal}
        />
        {shareNotice && (
          <p role="status" className="text-muted text-sm break-all">
            {shareNotice}
          </p>
        )}
        {unknownIds.length > 0 && (
          <p
            role="alert"
            data-testid="unknown-notice"
            className="border-warn text-warn rounded-lg border px-3 py-2 text-sm"
          >
            {unknownIds.length === 1
              ? "Ein Lebensmittel aus dem Link ist unbekannt und wurde übersprungen: "
              : `${unknownIds.length} Lebensmittel aus dem Link sind unbekannt und wurden übersprungen: `}
            {unknownIds.join(", ")}
          </p>
        )}
        {/* Counted Slots on one row, the V and S flags on their own row below. */}
        <div className="flex flex-col gap-1" data-testid="slots">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {slots.counted.map(({ block, slots: states }) => (
              <button
                key={block}
                type="button"
                onClick={() => openPicker(block)}
                aria-label={`${block} wählen`}
                data-testid={`slot-${block.toLowerCase()}`}
                className="-mx-1.5 flex min-h-11 items-center gap-1.5 rounded-lg px-1.5"
              >
                <span className="w-5 font-bold">{block}</span>
                {states.map((state, i) => (
                  <Slot key={i} block={block} state={state} />
                ))}
              </button>
            ))}
          </div>
          {(slots.V || slots.S) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {slots.V && (
                <button
                  type="button"
                  onClick={() => openPicker("V")}
                  className="-mx-1.5 flex min-h-11 items-center gap-1.5 rounded-lg px-1.5"
                  data-testid="slot-v"
                >
                  <span
                    className={`${slots.V.present ? BLOCK_BG.V : ""} border-block-v inline-block size-3 rounded-full border-2 ${slots.V.flag === "allowed" ? "border-dashed" : ""}`}
                    aria-hidden="true"
                  />
                  {slots.V.flag === "allowed" ? "(V) frei, optional" : "V frei"}
                  {slots.V.present && " ✓"}
                </button>
              )}
              {slots.S && (
                <button
                  type="button"
                  onClick={() => openPicker("S")}
                  className="-mx-1.5 flex min-h-11 items-center gap-1.5 rounded-lg px-1.5"
                  data-testid="slot-s"
                >
                  <span
                    className={`${slots.S.kcal > 0 ? BLOCK_BG.S : ""} border-block-s inline-block size-3 rounded-full border-2`}
                    aria-hidden="true"
                  />
                  S {formatNumber(slots.S.kcal)} / {SAUCE_CAP_KCAL} kcal
                </button>
              )}
            </div>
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
        <p data-testid="salt" className="text-muted text-sm">
          ≈ {formatNumber(totals.salt)} g Salz (ohne Zusalzen)
          {level && (
            <>
              {" · "}
              <strong className="text-ink font-semibold">
                {SALT_LEVEL_LABEL[level]}
              </strong>
            </>
          )}
        </p>
        <p
          data-testid="status"
          role="status"
          className={
            status.fits ? "text-fits font-semibold" : "text-warn font-semibold"
          }
        >
          {formatStatus(status)}
        </p>
      </section>

      {picked.length === 0 && (
        <ExampleMeals examples={examples.filter((e) => e.meal === meal)} />
      )}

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

      <button
        type="button"
        onClick={() => openPicker(null)}
        data-testid="add-food"
        className="bg-ink text-surface min-h-12 rounded-full px-4 font-semibold"
      >
        + Lebensmittel hinzufügen
      </button>

      {sheet && (
        <PickerSheet
          title={sheet.title}
          options={sheet.options}
          pickedCount={pickedCount}
          onPick={add}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}
