import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  const origin = siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: origin ? "/" : undefined,
      disallow: origin ? ["/admin", "/api"] : "/",
    },
    sitemap: origin ? origin + "/sitemap.xml" : undefined,
  };
}
