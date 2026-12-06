import { sql } from "drizzle-orm";
import { db } from "@/db";
import { analyticsEvent } from "@/lib/event-schema";
import { body, rateWindow, sameOrigin } from "@/lib/request";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  let payload: unknown;
  try {
    payload = await body(req, 4096);
  } catch {
    return new Response(null, { status: 400 });
  }
  const event = analyticsEvent.safeParse(payload);
  if (!event.success) return new Response(null, { status: 400 });
  const client = db();
  const bucket = rateWindow(req, "events");
  if (!client || !bucket) return new Response(null, { status: 503 });
  const { id, session, visitor, type, element, page, source, device, utm } =
    event.data;
  try {
    // One Neon request reserves capacity and persists the event atomically.
    const result = await client.execute(sql`
      WITH seen AS (SELECT 1 FROM analytics_events WHERE id = ${id}::uuid),
      allowed AS (
        INSERT INTO rate_buckets (id,count,expires_at)
        SELECT ${bucket.id},1,${bucket.expiresAt.toISOString()}::timestamptz
        WHERE NOT EXISTS (SELECT 1 FROM seen)
        ON CONFLICT (id) DO UPDATE SET count=rate_buckets.count+1
        WHERE rate_buckets.count<180
        RETURNING 1
      ), recorded AS (
        INSERT INTO analytics_events (id,session,visitor,type,element,page,source,device,utm)
        SELECT ${id}::uuid,${session}::uuid,${visitor}::uuid,${type},${element},${page},${source},${device},${JSON.stringify(utm)}::jsonb
        FROM allowed
        ON CONFLICT (id) DO NOTHING
      )
      SELECT 1 FROM allowed UNION ALL SELECT 1 FROM seen`);
    return new Response(null, { status: result.rows.length ? 204 : 429 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
