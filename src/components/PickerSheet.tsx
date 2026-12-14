import { useEffect, useId, useRef, useState } from "react";
import type { BlockType } from "../domain/meal";
import type { PickerFood, PickerOption } from "../domain/picker";
import { searchFoods, type SearchableFood } from "../domain/search";
import FoodRow, { type DisplayFood } from "./FoodRow";

export type SheetFood = PickerFood & DisplayFood & SearchableFood;

const accent: Record<BlockType, string> = {
  P: "bg-block-p",
  C: "bg-block-c",
  F: "bg-block-f",
  V: "bg-block-v",
  S: "bg-block-s",
};

/**
 * Bottom sheet listing Foods to pick, with search by name and alias. A native
 * modal <dialog>: dialog role, focus kept inside, Escape closes, focus returns
 * to the opener. Stays open after a pick so two portions are two taps.
 */
export default function PickerSheet<T extends SheetFood>({
  title,
  options,
  pickedCount,
  onPick,
  onClose,
}: {
  title: string;
  /** Already ordered; the sheet only filters by the search. */
  options: readonly PickerOption<T>[];
  /** How often each Food id is picked, shown as a badge. */
  pickedCount: ReadonlyMap<string, number>;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const matches = new Set(
    searchFoods(
      options.map((o) => o.food),
      query,
    ),
  );
  const shown = options.filter((o) => matches.has(o.food));

  return (
    <dialog
      ref={ref}
      aria-labelledby={headingId}
      data-testid="picker"
      onClose={onClose}
      onClick={(e) => {
        // A tap on the backdrop (outside the sheet's box) closes it.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="bg-surface text-ink border-line backdrop:bg-black/50 fixed inset-x-0 top-auto bottom-0 m-0 mx-auto max-h-[85dvh] w-full max-w-xl flex-col rounded-t-2xl border p-0 open:flex"
    >
      <div className="flex flex-col gap-3 p-4 pb-2">
        <div className="flex items-center justify-between gap-3">
          <h2 id={headingId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="border-line bg-raised min-h-11 rounded-full border px-4 font-medium"
          >
            Fertig
          </button>
        </div>
        <input
          type="search"
          aria-label="Suche"
          placeholder="Suchen …"
          data-testid="picker-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="border-line bg-raised min-h-11 rounded-lg border px-3"
        />
      </div>
      <ul className="divide-line flex-1 divide-y overflow-y-auto overscroll-contain px-4 pb-4">
        {shown.map(({ food, fills }) => {
          const count = pickedCount.get(food.id) ?? 0;
          return (
            <li key={food.id}>
              <button
                type="button"
                onClick={() => onPick(food.id)}
                aria-label={`${food.name} hinzufügen`}
                data-testid="picker-food"
                className="flex min-h-14 w-full items-center gap-3 py-3 text-left"
              >
                <span
                  className={`${accent[fills ?? mainBlock(food)]} inline-block h-10 w-1.5 shrink-0 rounded-full`}
                  aria-hidden="true"
                />
                <span className="flex-1">
                  <FoodRow food={food} nameAs="span" />
                  {fills === "F" && (
                    <span className="text-muted text-sm">
                      füllt F (zählt nicht als S)
                    </span>
                  )}
                </span>
                {count > 0 && (
                  <span className="bg-ink text-surface rounded-full px-2 text-sm font-semibold">
                    {count}×
                  </span>
                )}
                <span className="text-2xl leading-none" aria-hidden="true">
                  +
                </span>
              </button>
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="text-muted py-6 text-center">
            Keine Lebensmittel gefunden.
          </li>
        )}
      </ul>
    </dialog>
  );
}

const BLOCK_ORDER: BlockType[] = ["P", "C", "F", "V", "S"];
const mainBlock = (food: PickerFood): BlockType =>
  BLOCK_ORDER.find((b) => food.counts[b]) ?? "P";
