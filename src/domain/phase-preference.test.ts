import { describe, expect, it } from "vitest";
import { phasePreference, type PhaseStorage } from "./phase-preference";

/** In-memory stand-in for localStorage that records every write. */
const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  const writes: [string, string][] = [];
  const storage: PhaseStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      writes.push([key, value]);
      data.set(key, value);
    },
  };
  return { storage, writes };
};

describe("phasePreference", () => {
  it("a Phase from the URL applies but is never written to storage", () => {
    const { storage, writes } = memoryStorage({ phase: "cut" });
    const preference = phasePreference(storage);

    expect(
      preference.initial({ phase: "maintenance", phaseFromUrl: true }),
    ).toBe("maintenance");
    expect(writes).toEqual([]);
    expect(preference.initial({ phase: "cut", phaseFromUrl: false })).toBe(
      "cut",
    );
  });

  it("without a URL Phase, the remembered Phase applies", () => {
    const { storage } = memoryStorage({ phase: "diet-break" });

    expect(
      phasePreference(storage).initial({ phase: "cut", phaseFromUrl: false }),
    ).toBe("diet-break");
  });

  it("an invalid or missing remembered Phase falls back to the decoded default", () => {
    expect(
      phasePreference(memoryStorage({ phase: "bulk" }).storage).initial({
        phase: "cut",
        phaseFromUrl: false,
      }),
    ).toBe("cut");
    expect(
      phasePreference(memoryStorage().storage).initial({
        phase: "cut",
        phaseFromUrl: false,
      }),
    ).toBe("cut");
  });

  it("an explicit switch is remembered for the next visit", () => {
    const { storage } = memoryStorage();
    phasePreference(storage).remember("maintenance");

    expect(
      phasePreference(storage).initial({ phase: "cut", phaseFromUrl: false }),
    ).toBe("maintenance");
  });

  it("works without storage (e.g. private mode or server render)", () => {
    const preference = phasePreference(undefined);

    expect(preference.initial({ phase: "cut", phaseFromUrl: false })).toBe(
      "cut",
    );
    expect(() => preference.remember("maintenance")).not.toThrow();
  });

  describe("afterMealSwitch", () => {
    it("a Phase from the URL falls back to the remembered Phase", () => {
      const { storage, writes } = memoryStorage({ phase: "maintenance" });

      expect(
        phasePreference(storage).afterMealSwitch({
          phase: "diet-break",
          phaseFromUrl: true,
        }),
      ).toBe("maintenance");
      expect(writes).toEqual([]);
    });

    it("without a remembered Phase, a URL Phase falls back to the default (Cut)", () => {
      const { storage, writes } = memoryStorage();

      expect(
        phasePreference(storage).afterMealSwitch({
          phase: "diet-break",
          phaseFromUrl: true,
        }),
      ).toBe("cut");
      expect(writes).toEqual([]);
    });

    it("a Phase not from the URL stays", () => {
      const { storage } = memoryStorage({ phase: "cut" });

      expect(
        phasePreference(storage).afterMealSwitch({
          phase: "maintenance",
          phaseFromUrl: false,
        }),
      ).toBe("maintenance");
    });
  });
});
