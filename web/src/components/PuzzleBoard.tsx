import { useEffect, useRef, useState, type PointerEvent } from "react";
import { applyMove, emptyIndex, moveForKey, moveForTile, type Board, type Move } from "../puzzle/board";

interface Props {
  board: Board;
  disabled?: boolean;
  onMove: (m: Move) => void;
}

interface Drag {
  tile: number;
  move: Move;
  startX: number;
  startY: number;
  offset: number; // px travelled toward the gap
}

// Direction a tile travels when the gap moves `m`: the opposite axis sign.
const tileVector: Record<Move, [number, number]> = { U: [0, 1], D: [0, -1], L: [1, 0], R: [-1, 0] };

export function PuzzleBoard({ board, disabled, onMove }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [cell, setCell] = useState(0);
  const [ready, setReady] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      setCell(el.clientWidth / board.size);
      // Turn transitions on a frame after the first layout so tiles don't slide in from 0,0.
      frame = requestAnimationFrame(() => setReady(true));
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [board.size]);

  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      const m = moveForKey(e.key);
      if (!m) return;
      const target = e.target as HTMLElement | null;
      if (target && /input|textarea|select/i.test(target.tagName)) return;
      e.preventDefault();
      if (applyMove(board, m) !== board) onMove(m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [board, disabled, onMove]);

  const start = (e: PointerEvent<HTMLButtonElement>, index: number) => {
    if (disabled) return;
    const move = moveForTile(board, index);
    if (!move) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ tile: board.tiles[index], move, startX: e.clientX, startY: e.clientY, offset: 0 });
  };

  const moveDrag = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const [vx, vy] = tileVector[drag.move];
    const along = (e.clientX - drag.startX) * vx + (e.clientY - drag.startY) * vy;
    setDrag({ ...drag, offset: Math.max(0, Math.min(cell, along)) });
  };

  const end = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    // A tap or a drag past a third of the cell commits the move.
    if (dist < 6 || drag.offset > cell * 0.35) onMove(drag.move);
    setDrag(null);
  };

  const gap = emptyIndex(board);

  return (
    <div
      ref={ref}
      className={`board size-${board.size}${disabled ? " is-disabled" : ""}${ready ? " is-ready" : ""}`}
      role="grid"
      aria-label={`${board.size} by ${board.size} sliding puzzle`}
    >
      <div className="board-gap" style={{ width: cell, height: cell, transform: pos(gap, board.size, cell) }} />
      {board.tiles.map((t, i) => {
        if (t === 0) return null;
        const movable = !disabled && moveForTile(board, i) !== null;
        const dragging = drag?.tile === t;
        let transform = pos(i, board.size, cell);
        if (dragging && drag) {
          const [vx, vy] = tileVector[drag.move];
          transform += ` translate(${vx * drag.offset}px, ${vy * drag.offset}px)`;
        }
        const home = t - 1 === i;
        return (
          <button
            key={t}
            type="button"
            className={`tile${movable ? " is-movable" : ""}${dragging ? " is-dragging" : ""}${home ? " is-home" : ""}`}
            style={{ width: cell, height: cell, transform }}
            onPointerDown={(e) => start(e, i)}
            onPointerMove={moveDrag}
            onPointerUp={end}
            onPointerCancel={() => setDrag(null)}
            aria-label={`Tile ${t}${movable ? ", can slide" : ""}`}
            disabled={disabled}
          >
            <span>{t}</span>
          </button>
        );
      })}
    </div>
  );
}

function pos(index: number, size: number, cell: number): string {
  const x = (index % size) * cell;
  const y = Math.floor(index / size) * cell;
  return `translate(${x}px, ${y}px)`;
}
