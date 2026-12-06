# Tavern Bounty Board — read-only frontend

Vite + React + TypeScript static site for the Tavern Bounty Board realm
on the Gno.land Onyx testnet. It polls the realm every 15 seconds via
`@gnolang/gno-js-client` v4 and shows open bounties, escrow totals,
submission counts, and expiry countdowns, with a link from each bounty
to its gnoweb page.

- Realm: `gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern`
- RPC: `https://rpc.onyx.testnets.gno.land:443`
- Live board: https://onyx.testnets.gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build -> dist/
npm run preview  # serve the production build locally
```

## Read-only by design

Posting, submitting, and approving happen on-chain via the realm's
Actions tab on gnoweb with the Adena wallet. This page never asks for a
key, never signs anything, and contains no wallet code.

## Verified

- `npm run build` passes (Vite 8, React 19, TS).
- The exact client calls (`ListBounties()`, `EscrowTotal()`,
  `BountyCount()`, `GetSubmissions(2)`, `getBlockNumber()`) were run
  against the live public Onyx RPC and return the real on-chain values
  (3 bounties, 6,000,000 ugnot escrowed, 1 submission on bounty #2).
- The production bundle serves correctly (`dist/index.html` + JS).
- Not yet rendered in a real browser on the build VM (no local Chrome)
  — do one visual check before recording the demo video.
