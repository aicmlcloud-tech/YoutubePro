import { NextResponse, type NextRequest } from "next/server";
import {
  fetchVideoInfo,
  isValidYoutubeUrl,
  MAX_DURATION_SECONDS,
} from "@/lib/youtube";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`info:${getClientKey(request)}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const url =
    typeof body === "object" && body !== null && "url" in body
      ? String((body as { url: unknown }).url)
      : "";

  if (!url || !isValidYoutubeUrl(url)) {
    return NextResponse.json(
      { error: "Please enter a valid YouTube URL." },
      { status: 400 },
    );
  }

  try {
    const info = await fetchVideoInfo(url);
    const tooLong = info.durationSec > MAX_DURATION_SECONDS;
    return NextResponse.json({
      ...info,
      tooLong,
      maxDurationSec: MAX_DURATION_SECONDS,
    });
  } catch (err) {
    console.error("[/api/info] failed", err);
    return NextResponse.json(
      {
        error:
          "Could not fetch video info. The video may be private, age-restricted, region-locked, or YouTube may be blocking this server.",
      },
      { status: 502 },
    );
  }
}
