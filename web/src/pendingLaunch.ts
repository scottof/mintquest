// After a Launch tx the wallet can return before the RPC node we read from has the
// new token, so the token page treats "not found" as "still confirming" for a while.

export const PENDING_WINDOW_MS = 60_000;
const KEY = "mintquest:pending-launch";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function store(): Store | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function markPendingLaunch(symbol: string, now = Date.now(), s: Store | null = store()) {
  s?.setItem(KEY, JSON.stringify({ symbol, at: now }));
}

export function isPendingLaunch(symbol: string, now = Date.now(), s: Store | null = store()): boolean {
  const raw = s?.getItem(KEY);
  if (!raw) return false;
  try {
    const { symbol: sym, at } = JSON.parse(raw) as { symbol?: unknown; at?: unknown };
    return sym === symbol && typeof at === "number" && now - at >= 0 && now - at < PENDING_WINDOW_MS;
  } catch {
    return false;
  }
}

export function clearPendingLaunch(symbol: string, s: Store | null = store()) {
  const raw = s?.getItem(KEY);
  if (raw && raw.includes(JSON.stringify(symbol))) s?.removeItem(KEY);
}
