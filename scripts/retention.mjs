import "dotenv/config";
import { neon } from "@neondatabase/serverless";
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
const days = Number(process.env.ANALYTICS_RETENTION_DAYS || 90);
if (!Number.isSafeInteger(days) || days < 1 || days > 90)
  throw new Error("ANALYTICS_RETENTION_DAYS deve ser um inteiro de 1 a 90.");
const sql = neon(process.env.DATABASE_URL);
await sql.transaction([
  sql`DELETE FROM analytics_events WHERE created_at < now() - make_interval(days => ${days})`,
  sql`DELETE FROM rate_buckets WHERE expires_at < now()`,
  sql`DELETE FROM page_scans WHERE expires_at < now()`,
]);
console.log(
  "Retenção de métricas e expiração de cache e contadores aplicadas.",
);
