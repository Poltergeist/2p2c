/** Seam 2 – data integrity of the Notes shown on the Print page. */
import { describe, expect, it } from "vitest";
import { loadNotes } from "./load";
import { noteSchema } from "./schema";

const notes = loadNotes();
const ofKind = (kind: string) =>
  notes
    .filter((note) => note.data.kind === kind)
    .sort((a, b) => a.data.order - b.data.order);

describe("Note schema rejects malformed entries", () => {
  const valid = { kind: "principle", order: 1, title: "C ist der Hebel" };

  it("accepts a well-formed note", () => {
    expect(noteSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["unknown kind", { ...valid, kind: "tip" }],
    ["missing order", { kind: "principle", title: "x" }],
    ["fractional order", { ...valid, order: 1.5 }],
    ["empty title", { ...valid, title: "" }],
    ["unknown key", { ...valid, kcal: 1 }],
  ])("rejects %s", (_, note) => {
    expect(noteSchema.safeParse(note).success).toBe(false);
  });
});

describe("Notes", () => {
  it("are the five principles (UI: Regeln) from the cheat sheet, in sheet order", () => {
    expect(ofKind("principle").map((n) => n.data.title)).toEqual([
      "C ist der Hebel",
      "Fettes Protein = 1P + 1F",
      "Bratfett zählt",
      "Diet Break / Maintenance",
      "Zieltempo",
    ]);
  });

  it("are the four practical notes, in sheet order", () => {
    expect(ofKind("practical").map((n) => n.data.title)).toEqual([
      "Reis vorkochen",
      "Familie",
      "Wochencheck",
      "Salz",
    ]);
  });

  it("give the salt limits per Meal", () => {
    const salt = ofKind("practical").find((n) => n.data.title === "Salz");
    expect(salt?.body).toContain(
      "Höchstens eine sehr salzige Mahlzeit am Tag, die anderen unter 1,5 g.",
    );
  });

  it("keep the Daylicious note, which has no fixed Counts", () => {
    const [daylicious] = ofKind("daylicious");
    expect(daylicious?.body).toContain("1 g Protein / 10 kcal");
  });

  it("have a unique order per kind and a body", () => {
    for (const kind of ["principle", "practical", "daylicious"]) {
      const orders = ofKind(kind).map((n) => n.data.order);
      expect(new Set(orders).size).toBe(orders.length);
    }
    expect(notes.filter((n) => !n.body.trim())).toEqual([]);
  });
});
