import { big, bool, list, num, str, type Raw } from "./amino";
import { lit, qeval } from "./rpc";

// Field order mirrors the structs in gno/r/mintquest/token.gno.

export interface Launch {
  symbol: string;
  name: string;
  creator: string;
  decimals: number;
  maxSupply: bigint;
  minted: bigint;
  remaining: bigint;
  reward: bigint;
  creatorShare: bigint;
  maxPerAddress: bigint;
  cooldown: number;
  puzzleSize: number;
  puzzleDepth: number;
  createdAt: number;
  startAt: number;
  solves: number;
  miners: number;
}

export interface Challenge {
  symbol: string;
  address: string;
  epoch: number;
  height: number;
  expiresAt: number;
  size: number;
  tiles: number[];
  maxMoves: number;
  nextSolveAt: number;
  minted: bigint;
  canSolve: boolean;
  reason: string;
}

export interface Miner {
  address: string;
  solves: number;
  minted: bigint;
  lastHeight: number;
  bestMoves: number;
}

export interface SolveEntry {
  address: string;
  amount: bigint;
  moves: number;
  height: number;
}

export function toLaunch(r: Raw): Launch {
  const f = list(r);
  return {
    symbol: str(f[0]),
    name: str(f[1]),
    creator: str(f[2]),
    decimals: num(f[3]),
    maxSupply: big(f[4]),
    minted: big(f[5]),
    remaining: big(f[6]),
    reward: big(f[7]),
    creatorShare: big(f[8]),
    maxPerAddress: big(f[9]),
    cooldown: num(f[10]),
    puzzleSize: num(f[11]),
    puzzleDepth: num(f[12]),
    createdAt: num(f[13]),
    startAt: num(f[14]),
    solves: num(f[15]),
    miners: num(f[16]),
  };
}

export function toChallenge(r: Raw): Challenge {
  const f = list(r);
  const tiles = str(f[6]);
  return {
    symbol: str(f[0]),
    address: str(f[1]),
    epoch: num(f[2]),
    height: num(f[3]),
    expiresAt: num(f[4]),
    size: num(f[5]),
    tiles: tiles ? tiles.split(",").map(Number) : [],
    maxMoves: num(f[7]),
    nextSolveAt: num(f[8]),
    minted: big(f[9]),
    canSolve: bool(f[10]),
    reason: str(f[11]),
  };
}

const toMiner = (r: Raw): Miner => {
  const f = list(r);
  return { address: str(f[0]), solves: num(f[1]), minted: big(f[2]), lastHeight: num(f[3]), bestMoves: num(f[4]) };
};

const toSolve = (r: Raw): SolveEntry => {
  const f = list(r);
  return { address: str(f[0]), amount: big(f[1]), moves: num(f[2]), height: num(f[3]) };
};

export async function listLaunches(): Promise<Launch[]> {
  const [r] = await qeval("ListLaunches(0, 50)");
  return list(r).map(toLaunch);
}

export async function getLaunch(symbol: string): Promise<Launch> {
  const [r] = await qeval(`GetLaunch(${lit(symbol)})`);
  return toLaunch(r);
}

export async function getChallenge(symbol: string, addr: string): Promise<Challenge> {
  const [r] = await qeval(`Challenge(${lit(symbol)}, ${lit(addr)})`);
  return toChallenge(r);
}

export async function getLeaderboard(symbol: string): Promise<Miner[]> {
  const [r] = await qeval(`Leaderboard(${lit(symbol)})`);
  return list(r).map(toMiner);
}

export async function getRecent(symbol: string): Promise<SolveEntry[]> {
  const [r] = await qeval(`RecentSolves(${lit(symbol)})`);
  return list(r).map(toSolve);
}

export async function getBalance(symbol: string, addr: string): Promise<bigint> {
  const [r] = await qeval(`BalanceOf(${lit(symbol)}, ${lit(addr)})`);
  return big(r);
}
