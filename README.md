# Tavern Bounty Board — Gnome Tavern Hackathon (Gno.land x DoraHacks)

> Status 7 Dec 2026 ~03:15 WIB: **DEPLOYED LIVE on Onyx testnet** —
> https://onyx.testnets.gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern
> (tx 6lr3L1O4L3uUEdMIbdef7Cz9WSCgZYSaf/98OWMhyA8=, height 1673426,
> gas used 32,070,122). All 11 `gno test` tests pass.
> **3 demo bounties seeded on-chain** (see "Demo data seeded" below) —
> 6 GNOT escrowed, 1 submission pending. Read-only frontend built
> (`frontend/`, `npm run build` passes) and verified against live
> on-chain data. Submission deadline: **Fri 18 Dec 2026, 08:00 WIB**.
> Submit target: 17 Dec.
> Hackathon: https://dorahacks.io/hackathon/gnome-tavern/detail

## What it is

A Gno.land realm where anyone posts a small task and locks GNOT in escrow.
Hunters submit work (a proof link/note). The poster approves one submission
and the realm releases the escrow to that hunter — or rejects submissions,
or cancels the bounty for a full refund while it is still open.

- No theme required by the hackathon; the tavern theme fits the name.
- Native GNOT escrow only in v1 — no GRC20 token, keep it lean.
- Multiple hunters may submit on one bounty (no claim lock). The poster
  approves exactly one submission.
- Min bounty: 1 GNOT (1,000,000 ugnot).
- **Expiry + auto-refund (the differentiator vs `tavernquests`):** every
  bounty lives a fixed number of blocks (100–1,000,000, chosen by the
  poster at posting time). Once the expiry block is reached and the bounty
  is still unfinished, **anyone** can call `ExpireBounty` and the full
  escrow goes back to the poster — no escrow is ever stuck because the
  poster went quiet. After expiry, submissions, approvals and cancels all
  fail. Expiry is measured in block height (`chain/runtime.ChainHeight()`),
  the only deterministic clock a realm has.

## Realm functions (`realm/tavern.gno`)

| Function | Who | What |
|---|---|---|
| `PostBounty(title, description, durationBlocks)` | anyone, payable | Escrows the sent ugnot as a new bounty, returns its ID (IDs start at 1); bounty expires `durationBlocks` blocks after posting (100–1,000,000) |
| `SubmitWork(bountyID, proof)` | any hunter except the poster | Adds one proof submission; bounty becomes `submitted` |
| `ApproveSubmission(bountyID, hunter)` | poster only | Releases the full escrow to that hunter; bounty becomes `paid` |
| `RejectSubmission(bountyID, hunter)` | poster only | Removes that submission; bounty reopens if none remain |
| `CancelBounty(bountyID)` | poster only | Refunds the full escrow; bounty becomes `cancelled` |
| `ExpireBounty(bountyID)` | anyone | After expiry, refunds the full escrow to the poster; bounty becomes `expired` |
| `GetBounty(id)` / `ListBounties()` | anyone (read-only) | Pipe-delimited lines: `id\|poster\|status\|amount\|submissions\|title\|expires-at-block` |
| `GetSubmissions(id)` | anyone (read-only) | One `hunter\|proof` line per submission |
| `BountyCount()` / `EscrowTotal()` | anyone (read-only) | Counts and total locked ugnot |
| `Render(path)` | anyone (read-only) | The board as Markdown for gnoweb |

Security: caller identity comes only from `cur.Previous().Address()`;
guard failures panic (returning an error does not revert in Gno);
payable entry requires a direct user call + `unsafe.OriginSend()` check +
a bank-balance check that the realm really holds the escrow; payouts use
a `BankerTypeRealmSend` banker scoped to this realm.

## Demo data seeded (7 Dec 2026 ~03:13 WIB, on-chain, Onyx)

All posted by the deploy wallet; the submission on #2 is from a second
demo hunter wallet (see below). Seeded demo data — not real users.

