import { config } from "../config";
import { decodeResults, type Raw } from "./amino";

interface AbciResponse {
  result?: {
    response?: {
      ResponseBase?: { Error?: unknown; Data?: string | null; Log?: string };
    };
  };
  error?: { message?: string; data?: string };
}

const utf8ToBase64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const base64ToUtf8 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

async function abciQuery(path: string, data: string): Promise<string> {
  const res = await fetch(config.rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "abci_query",
      params: { path, data: utf8ToBase64(data) },
    }),
  });
  if (!res.ok) throw new Error(`RPC ${res.status}`);
  const body = (await res.json()) as AbciResponse;
  if (body.error) throw new Error(body.error.data || body.error.message || "RPC error");
  const base = body.result?.response?.ResponseBase;
  if (!base) throw new Error("malformed RPC response");
  if (base.Error) throw new Error(cleanError(base.Log || "query failed"));
  return base.Data ? base64ToUtf8(base.Data) : "";
}

/** Evaluates `expr` in the MintQuest realm and returns the decoded results. */
export async function qeval(expr: string): Promise<Raw[]> {
  const out = await abciQuery("vm/qeval_json", `${config.pkgPath}.${expr}`);
  return decodeResults(out);
}

/** Go string literal for a query expression. Inputs are symbols and bech32 addresses. */
export const lit = (s: string) => JSON.stringify(s);

/** Pulls the realm's panic message out of a VM log or wallet error. */
export function cleanError(msg: string): string {
  const m = msg.match(/mintquest: [^\n"]+/);
  if (m) return m[0].replace(/^mintquest: /, "");
  return msg.split("\n")[0].slice(0, 200);
}
