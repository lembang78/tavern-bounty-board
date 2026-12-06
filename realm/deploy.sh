#!/bin/sh
# Deploy the Tavern Bounty Board realm to the Onyx testnet (chain-id onyx-1).
#
# Usage:
#   ADDR=<g1-address> KEY=<gnokey name> ./deploy.sh
# Defaults: ADDR is the gnome-dev deploy key, KEY=gnome-dev.
#
# Prerequisites (Day 1 checklist):
#   1. The realm passes `gno test` locally (needs the Gno source tree;
#      see README.md "Day 1 blockers" — verified, 11 tests pass).
#   2. The deploy key is funded from the faucet: https://faucet.gno.land
#      (claim for $ADDR, then verify with `gnokey query bank/balances/$ADDR`).
#      A realm deploy costs gas + a storage deposit of 100 ugnot per byte
#      of code/state, so fund generously before deploying.
#   3. NEVER deploy to mainnet (gnoland-1). This script pins chain-id
#      onyx-1 and the Onyx RPC; do not change them to mainnet values.
#
# KNOWN ISSUE (on the original build VM only): gnokey there cannot reach
# the Onyx RPC directly (egress proxy; tm2 client ignores proxy env), so
# deploys from that VM went through a local JSON-RPC bridge. On any
# machine with direct internet, run this script as-is against the
# default public RPC. Alternatively deploy through the Adena wallet /
# gnoweb.
# NOTE: deploy with -simulate skip — simulation of this realm uses
# ~32M gas and can time out; gas-wanted 40000000 is set from the one
# successful simulation (gas used 32070132).
set -eu

ADDR="${ADDR:-g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g}"
KEY="${KEY:-gnome-dev}"
RPC="${RPC:-https://rpc.onyx.testnets.gno.land:443}"
CHAIN="${CHAIN:-onyx-1}"
PKGPATH="gno.land/r/$ADDR/tavern"
PKGDIR="$(cd "$(dirname "$0")" && pwd)"

echo "Deploying $PKGPATH to $CHAIN via $RPC"
echo "Balance check:"
gnokey query "bank/balances/$ADDR" -remote "$RPC"

gnokey maketx addpkg \
  -pkgpath "$PKGPATH" -pkgdir "$PKGDIR" \
  -gas-fee 200000ugnot -gas-wanted 40000000 \
  -max-deposit 5000000ugnot -simulate skip \
  -chainid "$CHAIN" -remote "$RPC" "$KEY"

echo "Waiting for the package to activate..."
sleep 15

echo "Smoke test — read-only calls (no gas):"
gnokey query vm/qeval -data "$PKGPATH.BountyCount()" -remote "$RPC"
gnokey query vm/qrender -data "$PKGPATH:" -remote "$RPC"

echo "Live at: https://onyx.testnets.gno.land/r/$ADDR/tavern"
echo "Also:    https://latest.testnets.gno.land/r/$ADDR/tavern"