| ID | Title | Amount | Status | Expires at block | Tx |
|---|---|---|---|---|---|
| 1 | Design a tavern signboard logo | 2 GNOT | open (0 submissions) | 1,973,477 | `MwsQBV+vHLQpEK7ToBam3hfd3lEbkmQ99TiRBmpWyRg=` (height 1673477) |
| 2 | Write a one-page README for a small Gno realm | 1 GNOT | submitted (1 submission) | 1,823,480 | `Z3/DtLP5CDDoX7Fc/tCRzGNthbt9JZCP+m0SVP54Mv4=` (height 1673480) |
| 3 | Translate the board help text to Bahasa Indonesia | 3 GNOT | open (0 submissions) | 2,273,482 | `ae+tTCz3IUGr1TvzMYa6gb9hcpxPESyeiZ2N7+1yk8E=` (height 1673482) |

- Escrow total: 6,000,000 ugnot (6 GNOT). `BountyCount()` = 3.
- Demo submission on #2 (tx `s9T1+7YhvVM6h9/E332IBt54ESkF4GkS8nRO0jFzo3Y=`,
  height 1673492): hunter `g1rg8j0wqm20p4q7yqt9tp2y0tc8h9sgt8vasnpr`,
  proof "Seeded demo submission: example one-page README draft at
  https://github.com/gnolang/gno/blob/master/examples/gno.land/r/demo/counter/README.md".
- **Why a second wallet:** the realm forbids the poster from submitting
  work on their own bounty (`submitWork` panics if caller == poster), so
  the same-wallet demo submission the plan suggested would have failed.
  A disposable demo hunter key `gnome-hunter`
  (`g1rg8j0wqm20p4q7yqt9tp2y0tc8h9sgt8vasnpr`, created with
  `gnokey add -nobackup`, so it has no recoverable seed phrase and lives only in the
  local keybase) was funded with 200,000 ugnot for gas from gnome-dev
  (tx `xLZHOsNEvEdqXEOmF5fJUVAvte3Mz39UDfCYr38oui4=`, height 1673490).
- Balances after seeding: gnome-dev 90,578,800 ugnot (~90.58 GNOT),
  gnome-hunter 72,600 ugnot.
- Verified on gnoweb (fresh fetch, not the stale crawler cache):
  https://onyx.testnets.gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern
  lists all three bounties and "Total escrowed: 6000000 ugnot".

## Frontend (Tier 2, read-only)

`frontend/` — Vite + React + TypeScript static site. It polls the realm
every 15s via `@gnolang/gno-js-client` v4 (`GnoJSONRPCProvider`) against
the Onyx RPC (`https://rpc.onyx.testnets.gno.land:443`) and shows open
bounties, escrow totals, submission counts, and expiry countdowns
(blocks left + an approximate time at ~5s/block), with a link from each
bounty to its gnoweb page.

```bash
cd frontend
npm install
npm run dev      # local dev server
npm run build    # production build -> frontend/dist/ (verified: builds clean)
npm run preview  # serve the production build locally
```

The client calls were verified against the live public RPC from Node
(`ListBounties()`, `EscrowTotal()`, `BountyCount()`,
`GetSubmissions(2)`, `getBlockNumber()` all return the real on-chain
values above); the production bundle serves correctly (dist/index.html +
643 KB JS). The page was **not** rendered in a real browser on this VM
(no local Chrome) — worth one visual check before the demo video.

**No wallet writes in this pass.** Posting, submitting and approving
happen on-chain via the realm's Actions tab on gnoweb with the Adena
wallet; the frontend says so on the page and never asks for a key.

## How to deploy (exact commands)

