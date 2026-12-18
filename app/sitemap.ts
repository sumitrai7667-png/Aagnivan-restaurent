import type { MetadataRoute } from "next";
import { all } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** Static routes + every published dish. Private areas are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: Array<{ path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }> = [
    { path: "/", priority: 1, changeFrequency: "daily" },
    { path: "/menu", priority: 0.9, changeFrequency: "daily" },
    { path: "/order", priority: 0.9, changeFrequency: "weekly" },
    { path: "/reservations", priority: 0.8, changeFrequency: "weekly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/gallery", priority: 0.5, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
    { path: "/faq", priority: 0.4, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
    { path: "/refund-policy", priority: 0.2, changeFrequency: "yearly" },
    { path: "/credits", priority: 0.1, changeFrequency: "yearly" },
  ];

  const items = all<{ slug: string; updated_at: string }>(
    `SELECT slug, updated_at FROM menu_items WHERE is_archived = 0 AND is_available = 1`
  );

  const settings = getSettings();

  return [
    ...staticRoutes.map((route) => ({
      url: `${base}${route.path}`,
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: settings.setup_complete === 1 ? route.priority : route.priority * 0.5,
    })),
    ...items.map((item) => ({
      url: `${base}/menu/${item.slug}`,
      lastModified: item.updated_at ? new Date(item.updated_at.replace(" ", "T") + "Z") : now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
