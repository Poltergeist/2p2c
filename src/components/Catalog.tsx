import { useState, type ReactNode } from "react";
import {
  FLAVOR_LABEL,
  FLAVORS,
  TAG_LABEL,
  TAGS,
  filterFoods,
  groupByBlockType,
  type FilterableFood,
  type Flavor,
  type Tag,
} from "../domain/catalog";
import { BLOCK_TYPES, type BlockType } from "../domain/meal";
import { STORAGE_LABEL, blockTypeDescription } from "../domain/labels";
import { BLOCK_BG } from "../lib/block-classes";
import FoodRow, { type DisplayFood } from "./FoodRow";

export type CatalogItem = DisplayFood & FilterableFood & { id: string };

const toggle = <T,>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm ${
        pressed ? "border-ink bg-ink text-surface" : "border-line bg-raised"
      }`}
    >
      {children}
    </button>
  );
}

/** The Catalog: all Foods grouped by Block type, with filter chips and search. */
export default function Catalog({ foods }: { foods: CatalogItem[] }) {
  const [blockTypes, setBlockTypes] = useState<BlockType[]>([]);
  const [flavors, setFlavors] = useState<Flavor[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [pantry, setPantry] = useState(false);
  const [query, setQuery] = useState("");

  const groups = groupByBlockType(
    filterFoods(foods, { blockTypes, flavors, tags, pantry, query }),
  );
  const active =
    blockTypes.length + flavors.length + tags.length > 0 ||
    pantry ||
    query !== "";
  const reset = () => {
    setBlockTypes([]);
    setFlavors([]);
    setTags([]);
    setPantry(false);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <input
          type="search"
          aria-label="Suche"
          placeholder="Suche nach Name, z. B. Pute"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="border-line bg-raised min-h-11 rounded-xl border px-4"
        />
        <div
          role="group"
          aria-label="Block-Typ"
          className="flex flex-wrap gap-2"
        >
          {BLOCK_TYPES.map((block) => (
            <Chip
              key={block}
              pressed={blockTypes.includes(block)}
              onClick={() => setBlockTypes(toggle(blockTypes, block))}
            >
              <span
                className={`${BLOCK_BG[block]} inline-block size-2.5 rounded-full`}
                aria-hidden="true"
              />
              {block}
            </Chip>
          ))}
        </div>
        <div
          role="group"
          aria-label="Geschmack"
          className="flex flex-wrap gap-2"
        >
          {FLAVORS.map((flavor) => (
            <Chip
              key={flavor}
              pressed={flavors.includes(flavor)}
              onClick={() => setFlavors(toggle(flavors, flavor))}
            >
              {FLAVOR_LABEL[flavor]}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Tags" className="flex flex-wrap gap-2">
          {TAGS.map((tag) => (
            <Chip
              key={tag}
              pressed={tags.includes(tag)}
              onClick={() => setTags(toggle(tags, tag))}
            >
              {TAG_LABEL[tag]}
            </Chip>
          ))}
        </div>
        <div className="flex">
          <Chip pressed={pantry} onClick={() => setPantry(!pantry)}>
            Vorrat
          </Chip>
        </div>
        {active && (
          <button
            type="button"
            onClick={reset}
            className="text-muted self-start text-sm underline"
          >
            Filter zurücksetzen
          </button>
        )}
      </div>

      {groups.length === 0 && (
        <p
          data-testid="catalog-empty"
          className="border-line text-muted rounded-xl border border-dashed px-4 py-6 text-center"
        >
          Keine Lebensmittel passen zu diesen Filtern.
        </p>
      )}

      {groups.map(({ block, foods }) => (
        <section
          key={block}
          aria-labelledby={`group-${block}`}
          className="flex flex-col gap-2"
        >
          <h2
            id={`group-${block}`}
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <span
              className={`${BLOCK_BG[block]} inline-block size-3 rounded-full`}
              aria-hidden="true"
            />
            {block} · {blockTypeDescription(block)}
          </h2>
          <ul className="divide-line border-line bg-raised divide-y rounded-xl border">
            {foods.map((food) => (
              <li
                key={food.id}
                data-testid="catalog-food"
                className="px-4 py-3"
              >
                <FoodRow
                  food={food}
                  extraLabel={
                    pantry && food.storage
                      ? STORAGE_LABEL[food.storage]
                      : undefined
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
