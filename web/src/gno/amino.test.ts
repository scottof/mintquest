import { describe, expect, it } from "vitest";
import { decodeN, decodeResults } from "./amino";
import { toChallenge } from "./api";

// Captured from a local gnodev: Challenge("TAVERN", "g1jg8m...") at height 3.
const challengeJSON = JSON.stringify({
  results: [
    {
      T: { "@type": "/gno.RefType", ID: "gno.land/r/nym-scottof001/mintquest/v0.ChallengeView" },
      V: {
        "@type": "/gno.StructValue",
        Fields: [
          { T: { "@type": "/gno.PrimitiveType", value: "16" }, V: { "@type": "/gno.StringValue", value: "TAVERN" } },
          {
            T: { "@type": "/gno.PrimitiveType", value: "16" },
            V: { "@type": "/gno.StringValue", value: "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5" },
          },
          { T: { "@type": "/gno.PrimitiveType", value: "1024" } },
          { T: { "@type": "/gno.PrimitiveType", value: "1024" }, N: "BAAAAAAAAAA=" },
          { T: { "@type": "/gno.PrimitiveType", value: "1024" }, N: "yAAAAAAAAAA=" },
          { T: { "@type": "/gno.PrimitiveType", value: "32" }, N: "AwAAAAAAAAA=" },
          {
            T: { "@type": "/gno.PrimitiveType", value: "16" },
            V: { "@type": "/gno.StringValue", value: "2,3,0,1,5,8,4,6,7" },
          },
          { T: { "@type": "/gno.PrimitiveType", value: "32" }, N: "WAIAAAAAAAA=" },
          { T: { "@type": "/gno.PrimitiveType", value: "1024" }, N: "AwAAAAAAAAA=" },
          { T: { "@type": "/gno.PrimitiveType", value: "1024" } },
          { T: { "@type": "/gno.PrimitiveType", value: "4" }, N: "AQAAAAAAAAA=" },
          { T: { "@type": "/gno.PrimitiveType", value: "16" } },
        ],
      },
    },
  ],
});

describe("amino decoding", () => {
  it("decodes little-endian int64 words", () => {
    expect(decodeN("yAAAAAAAAAA=")).toBe(200n);
    expect(decodeN("ABCl1OgAAAA=")).toBe(1_000_000_000_000n);
    expect(decodeN("//////////8=")).toBe(-1n);
  });

  it("maps a ChallengeView in field order, zero values included", () => {
    const c = toChallenge(decodeResults(challengeJSON)[0]);
    expect(c).toMatchObject({
      symbol: "TAVERN",
      epoch: 0,
      height: 4,
      expiresAt: 200,
      size: 3,
      tiles: [2, 3, 0, 1, 5, 8, 4, 6, 7],
      maxMoves: 600,
      nextSolveAt: 3,
      minted: 0n,
      canSolve: true,
      reason: "",
    });
  });

  it("surfaces evaluation errors", () => {
    expect(() => decodeResults(JSON.stringify({ results: [], "@error": "boom" }))).toThrow("boom");
  });
});
