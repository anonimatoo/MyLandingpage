import "dotenv/config";
import { neon } from "@neondatabase/serverless";
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
const sql = neon(process.env.DATABASE_URL);
await sql.transaction([
  sql`DELETE FROM analytics_events WHERE created_at < now() - interval '90 days'`,
  sql`DELETE FROM rate_buckets WHERE expires_at < now()`,
  sql`DELETE FROM page_scans WHERE expires_at < now()`,
]);
console.log(
  "Retenção de métricas e expiração de cache e contadores aplicadas.",
);
