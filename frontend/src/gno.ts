import { GnoJSONRPCProvider } from "@gnolang/gno-js-client";

export const RPC_URL = "https://rpc.onyx.testnets.gno.land:443";
export const REALM_PATH =
  "gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern";
export const GNOWEB_URL =
  "https://onyx.testnets.gno.land/r/g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g/tavern";
export const DEPLOY_ADDRESS =
  "g1mm2telvzvhy68uhclhsu4xmwrn3p0srt663x3g";

export interface Bounty {
  id: number;
  poster: string;
  status: string;
  amountUgnot: number;
  submissions: number;
  title: string;
  expiresAt: number;
}

export interface Submission {
  hunter: string;
  proof: string;
}

let providerPromise: Promise<GnoJSONRPCProvider> | null = null;

export function getProvider(): Promise<GnoJSONRPCProvider> {
  if (!providerPromise) {
    providerPromise = GnoJSONRPCProvider.create(RPC_URL);
  }
  return providerPromise;
}

/**
 * evaluateExpression returns the Gno string value. Depending on the
 * client version it may arrive as the raw value or wrapped in Gno's
 * printed form: ("<go-quoted string>" string). Unwrap both.
 */
export function unwrapGnoString(raw: string): string {
  const m = raw.match(/^\("(.*)" string\)$/s);
  if (m) {
    try {
      return JSON.parse(`"${m[1]}"`);
    } catch {
      return m[1].replace(/\\n/g, "\n").replace(/\\"/g, '"');
    }
  }
  return raw;
}

export function parseBounties(listRaw: string): Bounty[] {
  const text = unwrapGnoString(listRaw).trim();
  if (!text || text.startsWith("No bounties yet")) return [];
  return text
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const [id, poster, status, amount, submissions, title, expiresAt] =
        line.split("|");
      return {
        id: Number(id),
        poster,
        status,
        amountUgnot: Number(amount),
        submissions: Number(submissions),
        title,
        expiresAt: Number(expiresAt),
      };
    });
}

export function parseSubmissions(raw: string): Submission[] {
  const text = unwrapGnoString(raw).trim();
  if (!text || text.startsWith("No submissions yet")) return [];
  return text
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const sep = line.indexOf("|");
      return { hunter: line.slice(0, sep), proof: line.slice(sep + 1) };
    });
}

export interface BoardData {
  bounties: Bounty[];
  escrowUgnot: number;
  bountyCount: number;
  height: number;
  submissionsByBounty: Record<number, Submission[]>;
}

export async function fetchBoard(): Promise<BoardData> {
  const provider = await getProvider();
  const [listRaw, escrowRaw, countRaw, height] = await Promise.all([
    provider.evaluateExpression(REALM_PATH, "ListBounties()"),
    provider.evaluateExpression(REALM_PATH, "EscrowTotal()"),
    provider.evaluateExpression(REALM_PATH, "BountyCount()"),
    provider.getBlockNumber(),
  ]);
  const bounties = parseBounties(listRaw);
  const escrowUgnot = Number(unwrapGnoString(escrowRaw).replace(/[^0-9-]/g, ""));
  const bountyCount = Number(unwrapGnoString(countRaw).replace(/[^0-9]/g, ""));
  const submissionsByBounty: Record<number, Submission[]> = {};
  await Promise.all(
    bounties
      .filter((b) => b.submissions > 0)
      .map(async (b) => {
        const raw = await provider.evaluateExpression(
          REALM_PATH,
          `GetSubmissions(${b.id})`,
        );
        submissionsByBounty[b.id] = parseSubmissions(raw);
      }),
  );
  return { bounties, escrowUgnot, bountyCount, height, submissionsByBounty };
}

export function ugnotToGnot(ugnot: number): string {
  return (ugnot / 1_000_000).toLocaleString("en-US", {
    maximumFractionDigits: 6,
  });
}

export function shortAddress(addr: string): string {
  if (!addr || addr.length < 12) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

/** Onyx blocks land roughly every ~5s; expiry times are estimates. */
export function blocksToApprox(blocks: number): string {
  if (blocks <= 0) return "expired";
  const seconds = blocks * 5;
  if (seconds < 3600) return `~${Math.round(seconds / 60)} min`;
  if (seconds < 86400) return `~${(seconds / 3600).toFixed(1)} hours`;
  return `~${(seconds / 86400).toFixed(1)} days`;
}
