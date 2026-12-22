import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private manage/review links must never be indexed. The staff area (/intern)
      // is deliberately NOT listed here (robots.txt is public and would reveal it);
      // it carries a noindex meta tag instead.
      disallow: ["/booking/", "/review/"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
