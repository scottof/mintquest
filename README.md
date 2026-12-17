# MintQuest

**Fair token launches you have to play for.** MintQuest is a token launchpad on [gno.land](https://gno.land) where the only way to mint is to solve a sliding-tile puzzle. The realm generates a puzzle for each wallet and verifies the solution on-chain. There is no presale, no admin mint and no owner key.

| | |
|---|---|
| Realm (mainnet) | [`gno.land/r/nym-scottof001/mintquest/v0`](https://gno.land/r/nym-scottof001/mintquest/v0) |
| Puzzle package | [`gno.land/p/nym-scottof001/slidepuzzle/v0`](https://gno.land/p/nym-scottof001/slidepuzzle/v0) |
| Web app | https://scottof.github.io/mintquest/ |
| Network | Gno.land mainnet, chain id `gnoland-1`, RPC `https://rpc.gno.land:443` |
| Wallet | [Adena](https://adena.app) |
| Demo token | [$TAVERN](https://gno.land/r/nym-scottof001/mintquest/v0:TAVERN): 21M supply, 100 per solve, 3×3 puzzles, no premine |

### Deployment proof (mainnet, `gnoland-1`)

| Step | Tx hash | Block | Gas used |
|---|---|---|---|
| Register `nym-scottof001` | `JpE1sl8KMr48GtWg3NEwkSv19bTbjQowGJfPHK1xXeY=` | 2211057 | 31.6M |
| Deploy `p/…/slidepuzzle/v0` | `epqC1h9o/Eao+iQYBpbuw2pF3K9yjoZVwaU+Rm1VuB4=` | 2213012 | 19.5M |
| Deploy `r/…/mintquest/v0` | `cz3cYKRziUSnDK69Hjx4K6dKxDiqBwXhFqjwIoxB/FY=` | 2332788 | 53.5M |
| `Launch` $TAVERN | `v4wXAZo9ddDWomemmyn7frAd7SwUJwnM3oPNi3Z5ges=` | 2343956 | 15.1M |
| First `Solve` (16 moves, 100 $TAVERN minted) | `RQ2LDDYDrohZMkCNAeqGVbtJ9HbYPVfPhzdN1wjEnnI=` | 2343960 | 11.8M |

### Earlier testnet deployment (Onyx, `onyx-1`)

The same realm also runs on the [Onyx testnet](https://onyx.testnets.gno.land/r/nym-scottof001/mintquest/v0), deployed from the same key.

| Step | Tx hash | Gas used |
|---|---|---|
| Register `nym-scottof001` | `ei4SWhYkykZ2PorZ4VYcNZXra6MI6XmE8ozfCZnnnPc=` | 31.4M |
| Deploy `p/…/slidepuzzle/v0` | `hTsdvmxHOOKtCRFG+o5RPT6CDEK4mej7T+3vzA2eJE8=` | 19.2M |
| Deploy `r/…/mintquest/v0` | `Uk92UyB0tTMMgqz82nr4vLMRucTtc0DoVGjvV1mNd5U=` | 53.5M |
| `Launch` $TAVERN | `q0g9DQdSkdnmI8BWc++iMHn6EqbKD923frX25wigJiQ=` | 14.5M |
| First `Solve` (20 moves, 100 $TAVERN minted) | `bfBIc7atC5ZJYaxoTMvLJSvDy241aqsZuPV03mLCSf0=` | 12.0M |

> Built for the Gnome Tavern hackathon. MintQuest is an independent project, not affiliated with or endorsed by Gno.land.

## Why

Most "fair launches" end up with bots taking the supply in the first block. MintQuest makes minting a game: every unit of supply has to be earned by solving a puzzle, one wallet transaction at a time, under rules that are fixed at launch and enforced by the realm.

## How it works

1. **Launch.** Anyone calls `Launch` with a name, symbol, max supply, reward per solve, puzzle size (3×3 or 4×4) and scramble depth, a per-wallet cooldown and cap, an optional start delay, and an optional creator share (at most 10%). The token is a standard GRC20, also registered in `gno.land/r/nt/grc20reg/v0` so other realms and wallets can find it.
2. **Play.** Each wallet's puzzle is derived on-chain from `sha256(tokenID | address | solveCount | epoch)`, where an epoch is 100 blocks (about 6 minutes). Puzzles are made by walking random legal moves away from the solved board, so every puzzle is solvable. Because the address and solve count are in the seed, answers can't be shared between wallets or reused.
3. **Mint.** The player submits the move sequence (`U`/`D`/`L`/`R`, the direction the empty cell moves) with `Solve`. The realm regenerates the board from the seed, replays the moves, and mints the reward only if the board ends up solved. Nothing has to be stored between the challenge and the solution.

### What is enforced on-chain

- Only a direct wallet call (`MsgCall` from an EOA) can `Solve`. Realms and `MsgRun` scripts can't loop over it inside one transaction.
- A puzzle is valid for its epoch and the next one, then it expires.
- Per-wallet cooldown (in blocks) and a per-wallet cap.
- Hard max supply. The last solve is clamped to what's left.
- The creator share is minted once at launch and capped at 10%. After launch no one, the creator included, can mint without solving.

### Proof of play, not proof of personhood

A puzzle can't prove someone is human, and MintQuest doesn't claim it does. A determined farmer with a solver and many funded wallets can still mint. What MintQuest guarantees is that every mint costs a real solve and a signed transaction, that per-wallet limits apply, and that every move is public on-chain. That makes farming slow, expensive and visible, and it makes a launch fun to take part in.

## Using it

### Web app

Open the [web app](https://scottof.github.io/mintquest/), connect Adena (the app asks it to switch to `gnoland-1`), pick a launch and play. Drag or tap tiles next to the gap, or use the arrow keys. When the board is solved, **Claim** sends the `Solve` transaction. Without a wallet you can still play practice boards.

You need some GNOT for gas. A typical solve uses about 12M gas and the app attaches a fee of about 0.05 GNOT. The first solve per wallet also pays a storage deposit of up to about 0.5 GNOT.

To try it without real GNOT, run the web app against Onyx (see `web/.env.example`) and use the [testnet faucet](https://faucet.gno.land).

### gnoweb only

The realm is fully usable from gnoweb, no app needed:

- [Home](https://gno.land/r/nym-scottof001/mintquest/v0): all launches, plus a form to launch a token.
- `…/mintquest/v0:SYMBOL`: stats, leaderboard and recent solves.
- `…/mintquest/v0:SYMBOL/play/<your g1 address>`: your current puzzle as a grid, with a solve form pre-filled with the symbol and epoch. Type your moves and sign with Adena.

### gnokey

```bash
# Launch: name, symbol, maxSupply, rewardPerSolve, creatorShareBps, puzzleSize, puzzleDepth, cooldownBlocks, maxPerAddress, startDelayBlocks
gnokey maketx call -pkgpath gno.land/r/nym-scottof001/mintquest/v0 -func Launch \
  -args "Tavern Coin" -args TAVERN -args 1000000 -args 100 -args 0 -args 3 -args 20 -args 10 -args 10000 -args 0 \
  -gas-fee 100000ugnot -gas-wanted 60000000 -broadcast -chainid gnoland-1 \
  -remote https://rpc.gno.land:443 YOURKEY

# Read your puzzle
gnokey query vm/qeval -remote https://rpc.gno.land:443 \
  -data 'gno.land/r/nym-scottof001/mintquest/v0.Challenge("TAVERN", "g1...")'

# Solve it
gnokey maketx call -pkgpath gno.land/r/nym-scottof001/mintquest/v0 -func Solve \
  -args TAVERN -args <epoch> -args <moves> \
  -gas-fee 100000ugnot -gas-wanted 60000000 -broadcast -chainid gnoland-1 \
  -remote https://rpc.gno.land:443 YOURKEY
```

## Realm API

| Function | Kind | Description |
|---|---|---|
| `Launch(name, symbol, maxSupply, rewardPerSolve, creatorShareBps, puzzleSize, puzzleDepth, cooldownBlocks, maxPerAddress, startDelayBlocks)` | tx | Create a token. Amounts are whole tokens (6 decimals). |
| `Solve(symbol, epoch, moves)` | tx | Submit a solution and mint. |
| `Transfer`, `Approve`, `TransferFrom` | tx | GRC20 operations, per symbol. |
| `Challenge(symbol, addr) ChallengeView` | read | The puzzle `addr` must solve next, its expiry, and whether a solve is allowed now. |
| `ListLaunches(offset, limit)`, `GetLaunch(symbol)`, `LaunchCount()` | read | Launch data. |
| `GetMiner`, `Leaderboard`, `RecentSolves` | read | Per-token stats. |
| `BalanceOf`, `Allowance`, `TotalSupply`, `Token` | read | GRC20 reads. `Token` returns the `*grc20.Token` for other realms. |

Read functions return plain structs, so clients can use `vm/qeval_json`. The web app does exactly that, with no SDK.

The puzzle logic is a separate, reusable pure package, `gno.land/p/nym-scottof001/slidepuzzle/v0`: `Generate(seed, size, depth)`, `Verify(board, moves, maxMoves)`, `Board.Markdown()`. Any realm can use it to put a "proof of play" step in front of an action.

## Repository layout

```
gno/p/slidepuzzle/   pure package: deterministic puzzle generation and replay verification (+ tests)
gno/r/mintquest/     the launchpad realm: launches, solving, GRC20, Render (+ tests)
web/                 Vite + React app: Adena wallet, drag puzzle, launch form (+ tests)
gnowork.toml         Gno workspace marker
```

## Development

Requirements: Go, Node 20+, and a `gno`/`gnokey`/`gnodev` toolchain that matches the target chain. Mainnet runs `v1.8.1`:

```bash
git clone --depth 1 --branch v1.8.1 https://github.com/gnolang/gno.git
cd gno && go install ./gnovm/cmd/gno ./gno.land/cmd/gnokey && (cd contribs/gnodev && go install .)
```

Run the Gno tests, lint and format check from the repo root (set `GNOROOT` to the gno checkout):

```bash
gno test ./gno/...
gno lint ./gno/...
gno fmt -diff ./gno/...
```

Run everything locally:

```bash
gnodev local -chain-id dev ./gno/p/slidepuzzle ./gno/r/mintquest   # node on :26657, gnoweb on :8888
cd web && npm install
cp .env.example .env.development.local   # then point VITE_RPC_URL at http://127.0.0.1:26657 and VITE_CHAIN_ID at dev
npm run dev
```

Web checks: `npm run typecheck && npm test && npm run build`.

## Design notes

- **No stored challenges.** A puzzle is a pure function of chain data, so `Challenge` is a free read and `Solve` regenerates the board to verify it. Gas is bounded by `MaxMoves` (600) and `MaxPuzzleDepth` (60).
- **Epochs rather than block hashes.** Block hashes aren't exposed to realms. The epoch rotates puzzles every ~6 minutes, and the solve count rotates them after every mint.
- **Bounded state.** The leaderboard is a top-10 kept sorted on write and recent solves are a 10-entry ring, so `Render` and the reads stay cheap however many players there are.
- **Render is sanitized.** User-supplied token names go through `p/nt/markdown/sanitize`.

## License

MIT, see [LICENSE](LICENSE).
