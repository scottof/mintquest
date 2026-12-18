import { useCallback, useEffect, useState } from "react";
import { config, realmWebUrl } from "../config";
import { getBalance, getLaunch, getLeaderboard, getRecent, type Launch, type Miner, type SolveEntry } from "../gno/api";
import { blocksToTime, formatAmount, percent, shortAddr } from "../format";
import { clearPendingLaunch, isPendingLaunch } from "../pendingLaunch";
import { useWallet } from "../wallet-context";
import { PlayPanel } from "./PlayPanel";

export function TokenPage({ symbol }: { symbol: string }) {
  const { account } = useWallet();
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [board, setBoard] = useState<Miner[]>([]);
  const [recent, setRecent] = useState<SolveEntry[]>([]);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(() => isPendingLaunch(symbol));

  const load = useCallback(async () => {
    try {
      const [l, lb, rs] = await Promise.all([getLaunch(symbol), getLeaderboard(symbol), getRecent(symbol)]);
      setLaunch(l);
      setBoard(lb);
      setRecent(rs);
      setError(null);
      setConfirming(false);
      clearPendingLaunch(symbol);
    } catch (e) {
      setError((e as Error).message);
      setConfirming(isPendingLaunch(symbol));
    }
  }, [symbol]);

  // Poll fast while a just-sent Launch is still confirming, then every 15s.
  const fastPoll = confirming && !launch;
  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), fastPoll ? 2_000 : 15_000);
    return () => clearInterval(t);
  }, [load, fastPoll]);

  useEffect(() => {
    if (!account) return setBalance(null);
    getBalance(symbol, account.address)
      .then(setBalance)
      .catch(() => setBalance(null));
  }, [account, symbol, launch?.minted]);

  if (fastPoll) {
    return (
      <div className="card empty" aria-busy="true">
        <h2>Confirming ${symbol}…</h2>
        <p className="muted">Your launch was sent. Waiting for the token to appear on-chain, usually a few seconds.</p>
      </div>
    );
  }
  if (error && !launch) {
    return (
      <div className="card empty">
        <h2>Token not found</h2>
        <p className="muted">{error}</p>
        <a className="btn btn-ghost" href="#/">
          Back to launches
        </a>
      </div>
    );
  }
  if (!launch) return <div className="card skeleton tall" />;

  const pct = percent(launch.minted, launch.maxSupply);
  const solvesLeft = launch.reward > 0n ? (launch.remaining + launch.reward - 1n) / launch.reward : 0n;

  return (
    <div className="token-page">
      <a className="back" href="#/">
        ← All launches
      </a>
      <header className="token-head">
        <div>
          <span className="ticker">${launch.symbol}</span>
          <h1>{launch.name}</h1>
          <p className="muted">
            Launched by <code>{shortAddr(launch.creator)}</code> at block {launch.createdAt}
          </p>
        </div>
        {balance !== null && (
          <div className="balance">
            <span>Your balance</span>
            <strong>
              {formatAmount(balance)} <small>${launch.symbol}</small>
            </strong>
          </div>
        )}
      </header>

      <div className="progress big" aria-label={`${pct}% minted`}>
        <div style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="progress-label">
        <strong>{formatAmount(launch.minted, 0)}</strong> of {formatAmount(launch.maxSupply, 0)} minted ({pct}%) ·{" "}
        {solvesLeft.toString()} solves left
      </p>

      <div className="token-layout">
        <PlayPanel launch={launch} onMinted={() => void load()} />

        <aside className="token-side">
          <section className="card">
            <h3>Rules, fixed at launch</h3>
            <dl className="rules">
              <Rule k="Reward per solve" v={`${formatAmount(launch.reward)} $${launch.symbol}`} />
              <Rule k="Cap per wallet" v={launch.maxPerAddress > 0n ? formatAmount(launch.maxPerAddress) : "none"} />
              <Rule k="Cooldown" v={`${launch.cooldown} blocks (~${blocksToTime(launch.cooldown, config.blockSeconds)})`} />
              <Rule k="Puzzle" v={`${launch.puzzleSize}×${launch.puzzleSize}, depth ${launch.puzzleDepth}`} />
              <Rule k="Creator share" v={`${formatAmount(launch.creatorShare)} (${percent(launch.creatorShare, launch.maxSupply)}%)`} />
              <Rule k="Miners · solves" v={`${launch.miners} · ${launch.solves}`} />
            </dl>
            <a className="link" href={`${realmWebUrl}:${launch.symbol}`} target="_blank" rel="noreferrer">
              View on gnoweb ↗
            </a>
          </section>

          <section className="card">
            <h3>Leaderboard</h3>
            {board.length === 0 ? (
              <p className="muted">No miners yet. Be first.</p>
            ) : (
              <ol className="leaders">
                {board.map((m, i) => (
                  <li key={m.address} className={account?.address === m.address ? "is-me" : ""}>
                    <span className="rank">{i + 1}</span>
                    <code>{shortAddr(m.address)}</code>
                    <span className="amt">{formatAmount(m.minted, 0)}</span>
                    <span className="muted small">{m.bestMoves} best</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card">
            <h3>Recent solves</h3>
            {recent.length === 0 ? (
              <p className="muted">Nothing yet.</p>
            ) : (
              <ul className="feed">
                {recent.map((r, i) => (
                  <li key={`${r.address}-${r.height}-${i}`}>
                    <code>{shortAddr(r.address)}</code> mined <strong>{formatAmount(r.amount, 0)}</strong> in {r.moves}{" "}
                    moves <span className="muted small">#{r.height}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function Rule({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
