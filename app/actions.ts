"use server";

import { revalidatePath } from "next/cache";
import { db, urls, clicks } from "@/db";
import { eq, desc, sql } from "drizzle-orm";

// Helper to generate a unique short code
function generateRandomCode(length = 6): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Fetch the title of a webpage with a timeout
async function fetchPageTitle(targetUrl: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 seconds timeout

    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      next: { revalidate: 3600 },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return new URL(targetUrl).hostname;
    }

    const html = await response.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

    if (titleMatch && titleMatch[1]) {
      return titleMatch[1]
        .trim()
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .substring(0, 100); // Limit title length
    }

    return new URL(targetUrl).hostname;
  } catch (err) {
    try {
      return new URL(targetUrl).hostname;
    } catch {
      return "External Link";
    }
  }
}

export type ShortenResponse =
  | { success: true; data: typeof urls.$inferSelect }
  | { success: false; error: string };

// List of reserved routes we shouldn't allow as aliases
const RESERVED_WORDS = new Set(["api", "static", "db", "favicon.ico", "vercel.svg", "next.svg"]);

export async function shortenUrl(input: {
  originalUrl: string;
  customAlias?: string;
}): Promise<ShortenResponse> {
  const { originalUrl: originalUrlInput, customAlias: customAliasInput } = input;

  if (!originalUrlInput) {
    return { success: false, error: "URL is required" };
  }

  // Format and validate URL
  let formattedUrl = originalUrlInput.trim();
  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = "https://" + formattedUrl;
  }

  try {
    new URL(formattedUrl);
  } catch {
    return { success: false, error: "Please enter a valid URL structure" };
  }

  let shortCode = "";

  if (customAliasInput) {
    // Sanitize custom alias
    const sanitizedAlias = customAliasInput.trim().replace(/[^a-zA-Z0-9-_]/g, "");

    if (sanitizedAlias.length < 3) {
      return { success: false, error: "Custom alias must be at least 3 characters" };
    }
    if (RESERVED_WORDS.has(sanitizedAlias.toLowerCase())) {
      return { success: false, error: "This alias is reserved and cannot be used" };
    }

    // Check if alias is already taken
    const existing = await db.select().from(urls).where(eq(urls.shortCode, sanitizedAlias)).limit(1);
    if (existing.length > 0) {
      return { success: false, error: "Custom alias is already in use" };
    }

    shortCode = sanitizedAlias;
  } else {
    // Generate random code, ensuring uniqueness
    let attempts = 0;
    let code = "";
    let isUnique = false;

    while (!isUnique && attempts < 5) {
      code = generateRandomCode(6);
      const existing = await db.select().from(urls).where(eq(urls.shortCode, code)).limit(1);
      if (existing.length === 0) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      return { success: false, error: "Failed to generate a unique short URL. Please try again." };
    }

    shortCode = code;
  }

  try {
    // Fetch title in background/server
    const title = await fetchPageTitle(formattedUrl);

    // Save to DB
    const [result] = await db
      .insert(urls)
      .values({
        shortCode,
        originalUrl: formattedUrl,
        title,
      })
      .returning();

    revalidatePath("/");
    return { success: true, data: result };
  } catch (err: unknown) {
    console.error("Shortening error:", err);
    const msg = err instanceof Error ? err.message : "An unexpected error occurred while saving.";
    return { success: false, error: msg };
  }
}

export async function deleteUrl(id: number): Promise<{ success: boolean; error?: string }> {
  try {
    await db.delete(urls).where(eq(urls.id, id));
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to delete link";
    return { success: false, error: msg };
  }
}

// Interface for analytics return
export interface AnalyticsData {
  urlInfo: {
    title: string | null;
    originalUrl: string;
    shortCode: string;
    clicksCount: number;
    createdAt: string;
  };
  referrers: { name: string; count: number }[];
  devices: { name: string; count: number }[];
  browsers: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  clicksOverTime: { date: string; count: number }[];
}

export async function getUrlAnalytics(urlId: number): Promise<AnalyticsData | null> {
  try {
    const [urlInfo] = await db.select().from(urls).where(eq(urls.id, urlId)).limit(1);
    if (!urlInfo) return null;

    const allClicks = await db
      .select()
      .from(clicks)
      .where(eq(clicks.urlId, urlId))
      .orderBy(desc(clicks.clickedAt));

    // Aggregate stats
    const referrerMap: Record<string, number> = {};
    const deviceMap: Record<string, number> = {};
    const browserMap: Record<string, number> = {};
    const countryMap: Record<string, number> = {};
    const timeMap: Record<string, number> = {};

    allClicks.forEach((click) => {
      // Referrers
      const ref = click.referrer || "Direct";
      referrerMap[ref] = (referrerMap[ref] || 0) + 1;

      // Devices
      const dev = click.device || "Desktop";
      deviceMap[dev] = (deviceMap[dev] || 0) + 1;

      // Browsers
      const br = click.browser || "Unknown";
      browserMap[br] = (browserMap[br] || 0) + 1;

      // Countries
      const co = click.country || "Unknown";
      countryMap[co] = (countryMap[co] || 0) + 1;

      // Clicks Over Time (format YYYY-MM-DD)
      const dateStr = new Date(click.clickedAt).toISOString().split("T")[0];
      timeMap[dateStr] = (timeMap[dateStr] || 0) + 1;
    });

    // Helper to convert Record to sorted arrays
    const toSortedArray = (record: Record<string, number>) =>
      Object.entries(record)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

    return {
      urlInfo: {
        title: urlInfo.title,
        originalUrl: urlInfo.originalUrl,
        shortCode: urlInfo.shortCode,
        clicksCount: urlInfo.clicksCount,
        createdAt: urlInfo.createdAt.toISOString(),
      },
      referrers: toSortedArray(referrerMap),
      devices: toSortedArray(deviceMap),
      browsers: toSortedArray(browserMap),
      countries: toSortedArray(countryMap),
      clicksOverTime: Object.entries(timeMap)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-7), // Last 7 days with traffic
    };
  } catch (err) {
    console.error("Failed to load analytics:", err);
    return null;
  }
}
