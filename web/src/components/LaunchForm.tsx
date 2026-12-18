import { useMemo, useState, type FormEvent } from "react";
import { callRealm } from "../gno/wallet";
import { markPendingLaunch } from "../pendingLaunch";
import { useWallet } from "../wallet-context";

const presets = {
  casual: { label: "Casual", size: 3, depth: 12, hint: "3×3, a few seconds" },
  tavern: { label: "Tavern", size: 3, depth: 24, hint: "3×3, a real think" },
  legend: { label: "Legend", size: 4, depth: 40, hint: "4×4, for puzzlers" },
} as const;
type Preset = keyof typeof presets;

export function LaunchForm() {
  const { account, connect, connecting, installed } = useWallet();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [supply, setSupply] = useState("1000000");
  const [reward, setReward] = useState("100");
  const [shareBps, setShareBps] = useState("0");
  const [preset, setPreset] = useState<Preset>("tavern");
  const [cooldown, setCooldown] = useState("10");
  const [cap, setCap] = useState("10000");
  const [delay, setDelay] = useState("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(() => {
    const s = Number(supply) || 0;
    const r = Number(reward) || 0;
    const share = Math.floor((s * (Number(shareBps) || 0)) / 10_000);
    const solves = r > 0 ? Math.ceil((s - share) / r) : 0;
    const minWallets = Number(cap) > 0 ? Math.ceil((s - share) / Number(cap)) : 1;
    return { share, solves, minWallets };
  }, [supply, reward, shareBps, cap]);

  const symbolOk = /^[A-Za-z0-9_-]{1,11}$/.test(symbol);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setBusy(true);
    setError(null);
    const p = presets[preset];
    try {
      await callRealm(account.address, "Launch", [
        name.trim(),
        symbol,
        supply,
        reward,
        shareBps,
        String(p.size),
        String(p.depth),
        cooldown,
        cap,
        delay,
      ]);
      markPendingLaunch(symbol);
      window.location.hash = `#/t/${encodeURIComponent(symbol)}`;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="launch-page">
      <a className="back" href="#/">
        ← All launches
      </a>
      <h1>Launch a token</h1>
      <p className="lede">
        One transaction. After that the rules are frozen and nobody, you included, can mint without solving.
      </p>

      <form className="card form" onSubmit={(e) => void submit(e)}>
        <div className="row">
          <Field label="Name" hint="Shown everywhere, up to 64 characters">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={64} required placeholder="Tavern Coin" />
          </Field>
          <Field label="Symbol" hint="1-11 letters, digits, _ or -">
            <input
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              maxLength={11}
              required
              placeholder="TAVERN"
              aria-invalid={symbol !== "" && !symbolOk}
            />
          </Field>
        </div>

        <div className="row">
          <Field label="Max supply" hint="Whole tokens, 6 decimals">
            <input type="number" min={1} value={supply} onChange={(e) => setSupply(e.target.value)} required />
          </Field>
          <Field label="Reward per solve" hint="Tokens minted per solved puzzle">
            <input type="number" min={1} value={reward} onChange={(e) => setReward(e.target.value)} required />
          </Field>
        </div>

        <fieldset className="presets">
          <legend>Puzzle difficulty</legend>
          {(Object.keys(presets) as Preset[]).map((k) => (
            <label key={k} className={`preset${preset === k ? " is-on" : ""}`}>
              <input type="radio" name="preset" checked={preset === k} onChange={() => setPreset(k)} />
              <strong>{presets[k].label}</strong>
              <span>{presets[k].hint}</span>
            </label>
          ))}
        </fieldset>

        <div className="row three">
          <Field label="Cooldown" hint="Blocks between solves (~3.5s each)">
            <input type="number" min={0} max={100000} value={cooldown} onChange={(e) => setCooldown(e.target.value)} />
          </Field>
          <Field label="Cap per wallet" hint="0 = no cap">
            <input type="number" min={0} value={cap} onChange={(e) => setCap(e.target.value)} />
          </Field>
          <Field label="Creator share" hint="Basis points, max 1000 (10%)">
            <input type="number" min={0} max={1000} value={shareBps} onChange={(e) => setShareBps(e.target.value)} />
          </Field>
        </div>
        <Field label="Start delay" hint="Blocks before minting opens, so people can see it coming">
          <input type="number" min={0} max={20000} value={delay} onChange={(e) => setDelay(e.target.value)} />
        </Field>

        <div className="summary">
          <span>
            <strong>{summary.solves.toLocaleString()}</strong> solves to mint out
          </span>
          <span>
            at least <strong>{summary.minWallets.toLocaleString()}</strong> wallets
          </span>
          <span>
            creator gets <strong>{summary.share.toLocaleString()}</strong>
          </span>
        </div>

        {error && <p className="error">{error}</p>}
        {account ? (
          <button className="btn btn-primary btn-lg" disabled={busy || !symbolOk || !name.trim()}>
            {busy ? "Confirm in Adena…" : `Launch $${symbol || "TOKEN"}`}
          </button>
        ) : installed ? (
          <button type="button" className="btn btn-primary btn-lg" onClick={() => void connect()} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Adena to launch"}
          </button>
        ) : (
          <a className="btn btn-primary btn-lg" href="https://adena.app" target="_blank" rel="noreferrer">
            Install Adena to launch
          </a>
        )}
      </form>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      <span className="field-hint">{hint}</span>
    </label>
  );
}
