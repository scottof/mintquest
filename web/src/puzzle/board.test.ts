import { describe, expect, it } from "vitest";
import { applyMoves, canMove, isSolved, moveForKey, moveForTile, practiceBoard, type Board } from "./board";

const solved3: Board = { size: 3, tiles: [1, 2, 3, 4, 5, 6, 7, 8, 0] };

describe("board", () => {
  it("applies moves like the on-chain package", () => {
    // Same vectors as TestMoveDirections in slidepuzzle_test.gno.
    expect(applyMoves(solved3, "U").tiles).toEqual([1, 2, 3, 4, 5, 0, 7, 8, 6]);
    expect(applyMoves(solved3, "L").tiles).toEqual([1, 2, 3, 4, 5, 6, 7, 0, 8]);
  });

  it("solves the challenge seen on gnodev with the BFS answer", () => {
    const b: Board = { size: 3, tiles: [2, 3, 0, 1, 5, 8, 4, 6, 7] };
    expect(isSolved(applyMoves(b, "LDDRULULDDRR"))).toBe(true);
  });

  it("ignores illegal moves at the edges", () => {
    expect(canMove(solved3, "D")).toBe(false);
    expect(canMove(solved3, "R")).toBe(false);
    expect(applyMoves(solved3, "D").tiles).toEqual(solved3.tiles);
  });

  it("maps a tapped tile to the move that slides it", () => {
    expect(moveForTile(solved3, 5)).toBe("U"); // tile above the gap
    expect(moveForTile(solved3, 7)).toBe("L"); // tile left of the gap
    expect(moveForTile(solved3, 0)).toBeNull();
    // Gap at the start of a row: the tile at the end of the previous row is not adjacent.
    const b: Board = { size: 3, tiles: [1, 2, 3, 0, 4, 5, 6, 7, 8] };
    expect(moveForTile(b, 2)).toBeNull();
    expect(moveForTile(b, 4)).toBe("R");
  });

  it("maps arrow keys to the tile sliding in that direction", () => {
    expect(moveForKey("ArrowUp")).toBe("D");
    expect(moveForKey("ArrowLeft")).toBe("R");
    expect(moveForKey("x")).toBeNull();
  });

  it("generates unsolved practice boards", () => {
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 20; i++) expect(isSolved(practiceBoard(3, 10, rand))).toBe(false);
  });
});
