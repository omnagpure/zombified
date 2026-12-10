// robots.txt: tells search engines what they may visit.
// Private pages (writing, editing, your drafts) are kept out of search results.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/write", "/my-stories", "/login", "/auth/", "/stories/*/edit"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
