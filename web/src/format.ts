const DECIMALS = 6n;
const UNIT = 10n ** DECIMALS;

/** Formats base units (6 decimals) as a human amount, e.g. 1234500000n -> "1,234.5". */
export function formatAmount(base: bigint, maxFraction = 2): string {
  const neg = base < 0n;
  const v = neg ? -base : base;
  const whole = (v / UNIT).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  let frac = (v % UNIT).toString().padStart(Number(DECIMALS), "0").slice(0, maxFraction).replace(/0+$/, "");
  if (frac === "" && v % UNIT !== 0n && v < UNIT) {
    // Tiny non-zero amounts would otherwise print as "0".
    frac = (v % UNIT).toString().padStart(Number(DECIMALS), "0").replace(/0+$/, "");
  }
  return `${neg ? "-" : ""}${whole}${frac ? "." + frac : ""}`;
}

/** Compact form for big numbers: 1_500_000 tokens -> "1.5M". */
export function formatCompact(base: bigint): string {
  const tokens = Number(base / UNIT);
  if (tokens < 10_000) return formatAmount(base, 2);
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(tokens);
}

export function percent(part: bigint, total: bigint): number {
  if (total === 0n) return 0;
  return Number((part * 10_000n) / total) / 100;
}

export function shortAddr(a: string): string {
  return a.length > 14 ? `${a.slice(0, 7)}…${a.slice(-5)}` : a;
}

/** Rough wall-clock duration for a number of blocks. */
export function blocksToTime(blocks: number, blockSeconds: number): string {
  const s = Math.max(0, Math.round(blocks * blockSeconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}
