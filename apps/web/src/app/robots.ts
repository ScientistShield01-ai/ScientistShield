import type { MetadataRoute } from "next";

/**
 * Prevents search engine indexing of authenticated workspace, module, and administrative routes
 * while allowing public marketing & studio showcase indexing (Section 20).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/fitness", "/login", "/register"],
        disallow: ["/dashboard", "/dashboard/*", "/api/*"],
      },
    ],
    sitemap: "https://scientistshield.com/sitemap.xml",
  };
}
