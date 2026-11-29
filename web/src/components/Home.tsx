import { useEffect, useState } from "react";
import { listLaunches, type Launch } from "../gno/api";
import { formatCompact, percent } from "../format";
import { applyMove, type Move } from "../puzzle/board";

export function Home() {
  const [launches, setLaunches] = useState<Launch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listLaunches()
      .then(setLaunches)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Fair launch launchpad on gno.land</p>
          <h1>
            Tokens you have to <em>play</em> for.
          </h1>
          <p className="lede">
            On MintQuest, the only way to mint is to solve a sliding puzzle. The realm generates it for your wallet and
            checks your solution on-chain. No presale, no admin mint, no owner keys.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary btn-lg" href="#/launch">
              Launch a token
            </a>
            <a className="btn btn-ghost btn-lg" href="#launches">
              Start mining
            </a>
            <a className="btn btn-ghost btn-lg" href="#/demo">
              ▶ Watch the demo
            </a>
          </div>
        </div>
        <HeroBoard />
      </section>

      <section className="how">
        <Step n={1} title="Launch" body="Pick a supply, reward per solve, puzzle difficulty, cooldown and a per-wallet cap. A creator share is optional and capped at 10%." />
        <Step n={2} title="Play" body="Each wallet gets its own puzzle, derived on-chain from the token, your address, your solve count and the block epoch. You can't share or reuse answers." />
        <Step n={3} title="Mint" body="Submit your moves. The realm replays them; if the board ends up solved, you're minted the reward. Then a cooldown starts." />
      </section>

      <section id="launches" className="launches">
        <div className="section-head">
          <h2>Live launches</h2>
          <a href="#/launch" className="link">
            + New launch
          </a>
        </div>
        {error && <p className="error">Could not load launches: {error}</p>}
        {!launches && !error && <div className="grid">{[0, 1, 2].map((i) => <div key={i} className="card skeleton" />)}</div>}
        {launches && launches.length === 0 && (
          <div className="card empty">
            <h3>No launches yet</h3>
            <p className="muted">Be the first: launching takes one transaction.</p>
            <a className="btn btn-primary" href="#/launch">
              Launch a token
            </a>
          </div>
        )}
        {launches && launches.length > 0 && (
          <div className="grid">
            {launches.map((l) => (
              <LaunchCard key={l.symbol} launch={l} />
            ))}
          </div>
        )}
      </section>

      <section className="honest card">
        <h2>Proof of play, not proof of personhood</h2>
        <p>
          A puzzle can't prove you're human, and we don't pretend it does. What MintQuest guarantees, on-chain: every
          mint costs a real solve and a wallet transaction, only direct wallet calls count (no contract loops), every
          wallet has a cooldown and a cap, and every move is public. Farming is slow, expensive and visible.
        </p>
      </section>
    </>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="step">
      <span className="step-n">{n}</span>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

export function LaunchCard({ launch: l }: { launch: Launch }) {
  const pct = percent(l.minted, l.maxSupply);
  const full = l.remaining === 0n;
  return (
    <a className="card launch-card" href={`#/t/${encodeURIComponent(l.symbol)}`}>
      <div className="launch-card-top">
        <span className="ticker">${l.symbol}</span>
        <span className={`pill ${full ? "pill-done" : "pill-live"}`}>{full ? "Minted out" : "Live"}</span>
      </div>
      <h3>{l.name}</h3>
      <div className="progress" aria-label={`${pct}% minted`}>
        <div style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <dl className="mini-stats">
        <div>
          <dt>Minted</dt>
          <dd>{pct.toFixed(pct < 10 ? 2 : 1)}%</dd>
        </div>
        <div>
          <dt>Supply</dt>
          <dd>{formatCompact(l.maxSupply)}</dd>
        </div>
        <div>
          <dt>Miners</dt>
          <dd>{l.miners}</dd>
        </div>
        <div>
          <dt>Puzzle</dt>
          <dd>
            {l.puzzleSize}×{l.puzzleSize}
          </dd>
        </div>
      </dl>
    </a>
  );
}

// A self-playing board in the hero, scrambling and unscrambling forever.
function HeroBoard() {
  const [state, setState] = useState({
    board: { size: 3, tiles: [1, 2, 3, 4, 5, 6, 7, 8, 0] },
    path: [] as Move[],
    phase: "scramble" as "scramble" | "solve",
  });

  useEffect(() => {
    const inverse: Record<Move, Move> = { U: "D", D: "U", L: "R", R: "L" };
    const t = setInterval(() => {
      setState((s) => {
        if (s.phase === "scramble") {
          if (s.path.length >= 14) return { ...s, phase: "solve" };
          const opts = (["U", "D", "L", "R"] as Move[]).filter((m) => {
            const last = s.path[s.path.length - 1];
            return applyMove(s.board, m) !== s.board && (!last || m !== inverse[last]);
          });
          const m = opts[Math.floor(Math.random() * opts.length)];
          return { ...s, board: applyMove(s.board, m), path: [...s.path, m] };
        }
        if (s.path.length === 0) return { ...s, phase: "scramble" };
        const last = s.path[s.path.length - 1];
        return { ...s, board: applyMove(s.board, inverse[last]), path: s.path.slice(0, -1) };
      });
    }, 420);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="hero-board" aria-hidden="true">
      <div className="hero-board-grid">
        {state.board.tiles.map((t, i) => (
          <div key={i} className={`hero-tile${t === 0 ? " is-gap" : ""}${t === i + 1 ? " is-home" : ""}`}>
            {t || ""}
          </div>
        ))}
      </div>
      <p className="hero-board-caption">{state.phase === "solve" ? "solving…" : "scrambling…"}</p>
    </div>
  );
}
