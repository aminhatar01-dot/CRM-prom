import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = "https://crm-pro-ai.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/features", "/use-cases", "/hub", "/ai-agents", "/demo", "/login", "/legal/"],
        disallow: ["/dashboard", "/settings", "/inbox", "/contacts", "/onboarding", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
