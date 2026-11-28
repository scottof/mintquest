import { describe, expect, it } from "vitest";
import { blocksToTime, formatAmount, formatCompact, percent } from "./format";

describe("format", () => {
  it("formats 6-decimal amounts", () => {
    expect(formatAmount(0n)).toBe("0");
    expect(formatAmount(1_234_500_000n)).toBe("1,234.5");
    expect(formatAmount(1n)).toBe("0.000001");
    expect(formatAmount(1_000_000_000_000_000_000n)).toBe("1,000,000,000,000");
  });

  it("formats compact amounts", () => {
    expect(formatCompact(1_500_000n * 1_000_000n)).toBe("1.5M");
    expect(formatCompact(250n * 1_000_000n)).toBe("250");
  });

  it("computes percentages with two decimals", () => {
    expect(percent(125n, 1000n)).toBe(12.5);
    expect(percent(1n, 0n)).toBe(0);
  });

  it("estimates durations", () => {
    expect(blocksToTime(10, 3.5)).toBe("35s");
    expect(blocksToTime(100, 3.5)).toBe("5m 50s");
  });
});
