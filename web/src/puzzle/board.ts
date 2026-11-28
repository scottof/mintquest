// Client-side mirror of gno/p/slidepuzzle. It only needs to apply moves and
// detect the solved state; puzzle generation and the real verification happen
// on-chain. Move letters are the direction the EMPTY cell moves.

export type Move = "U" | "D" | "L" | "R";

export interface Board {
  size: number;
  tiles: number[]; // row-major, 0 = empty
}

const delta = (size: number): Record<Move, number> => ({ U: -size, D: size, L: -1, R: 1 });

export function emptyIndex(b: Board): number {
  return b.tiles.indexOf(0);
}

export function canMove(b: Board, m: Move): boolean {
  const e = emptyIndex(b);
  const row = Math.floor(e / b.size);
  const col = e % b.size;
  switch (m) {
    case "U":
      return row > 0;
    case "D":
      return row < b.size - 1;
    case "L":
      return col > 0;
    case "R":
      return col < b.size - 1;
  }
}

export function applyMove(b: Board, m: Move): Board {
  if (!canMove(b, m)) return b;
  const e = emptyIndex(b);
  const t = e + delta(b.size)[m];
  const tiles = b.tiles.slice();
  [tiles[e], tiles[t]] = [tiles[t], tiles[e]];
  return { size: b.size, tiles };
}

export function applyMoves(b: Board, moves: string): Board {
  return [...moves].reduce((acc, m) => applyMove(acc, m as Move), b);
}

/** The move that slides the tile at `index` into the empty cell, if it is adjacent. */
export function moveForTile(b: Board, index: number): Move | null {
  const e = emptyIndex(b);
  if (index === e - b.size) return "U";
  if (index === e + b.size) return "D";
  if (index === e - 1 && e % b.size !== 0) return "L";
  if (index === e + 1 && index % b.size !== 0) return "R";
  return null;
}

/** Arrow keys move a TILE into the gap, so ArrowUp moves the gap down. */
export function moveForKey(key: string): Move | null {
  switch (key) {
    case "ArrowUp":
      return "D";
    case "ArrowDown":
      return "U";
    case "ArrowLeft":
      return "R";
    case "ArrowRight":
      return "L";
  }
  return null;
}

export function isSolved(b: Board): boolean {
  const n = b.tiles.length;
  for (let i = 0; i < n - 1; i++) if (b.tiles[i] !== i + 1) return false;
  return b.tiles[n - 1] === 0;
}

/** A random solvable practice board, scrambled by `depth` random moves. */
export function practiceBoard(size: number, depth: number, rand: () => number = Math.random): Board {
  let b: Board = { size, tiles: [...Array.from({ length: size * size - 1 }, (_, i) => i + 1), 0] };
  const opposite: Record<Move, Move> = { U: "D", D: "U", L: "R", R: "L" };
  let last: Move | null = null;
  for (let i = 0; i < depth || isSolved(b); i++) {
    const opts = (["U", "D", "L", "R"] as Move[]).filter((m) => canMove(b, m) && (!last || m !== opposite[last]));
    const m = opts[Math.floor(rand() * opts.length)];
    b = applyMove(b, m);
    last = m;
  }
  return b;
}
