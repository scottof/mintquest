import { describe, expect, it } from "vitest";
import { PENDING_WINDOW_MS, clearPendingLaunch, isPendingLaunch, markPendingLaunch } from "./pendingLaunch";

function memStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("pendingLaunch", () => {
  it("is pending only for the launched symbol within the window", () => {
    const s = memStore();
    markPendingLaunch("ALE", 1_000, s);
    expect(isPendingLaunch("ALE", 1_000, s)).toBe(true);
    expect(isPendingLaunch("ALE", 1_000 + PENDING_WINDOW_MS - 1, s)).toBe(true);
    expect(isPendingLaunch("ALE", 1_000 + PENDING_WINDOW_MS, s)).toBe(false);
    expect(isPendingLaunch("MEAD", 1_000, s)).toBe(false);
  });

  it("clears only the matching symbol", () => {
    const s = memStore();
    markPendingLaunch("ALE", 1_000, s);
    clearPendingLaunch("MEAD", s);
    expect(isPendingLaunch("ALE", 1_000, s)).toBe(true);
    clearPendingLaunch("ALE", s);
    expect(isPendingLaunch("ALE", 1_000, s)).toBe(false);
  });

  it("ignores missing storage and bad data", () => {
    expect(isPendingLaunch("ALE", 0, null)).toBe(false);
    const s = memStore();
    s.setItem("mintquest:pending-launch", "{not json");
    expect(isPendingLaunch("ALE", 0, s)).toBe(false);
  });
});
