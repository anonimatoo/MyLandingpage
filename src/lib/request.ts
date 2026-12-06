import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { db } from "@/db";
import { rateBuckets } from "@/db/schema";
import { sql } from "drizzle-orm";
import { siteUrl } from "./site";

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;
  if (!origin) return false;
  // Next may reconstruct request.url from the bind address behind a reverse proxy.
  if (fetchSite === "same-origin") {
    try {
      const source = new URL(origin);
      if (
        ["http:", "https:"].includes(source.protocol) &&
        source.host === request.headers.get("host")
      )
        return true;
    } catch {
      return false;
    }
  }
  const preview = process.env.VERCEL_URL
    ? "https://" + process.env.VERCEL_URL
    : undefined;
  return [
    new URL(request.url).origin,
    siteUrl(),
    preview,
    process.env.PREVIEW_ORIGIN,
  ].includes(origin);
}
export async function body(request: Request, max = 8192) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new Error("JSON esperado");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Corpo ausente");
  const decoder = new TextDecoder();
  let size = 0,
    value = "";
  for (;;) {
    const next = await reader.read();
    if (next.done) break;
    size += next.value.length;
    if (size > max) {
      await reader.cancel();
      throw new Error("Limite do corpo");
    }
    value += decoder.decode(next.value, { stream: true });
  }
  return JSON.parse(value + decoder.decode()) as unknown;
}
export function rateWindow(
  request: Request,
  scope: string,
  period = 60_000,
  global = false,
) {
  const secret = process.env.RATE_LIMIT_SECRET || process.env.AUTH_SECRET;
  if (!secret) return null;
  const forwarded =
    process.env.VERCEL === "1"
      ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()
      : undefined;
  const identity = global
    ? "global"
    : forwarded && isIP(forwarded)
      ? forwarded
      : "shared";
  const window = Math.floor(Date.now() / period);
  const id = createHmac("sha256", secret)
    .update(scope + "|" + window + "|" + identity)
    .digest("hex");
  return { id, expiresAt: new Date((window + 2) * period) };
}
export async function limited(
  request: Request,
  scope: string,
  max: number,
  period = 60_000,
  global = false,
) {
  const client = db();
  const bucket = rateWindow(request, scope, period, global);
  if (!client || !bucket) return null;
  const [state] = await client
    .insert(rateBuckets)
    .values({ ...bucket, count: 1 })
    .onConflictDoUpdate({
      target: rateBuckets.id,
      set: { count: sql`${rateBuckets.count}+1` },
      setWhere: sql`${rateBuckets.count}<${max}`,
    })
    .returning({ count: rateBuckets.count });
  return !state;
}
export const json = (message: string, status = 200) =>
  Response.json({ message }, { status });
