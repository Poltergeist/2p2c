/**
 * Remembered Phase (spec #1, stories 2, 6, 7). Only an explicit Phase switch
 * is persisted; a Phase arriving via URL applies only while viewing that Meal
 * and is never written to storage.
 */
import { DEFAULT_PHASE, isPhase, type Phase } from "./url-state";

/** The subset of `localStorage` this module uses. */
export interface PhaseStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The Phase on screen and whether it came from the URL. */
export interface ShownPhase {
  phase: Phase;
  phaseFromUrl: boolean;
}

const KEY = "phase";

export function phasePreference(storage: PhaseStorage | undefined) {
  /** The stored Phase, or `fallback` when none (or storage throws). */
  const remembered = (fallback: Phase): Phase => {
    let stored: string | null = null;
    try {
      stored = storage?.getItem(KEY) ?? null;
    } catch {
      // Storage can throw (blocked cookies); fall back.
    }
    return isPhase(stored) ? stored : fallback;
  };

  return {
    /** The Phase to show on load. Reads storage, never writes it. */
    initial({ phase, phaseFromUrl }: ShownPhase): Phase {
      return phaseFromUrl ? phase : remembered(phase);
    },
    /**
     * The Phase after the user switches Meal: a Phase from the URL applied
     * only to the Meal it came with, so it falls back to the remembered Phase
     * (or the default). Never writes storage.
     */
    afterMealSwitch({ phase, phaseFromUrl }: ShownPhase): Phase {
      return phaseFromUrl ? remembered(DEFAULT_PHASE) : phase;
    },
    /** Call only on an explicit user Phase switch. */
    remember(phase: Phase): void {
      try {
        storage?.setItem(KEY, phase);
      } catch {
        // Not persisting is acceptable.
      }
    },
  };
}