Testnet only — never mainnet (`gnoland-1`). You need Go 1.25.9+ and
gno v1.8.1 built from source (see https://docs.gno.land/builders/install/),
plus a testnet key funded from the faucet: https://faucet.gno.land

```bash
# 1. Deploy (Onyx only, chain-id pinned in the script):
ADDR=<your-g1-address> KEY=<your-gnokey-name> ./realm/deploy.sh
#    The script prompts for your key password via stdin.
#    A realm deploy costs gas + a storage deposit of 100 ugnot per byte
#    of code/state, so fund generously before deploying.
# 2. Post a bounty (example — 2 GNOT, 300,000-block lifetime):
gnokey maketx call \
  -pkgpath "gno.land/r/<your-g1-address>/tavern" \
  -func PostBounty -send 2000000ugnot \
  -args "Title" -args "Description" -args 300000 \
  -gas-fee 20000ugnot -gas-wanted 10000000 -simulate skip \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <your-key>
# 3. Read-only checks (no gas):
gnokey query vm/qeval \
  -data "gno.land/r/<your-g1-address>/tavern.ListBounties()" \
  -remote https://rpc.onyx.testnets.gno.land:443
```

To redeploy after a fix, use a **new path** (`.../tavern/v2`) — realms
are immutable. Do not redeploy v1 unless a bug forces it.

## Layout

```
README.md                  # this file
realm/
  gnomod.toml              # module gno.land/r/<deploy-address>/tavern
  tavern.gno               # realm v1
  tavern_test.gno          # unit tests for the state machine
  deploy.sh                # testnet deploy + smoke test (Onyx only)
  counter-smoke/           # official counter example, local smoke test
frontend/
  src/gno.ts               # GnoJSONRPCProvider client + parsing
  src/App.tsx              # read-only board UI
  src/index.css            # tavern styling
```

Deploy wallet (testnet only): `g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g`
(key name `gnome-dev`). Live realm:
`https://onyx.testnets.gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern`

## Day 1 blockers — ALL CLEARED 7 Dec ~03:10 WIB

1. **Gno source install — DONE (Roby approved 02:26 WIB).** Go 1.25.9
   installed from the official tarball (sha256 verified against go.dev
   AND dl.google.com — 1.25.4 first, then 1.25.9 because gno v1.8.1's
   go.mod requires >= 1.25.9). gno v1.8.1 cloned to `~/.gno/src`
   (commit 296f29a) and `make install` run — binaries in `~/go/bin`
   (NOT `~/.gno/bin`, which still holds the old prebuilts). First build
   failed linking gnokey: /tmp is a 512M tmpfs — re-ran with
   TMPDIR=$HOME/.tmp. `gno fmt` / `gno lint` / `gno test` all pass.
   Correct PATH: `~/go/bin:/usr/local/go/bin:$HOME/.gno/bin`.
2. **Faucet — CLAIMED (100 GNOT).** Balance verified via ABCI query:
   `100000000ugnot`. After deploy: 97,169,000 ugnot left.
3. **gnokey ↔ Onyx RPC — note for this VM.** On the build machine,
   direct gnokey calls to the Onyx RPC failed (TLS handshake vs the
   egress proxy), so deploys there went through a local JSON-RPC
   bridge. On a normal machine with direct internet, `deploy.sh`
   works as-is against `https://rpc.onyx.testnets.gno.land:443`.
   NOTE: gnokey's password flag is a ROOT flag
   (`gnokey -insecure-password-stdin maketx ...`, not after `addpkg`).
4. **Bare `"unsafe"` import is dead in v1.8.1.** Realms must import
   `"chain/runtime/unsafe"`; block height is
   `runtime.ChainHeight()` from `"chain/runtime"` (verified in source).
   Fixed in tavern.gno + Render sanitizes user titles (repo AGENTS.md
   security guide: never render free-form strings raw into Markdown).

## Next steps (remaining)

1. ~~Seed 2–3 demo bounties~~ — DONE 7 Dec ~03:13 WIB (see above).
2. ~~Tier 2 read-only frontend~~ — DONE 7 Dec ~03:15 WIB (build passes,
   client calls verified live; one visual check in a real browser still
   worthwhile before recording).
3. Demo video (≤3 min, show the real board: gnoweb Render + Actions,
   the frontend, one PostBounty / SubmitWork / Approve flow on testnet).
4. Submit on DoraHacks by **17 Dec** (deadline 18 Dec 08:00 WIB):
   testnet deployment link, public repo link (repo not created yet —
   needs Roby's GitHub login), README, demo video, short description.
5. Optional if time allows: approve the demo submission on #2 on-camera
   (releases its 1 GNOT escrow to the demo hunter — fine, it is seeded
   demo money), or leave it pending for the judges to try.

## Concept note — idea collision

A near-identical entry already lives on Onyx: `tavernquests` (quest &
bounty board with GNOT escrow, claim → submit → approve/reject). This
board differs by open multi-hunter submissions (no claim lock), an
explicit reject-and-reopen flow, and — added 7 Dec — **bounty expiry +
auto-refund**: every bounty has a poster-chosen lifetime in blocks, and
anyone can call `ExpireBounty` after expiry to return the escrow to the
poster, so no escrow is ever stuck. `tavernquests` has no expiry
mechanism. Do not add a GRC20 token or multi-prize splits in this pass.
