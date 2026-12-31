import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/colleges", "/login", "/register"],
      disallow: [
        "/admin",
        "/api/",
        "/dashboard",
        "/mentor",
        "/ai",
        "/resume",
        "/roadmap",
        "/interviews",
        "/community",
        "/discussions",
        "/notifications",
        "/onboarding",
        "/profile",
        "/auth/",
        "/forgot-password",
        "/reset-password",
      ],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
