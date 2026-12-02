import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup", "/privacy", "/terms", "/cookies"],
        disallow: [
          "/admin/",
          "/api/",
          "/dashboard",
          "/rewards",
          "/profile",
          "/leaderboard",
          "/my-level",
          "/notifications",
          "/mock-survey/",
          "/feedback/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
