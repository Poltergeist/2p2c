/**
 * Remembered Phase (spec #1, stories 2, 6, 7). Only an explicit Phase switch
 * is persisted; a Phase arriving via URL applies while viewing but is never
 * written to storage.
 */
import { isPhase, type Phase } from "./url-state";

/** The subset of `localStorage` this module uses. */
export interface PhaseStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = "phase";

export function phasePreference(storage: PhaseStorage | undefined) {
  return {
    /** The Phase to show on load. Reads storage, never writes it. */
    initial({
      phase,
      phaseFromUrl,
    }: {
      phase: Phase;
      phaseFromUrl: boolean;
    }): Phase {
      if (phaseFromUrl) return phase;
      let stored: string | null = null;
      try {
        stored = storage?.getItem(KEY) ?? null;
      } catch {
        // Storage can throw (blocked cookies); fall back to the default.
      }
      return isPhase(stored) ? stored : phase;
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
