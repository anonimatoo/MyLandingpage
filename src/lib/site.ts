import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { siteContent } from "@/db/schema";
import { defaults, pageSchema } from "./content";

export function siteUrl() {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")
    return undefined;
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || "");
    return ["http:", "https:"].includes(url.protocol) ? url.origin : undefined;
  } catch {
    return undefined;
  }
}
const readPublishedSite = unstable_cache(
  async (namespace: string) => {
    if (!namespace) return defaults;
    const row = await db()?.query.siteContent.findFirst({
      where: eq(siteContent.id, 1),
    });
    const parsed = pageSchema.safeParse(row?.published);
    return parsed.success ? parsed.data : defaults;
  },
  ["cs-site-content-v2"],
  { tags: ["cs-site"], revalidate: 60 },
);

export async function readSite() {
  const connection = process.env.DATABASE_URL;
  if (!connection) return defaults;
  try {
    const url = new URL(connection);
    const namespace = createHash("sha256")
      .update(url.hostname + url.port + url.pathname)
      .digest("hex");
    return await readPublishedSite(namespace);
  } catch {
    console.warn("Conteúdo publicado temporariamente indisponível.");
    return defaults;
  }
}
