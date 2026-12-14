# Tavern Bounty Board — Gnome Tavern Hackathon (Gno.land x DoraHacks)

**A trustless bounty board on Gno.land where escrow can never get stuck.**
Anyone posts a task and locks GNOT in the realm. Multiple hunters submit
work with no claim lock, the poster approves one and the realm releases the
escrow — and every bounty has a poster-chosen expiry: after it, **anyone**
can trigger a full auto-refund to the poster, so a silent poster never
traps the money.

- **Live realm (Onyx testnet):** https://onyx.testnets.gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern
- **Live frontend (click it, no install):** https://lembang78.github.io/tavern-bounty-board/
- **Demo video (87s):** https://youtu.be/n8pvlewgbbw
- **Hackathon:** https://dorahacks.io/hackathon/gnome-tavern/detail
- **Status 14 Dec 2026:** deployed and active on Onyx since 7 Dec 2026,
  5 bounties posted, 1 paid out on-chain, 8 GNOT currently escrowed,
  11/11 `gno test` tests pass. Fresh demo bounties seeded 14 Dec 2026.

## What it is

A Gno.land realm where anyone posts a small task and locks GNOT in escrow.
Hunters submit work (a proof link/note). The poster approves one submission
and the realm releases the escrow to that hunter — or rejects submissions,
or cancels the bounty for a full refund while it is still open.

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
- **Reject-and-reopen:** rejecting the last submission reopens the bounty
  instead of leaving it in a dead state.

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
a `BankerTypeRealmSend` banker scoped to this realm. User titles are
sanitized before Markdown rendering.

## On-chain activity (Onyx testnet, seeded demo data — not real users)

Deployed 7 Dec 2026, tx `6lr3L1O4L3uUEdMIbdef7Cz9WSCgZYSaf/98OWMhyA8=`,
height 1,673,426.

| ID | Title | Amount | Status |
|---|---|---|---|
| 1 | Design a tavern signboard logo | 2 GNOT | open |
| 2 | Write a one-page README for a small Gno realm | 1 GNOT | **paid** (escrow released to the demo hunter on-chain, 7 Dec) |
| 3 | Translate the board help text to Bahasa Indonesia | 3 GNOT | open |
| 4 | Review the Tavern Bounty Board realm code | 2 GNOT | submitted (seeded 14 Dec, tx `eDgJJhzOyVp80QDKgiIKRv8ioRFQGWWryW2NllFfd2s=`) |
| 5 | Try the board and report one UX issue | 1 GNOT | open (seeded 14 Dec, tx `sgqKw+ChEHCnA4OqG8+o5QVbr+2vQoi6UEyY51I5dxE=`) |

Escrow total now: 8,000,000 ugnot (8 GNOT), verified on-chain 14 Dec 2026.
The demo hunter is a second disposable wallet
(`g1rg8j0wqm20p4q7yqt9tp2y0tc8h9sgt8vasnpr`) because the realm forbids
the poster from submitting on their own bounty.

## Frontend

**Live:** https://lembang78.github.io/tavern-bounty-board/ (GitHub Pages,
`gh-pages` branch). Vite + React + TypeScript static site; it polls the
realm every 15s via `@gnolang/gno-js-client` v4 against the Onyx RPC and
shows bounties, escrow totals, submission counts, and expiry countdowns,
with a link from each bounty to its gnoweb page. Read-only by design:
posting, submitting and approving happen on-chain via the realm's Actions
tab on gnoweb with the Adena wallet (or `gnokey`, see below); the frontend
never asks for a key.

```bash
cd frontend
npm install
npm run dev      # local dev server
npm run build    # production build -> frontend/dist/
```

## Run the tests

You need Go 1.25.9+ and gno v1.8.1 built from source
(https://docs.gno.land/builders/install/).

```bash
cd realm
gno test ./...   # 11/11 pass: escrow, approve, reject-reopen, cancel,
                 # expiry auto-refund, approve-before-expiry, render sanitize
```

## How to deploy / use (exact commands)

Testnet only in this repo. You need a testnet key funded from the faucet:
https://faucet.gno.land

```bash
# 1. Deploy (Onyx only, chain-id pinned in the script):
ADDR=<your-g1-address> KEY=<your-gnokey-name> ./realm/deploy.sh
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

Realms are immutable — a fix means a new path (`.../tavern/v2`).

## Layout

```
README.md                  # this file
realm/
  gnomod.toml              # module gno.land/r/<deploy-address>/tavern
  tavern.gno               # realm v1
  tavern_test.gno          # 11 unit tests for the state machine
  deploy.sh                # testnet deploy + smoke test (Onyx only)
frontend/
  src/gno.ts               # GnoJSONRPCProvider client + parsing
  src/App.tsx              # read-only board UI
  src/index.css            # tavern styling
```

Deploy wallet (testnet only): `g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g`

## What's Next

- **Mainnet deploy** on `gnoland-1` with the same realm code as soon as
  deployment GNOT is available, then add the mainnet gnoweb link to the
  DoraHacks submission.
- Wallet writes in the frontend via Adena, so posting/submitting no
  longer needs the gnoweb Actions tab.
- Multi-prize splits (pay 2nd/3rd place from one escrow) and GRC20
  bounties in a v2 realm.
- Reputation: poster/hunter history read from on-chain outcomes.

## Concept note — idea collision

A near-identical entry already lives on Onyx: `tavernquests` (quest &
bounty board with GNOT escrow, claim → submit → approve/reject). This
board differs by open multi-hunter submissions (no claim lock), an
explicit reject-and-reopen flow, and **bounty expiry + auto-refund**:
every bounty has a poster-chosen lifetime in blocks, and anyone can call
`ExpireBounty` after expiry to return the escrow to the poster, so no
escrow is ever stuck. `tavernquests` has no expiry mechanism.
