import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://crm-pro-ai.vercel.app";

  const staticRoutes = [
    { url: base, priority: 1.0, changeFrequency: "weekly" as const },
    { url: `${base}/pricing`, priority: 0.9, changeFrequency: "weekly" as const },
    { url: `${base}/features`, priority: 0.8, changeFrequency: "monthly" as const },
    { url: `${base}/use-cases`, priority: 0.8, changeFrequency: "monthly" as const },
    { url: `${base}/hub`, priority: 0.8, changeFrequency: "monthly" as const },
    { url: `${base}/ai-agents`, priority: 0.8, changeFrequency: "monthly" as const },
    { url: `${base}/demo`, priority: 0.9, changeFrequency: "monthly" as const },
    { url: `${base}/login`, priority: 0.7, changeFrequency: "yearly" as const },
    { url: `${base}/legal/terms`, priority: 0.3, changeFrequency: "yearly" as const },
    { url: `${base}/legal/privacy`, priority: 0.3, changeFrequency: "yearly" as const },
    { url: `${base}/legal/cookies`, priority: 0.3, changeFrequency: "yearly" as const },
    { url: `${base}/legal/data-processing`, priority: 0.3, changeFrequency: "yearly" as const },
  ];

  return staticRoutes.map(({ url, priority, changeFrequency }) => ({
    url,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));
}
