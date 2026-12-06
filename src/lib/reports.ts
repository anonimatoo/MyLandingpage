import { sql } from "drizzle-orm";
import { db } from "@/db";

export const period = (raw?: string) =>
  [7, 30, 90].includes(Number(raw)) ? Number(raw) : 7;
export const timezone = "America/Sao_Paulo";
export const localDate = (date: Date) =>
  date.toLocaleString("pt-BR", { timeZone: timezone });
export async function analytics(days: number) {
  const client = db();
  if (!client) return null;
  const result = await client.execute(sql`
 WITH bounds AS (
  SELECT date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AS today
 ), recent AS (
  SELECT *, created_at AT TIME ZONE 'America/Sao_Paulo' AS local
  FROM analytics_events
  WHERE created_at >= now() - interval '90 days' AND created_at <= now()
 ), ranges AS (
  SELECT today, date_trunc('month',today) AS month, today-(${days}::int-1)*interval '1 day' AS start FROM bounds
 ), groups AS (
  SELECT type, CASE WHEN type='view' THEN coalesce(nullif(utm->>'utm_source',''),nullif(source,''),'Direto') ELSE element END AS name, count(*)::int AS count
  FROM recent,ranges WHERE local>=start AND type IN ('service','tool','project','view','whatsapp','quote_click')
  GROUP BY 1,2
 ), daily AS (
  SELECT local::date AS day, count(*) FILTER(WHERE type='view')::int AS views,
   count(*) FILTER(WHERE type='whatsapp')::int AS whatsapp
  FROM recent,ranges WHERE local>=start GROUP BY 1
 ), trend AS (
  SELECT days.day::date::text AS day, coalesce(daily.views,0) AS views, coalesce(daily.whatsapp,0) AS whatsapp
  FROM ranges CROSS JOIN LATERAL generate_series(start,today,interval '1 day') AS days(day)
  LEFT JOIN daily ON daily.day=days.day::date
 )
 SELECT
  count(*) FILTER (WHERE type='view' AND local>=today)::int AS today,
  count(*) FILTER (WHERE type='view' AND local>=today-interval '6 days')::int AS week,
  count(*) FILTER (WHERE type='view' AND local>=month)::int AS month,
  count(*) FILTER (WHERE type='view' AND local>=start)::int AS views,
  CASE WHEN ${days}::int < 90 THEN
   count(*) FILTER (WHERE type='view' AND local<start AND local>=start-${days}::int*interval '1 day')::int
  END AS previous,
  count(DISTINCT session) FILTER (WHERE local>=start)::int AS sessions,
  count(DISTINCT visitor) FILTER (WHERE local>=start)::int AS visitors,
  count(*) FILTER (WHERE local>=start AND type IN ('click','whatsapp','service','project','learn','tool'))::int AS clicks,
  count(*) FILTER (WHERE local>=start AND type='whatsapp')::int AS whatsapp,
  count(*) FILTER (WHERE local>=start AND type='whatsapp' AND element='promocao')::int AS promotion_clicks,
  count(*) FILTER (WHERE local>=start AND type='whatsapp' AND element='orcamento')::int AS quote_clicks,
  (SELECT count(*)::int FROM quote_requests WHERE created_at >= ((SELECT start FROM ranges) AT TIME ZONE 'America/Sao_Paulo')) AS quotes,
  (SELECT coalesce(json_agg(trend ORDER BY day),'[]'::json) FROM trend) AS trend,
  (SELECT coalesce(json_agg(top_groups ORDER BY count DESC, name),'[]'::json) FROM (SELECT * FROM (SELECT groups.*, row_number() OVER (PARTITION BY type ORDER BY count DESC, name) AS rank FROM groups) ranked WHERE rank<=100) top_groups) AS groups
 FROM ranges LEFT JOIN recent ON true`);
  return result.rows[0] as unknown as {
    today: number;
    week: number;
    month: number;
    views: number;
    previous: number | null;
    sessions: number;
    visitors: number;
    clicks: number;
    whatsapp: number;
    promotion_clicks: number;
    quote_clicks: number;
    quotes: number;
    trend: { day: string; views: number; whatsapp: number }[];
    groups: { type: string; name: string; count: number }[];
  };
}
