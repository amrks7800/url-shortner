import { db, urls, clicks } from "@/db";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

function parseUserAgent(uaString: string | null) {
  if (!uaString) {
    return { browser: "Unknown", device: "Desktop" };
  }

  let browser = "Other";
  if (uaString.includes("Firefox/")) browser = "Firefox";
  else if (uaString.includes("Edg/")) browser = "Edge";
  else if (uaString.includes("Chrome/")) browser = "Chrome";
  else if (uaString.includes("Safari/")) browser = "Safari";
  else if (uaString.includes("MSIE ") || uaString.includes("Trident/")) browser = "IE";

  let device = "Desktop";
  const lowerUA = uaString.toLowerCase();
  if (lowerUA.includes("mobi") || lowerUA.includes("iphone") || lowerUA.includes("android")) {
    device = "Mobile";
  } else if (lowerUA.includes("ipad") || lowerUA.includes("tablet")) {
    device = "Tablet";
  }

  return { browser, device };
}

function parseReferrer(referrerUrl: string | null): string {
  if (!referrerUrl) return "Direct";
  try {
    const url = new URL(referrerUrl);
    const host = url.hostname.replace("www.", "");
    if (host.includes("t.co") || host.includes("twitter.com") || host.includes("x.com")) return "Twitter/X";
    if (host.includes("github.com")) return "GitHub";
    if (host.includes("facebook.com") || host.includes("fb.me")) return "Facebook";
    if (host.includes("linkedin.com")) return "LinkedIn";
    if (host.includes("google.com")) return "Google";
    if (host.includes("youtube.com") || host.includes("youtu.be")) return "YouTube";
    if (host.includes("reddit.com")) return "Reddit";
    return host;
  } catch {
    return "Direct";
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  if (!code) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  try {
    // Retrieve URL mapping
    const [urlRecord] = await db
      .select()
      .from(urls)
      .where(eq(urls.shortCode, code))
      .limit(1);

    if (!urlRecord) {
      return NextResponse.redirect(new URL("/?error=notfound", request.url));
    }

    // Capture visitor information from headers
    const reqHeaders = await headers();
    const userAgentStr = reqHeaders.get("user-agent");
    const referrerStr = reqHeaders.get("referer");
    const country =
      reqHeaders.get("x-vercel-ip-country") ||
      reqHeaders.get("cf-ipcountry") ||
      reqHeaders.get("x-country-code") ||
      "Unknown";

    const { browser, device } = parseUserAgent(userAgentStr);
    const referrer = parseReferrer(referrerStr);

    // Save click events in parallel
    await Promise.all([
      db
        .update(urls)
        .set({ clicksCount: urlRecord.clicksCount + 1 })
        .where(eq(urls.id, urlRecord.id)),
      db.insert(clicks).values({
        urlId: urlRecord.id,
        referrer,
        browser,
        device,
        country,
      }),
    ]);

    return NextResponse.redirect(urlRecord.originalUrl, 307);
  } catch (err) {
    console.error("Redirection routing error:", err);
    return NextResponse.redirect(new URL("/", request.url));
  }
}
