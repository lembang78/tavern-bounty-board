import { useCallback, useEffect, useState } from "react";
import {
  blocksToApprox,
  fetchBoard,
  GNOWEB_URL,
  REALM_PATH,
  shortAddress,
  ugnotToGnot,
  type BoardData,
} from "./gno";

const POLL_MS = 15000;

const STATUS_LABEL: Record<string, string> = {
  open: "Open",
  submitted: "Submission pending",
  paid: "Paid",
  cancelled: "Cancelled",
  expired: "Expired",
};

export default function App() {
  const [board, setBoard] = useState<BoardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchBoard();
      setBoard(data);
      setError(null);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  const openCount =
    board?.bounties.filter(
      (b) => b.status === "open" || b.status === "submitted",
    ).length ?? 0;

  return (
    <div className="page">
      <header className="hero">
        <h1>🍺 Tavern Bounty Board</h1>
        <p className="tagline">
          Post a task, lock GNOT in escrow, and pay only when the work is
          approved. Every bounty has an expiry block — if it is still
          unfinished at expiry, anyone can call <code>ExpireBounty</code> and
          the escrow goes back to the poster. No escrow is ever stuck.
        </p>
        <p className="realm">
          Realm: <code>{REALM_PATH}</code> (Onyx testnet)
        </p>
      </header>

      <section className="stats">
        <div className="stat">
          <span className="stat-value">{board ? openCount : "…"}</span>
          <span className="stat-label">open bounties</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {board ? `${ugnotToGnot(board.escrowUgnot)} GNOT` : "…"}
          </span>
          <span className="stat-label">escrowed in total</span>
        </div>
        <div className="stat">
          <span className="stat-value">{board ? board.bountyCount : "…"}</span>
          <span className="stat-label">bounties posted</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {board ? board.height.toLocaleString("en-US") : "…"}
          </span>
          <span className="stat-label">current block height</span>
        </div>
      </section>

      <div className="toolbar">
        <button onClick={load} disabled={loading}>
          {loading ? "Refreshing…" : "↻ Refresh now"}
        </button>
        <span className="updated">
          {lastUpdated
            ? `Updated ${lastUpdated.toLocaleTimeString()} · polls every 15s`
            : ""}
        </span>
      </div>

      {error && (
        <div className="error">
          Could not reach the Onyx testnet: {error}. Check your connection
          and try refreshing.
        </div>
      )}

      {loading && !board && (
        <p className="loading">Loading the board from Onyx testnet…</p>
      )}

      {board && board.bounties.length === 0 && (
        <p className="empty">No bounties yet. Post the first one!</p>
      )}

      <main className="cards">
        {board?.bounties.map((b) => {
          const blocksLeft = b.expiresAt - board.height;
          const subs = board.submissionsByBounty[b.id] ?? [];
          return (
            <article key={b.id} className={`card status-${b.status}`}>
              <div className="card-head">
                <span className="bounty-id">#{b.id}</span>
                <span className={`badge badge-${b.status}`}>
                  {STATUS_LABEL[b.status] ?? b.status}
                </span>
              </div>
              <h2>{b.title}</h2>
              <p className="amount">
                {ugnotToGnot(b.amountUgnot)} GNOT escrowed
              </p>
              <p className="meta">
                Poster {shortAddress(b.poster)} · {b.submissions}{" "}
                submission{b.submissions === 1 ? "" : "s"}
              </p>
              <p className="meta">
                Expires at block {b.expiresAt.toLocaleString("en-US")} (
                {blocksLeft > 0
                  ? `${blocksLeft.toLocaleString("en-US")} blocks left, ${blocksToApprox(blocksLeft)}`
                  : "expired"}
                )
              </p>
              {subs.length > 0 && (
                <div className="submissions">
                  <h3>Submissions</h3>
                  {subs.map((s, i) => (
                    <p key={i} className="submission">
                      <span className="hunter">{shortAddress(s.hunter)}</span>
                      {": "}
                      {s.proof}
                    </p>
                  ))}
                </div>
              )}
              <a
                className="gnoweb-link"
                href={GNOWEB_URL}
                target="_blank"
                rel="noreferrer"
              >
                Open on gnoweb →
              </a>
            </article>
          );
        })}
      </main>

      <footer>
        <p>
          <strong>Read-only board.</strong> Posting, submitting and approving
          happen on-chain via the realm&apos;s Actions tab on gnoweb with the{" "}
          <a href="https://www.adena.app/" target="_blank" rel="noreferrer">
            Adena wallet
          </a>{" "}
          — this page never asks for a key or signs anything.
        </p>
        <p>
          Built for the Gnome Tavern hackathon (Gno.land × DoraHacks, Dec
          2026). Source realm:{" "}
          <a href={GNOWEB_URL} target="_blank" rel="noreferrer">
            {GNOWEB_URL}
          </a>
        </p>
      </footer>
    </div>
  );
}
