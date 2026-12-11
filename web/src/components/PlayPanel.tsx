import { useCallback, useEffect, useMemo, useState } from "react";
import { config } from "../config";
import { getChallenge, type Challenge, type Launch } from "../gno/api";
import { callRealm } from "../gno/wallet";
import { blocksToTime, formatAmount } from "../format";
import { applyMove, isSolved, practiceBoard, type Board, type Move } from "../puzzle/board";
import { useWallet } from "../wallet-context";
import { PuzzleBoard } from "./PuzzleBoard";

interface Props {
  launch: Launch;
  onMinted: () => void;
}

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "submitting" }
  | { kind: "minted"; amount: bigint; moves: number; seconds: number }
  | { kind: "error"; message: string };

export function PlayPanel({ launch, onMinted }: Props) {
  const { account, installed, connect, connecting, refresh } = useWallet();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [board, setBoard] = useState<Board | null>(null);
  const [moves, setMoves] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [solvedAt, setSolvedAt] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [now, setNow] = useState(Date.now());
  const practice = !account;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadChallenge = useCallback(async () => {
    if (!account) return;
    setStatus({ kind: "loading" });
    try {
      const c = await getChallenge(launch.symbol, account.address);
      setChallenge(c);
      setFetchedAt(Date.now());
      setBoard({ size: c.size, tiles: c.tiles });
      setMoves("");
      setStartedAt(null);
      setSolvedAt(null);
      setStatus({ kind: "idle" });
    } catch (e) {
      setStatus({ kind: "error", message: (e as Error).message });
    }
  }, [account, launch.symbol]);

  const newPractice = useCallback(() => {
    setChallenge(null);
    setBoard(practiceBoard(launch.puzzleSize, launch.puzzleDepth));
    setMoves("");
    setStartedAt(null);
    setSolvedAt(null);
    setStatus({ kind: "idle" });
  }, [launch.puzzleSize, launch.puzzleDepth]);

  useEffect(() => {
    if (account) void loadChallenge();
    else newPractice();
  }, [account, loadChallenge, newPractice]);

  const onMove = useCallback(
    (m: Move) => {
      if (!board || isSolved(board)) return;
      const next = applyMove(board, m);
      if (next === board) return;
      if (startedAt === null) setStartedAt(Date.now());
      if (isSolved(next)) setSolvedAt(Date.now());
      setBoard(next);
      setMoves((s) => s + m);
    },
    [board, startedAt],
  );

  const reset = () => {
    if (challenge) setBoard({ size: challenge.size, tiles: challenge.tiles });
    else newPractice();
    setMoves("");
    setStartedAt(null);
    setSolvedAt(null);
  };

  // Estimated seconds left before the chain stops accepting this puzzle.
  const secondsLeft = useMemo(() => {
    if (!challenge) return null;
    const total = (challenge.expiresAt - challenge.height) * config.blockSeconds;
    return Math.max(0, Math.round(total - (now - fetchedAt) / 1000));
  }, [challenge, fetchedAt, now]);

  const waitBlocks = challenge && !challenge.canSolve ? Math.max(0, challenge.nextSolveAt - challenge.height) : 0;
  const solved = board ? isSolved(board) : false;
  const elapsed = startedAt ? Math.round(((solvedAt ?? now) - startedAt) / 1000) : 0;
  const tooMany = challenge ? moves.length > challenge.maxMoves : false;

  const claim = async () => {
    if (!account || !challenge) return;
    setStatus({ kind: "submitting" });
    const seconds = elapsed;
    try {
      // Replay cost grows with the number of moves: measured ~11M gas for a
      // 12-move 3x3 solve and under 60M for the 600-move worst case.
      const gasWanted = 30_000_000 + moves.length * 100_000;
      await callRealm(account.address, "Solve", [launch.symbol, String(challenge.epoch), moves], gasWanted);
      const amount = launch.reward < launch.remaining ? launch.reward : launch.remaining;
      setStatus({ kind: "minted", amount, moves: moves.length, seconds });
      onMinted();
      void refresh();
    } catch (e) {
      setStatus({ kind: "error", message: (e as Error).message });
    }
  };

  const lowGas = account && account.ugnot < 200_000n;

  return (
    <section className="play card">
      <header className="play-head">
        <div>
          <p className="eyebrow">{practice ? "Practice round" : "Your quest"}</p>
          <h2>
            {practice ? "Try the puzzle" : `Solve to mint ${formatAmount(launch.reward)} $${launch.symbol}`}
          </h2>
        </div>
        <div className="play-stats" aria-live="polite">
          <Stat label="Moves" value={String(moves.length)} />
          <Stat label="Time" value={`${elapsed}s`} />
          {secondsLeft !== null && <Stat label="Expires" value={blocksToTime(secondsLeft / config.blockSeconds, config.blockSeconds)} warn={secondsLeft < 60} />}
        </div>
      </header>

      {status.kind === "minted" ? (
        <div className="minted">
          <div className="minted-burst" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ ["--i" as string]: i }} />
            ))}
          </div>
          <p className="eyebrow">Quest complete</p>
          <h3>
            +{formatAmount(status.amount)} ${launch.symbol}
          </h3>
          <p className="muted">
            Solved in {status.moves} moves and {status.seconds}s. Verified and minted on-chain.
          </p>
          <button className="btn btn-primary" onClick={() => void loadChallenge()}>
            Next puzzle
          </button>
        </div>
      ) : (
        <>
          {board && (
            <div className="board-wrap">
              <PuzzleBoard
                board={board}
                onMove={onMove}
                disabled={status.kind === "submitting" || (!practice && !!challenge && !challenge.canSolve)}
              />
              {!practice && challenge && !challenge.canSolve && (
                <div className="board-overlay">
                  <strong>{challenge.reason}</strong>
                  {waitBlocks > 0 && <span>Try again in ~{blocksToTime(waitBlocks, config.blockSeconds)}</span>}
                  <button className="btn btn-ghost" onClick={() => void loadChallenge()}>
                    Refresh
                  </button>
                </div>
              )}
            </div>
          )}

          <p className="hint">
            Drag or tap a tile next to the gap, or use the arrow keys. Put the tiles in order with the gap last.
          </p>

          <div className="play-actions">
            {practice ? (
              solved ? (
                <>
                  <span className="pill pill-good">Solved! Connect a wallet to mint for real.</span>
                  <button className="btn btn-primary" onClick={() => void connect()} disabled={!installed || connecting}>
                    {installed ? (connecting ? "Connecting…" : "Connect Adena") : "Install Adena"}
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-ghost" onClick={newPractice}>
                    New practice board
                  </button>
                  {installed ? (
                    <button className="btn btn-primary" onClick={() => void connect()} disabled={connecting}>
                      {connecting ? "Connecting…" : "Connect Adena to mint"}
                    </button>
                  ) : (
                    <a className="btn btn-primary" href="https://adena.app" target="_blank" rel="noreferrer">
                      Install Adena to mint
                    </a>
                  )}
                </>
              )
            ) : (
              <>
                <button className="btn btn-ghost" onClick={reset} disabled={!moves || status.kind === "submitting"}>
                  Reset
                </button>
                {secondsLeft === 0 ? (
                  <button className="btn btn-primary" onClick={() => void loadChallenge()}>
                    Puzzle expired: get a new one
                  </button>
                ) : (
                  <button
                    className="btn btn-primary"
                    onClick={() => void claim()}
                    disabled={!solved || tooMany || status.kind === "submitting" || !challenge?.canSolve}
                  >
                    {status.kind === "submitting"
                      ? "Confirm in Adena…"
                      : solved
                        ? `Claim ${formatAmount(launch.reward < launch.remaining ? launch.reward : launch.remaining)} $${launch.symbol}`
                        : "Solve to claim"}
                  </button>
                )}
              </>
            )}
          </div>
          {tooMany && <p className="error">Over {challenge?.maxMoves} moves: reset and try a shorter route.</p>}
          {status.kind === "error" && <p className="error">{status.message}</p>}
          {lowGas && (
            <p className="note">
              You need a little GNOT in this wallet to pay gas (a solve costs about 0.05 GNOT).
              {config.faucetUrl && (
                <>
                  {" "}
                  <a href={config.faucetUrl} target="_blank" rel="noreferrer">
                    Get testnet GNOT from the faucet
                  </a>
                  .
                </>
              )}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`stat${warn ? " is-warn" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
