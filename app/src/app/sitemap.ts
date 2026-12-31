import type { MetadataRoute } from "next";
import { env, supabaseAnonKey } from "@/lib/env";
import { site } from "@/lib/site";

export const revalidate = 3600;

async function collegeUrls(): Promise<MetadataRoute.Sitemap> {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !supabaseAnonKey) return [];
  try {
    const res = await fetch(
      `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/colleges?select=slug,updated_at&is_published=eq.true&limit=500`,
      {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        next: { revalidate: 3600 },
      },
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as { slug: string; updated_at?: string }[];
    return rows.map((r) => ({
      url: `${site.url}/colleges/${r.slug}`,
      lastModified: r.updated_at ? new Date(r.updated_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const base: MetadataRoute.Sitemap = [
    { url: `${site.url}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/colleges`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${site.url}/register`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site.url}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];
  return [...base, ...(await collegeUrls())];
}
