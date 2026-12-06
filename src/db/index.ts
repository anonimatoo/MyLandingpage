import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  try {
    const target = new URL(url);
    if (
      !["postgres:", "postgresql:"].includes(target.protocol) ||
      !target.hostname ||
      !target.username ||
      !target.pathname.slice(1)
    )
      return null;
    return drizzle(neon(url), { schema });
  } catch {
    return null;
  }
}
