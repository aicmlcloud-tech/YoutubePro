import ytdl from "@distube/ytdl-core";

export const MAX_DURATION_SECONDS = 20 * 60;

export type VideoInfo = {
  id: string;
  title: string;
  author: string;
  durationSec: number;
  thumbnail: string;
};

export function buildYtdlAgent() {
  // Two ways to supply cookies (helpful when YouTube blocks server IPs):
  //   1. YOUTUBE_COOKIES_JSON: a JSON array exported from a "cookies.txt"
  //      browser extension, e.g.
  //      `[{"name":"VISITOR_INFO1_LIVE","value":"abc","domain":".youtube.com"}]`
  //   2. YOUTUBE_COOKIE: a raw `Cookie:` header string copied from devtools,
  //      e.g. `VISITOR_INFO1_LIVE=abc; SID=xyz`
  const json = process.env.YOUTUBE_COOKIES_JSON;
  if (json) {
    try {
      const parsed = JSON.parse(json) as Array<Record<string, unknown>>;
      // Cast through `unknown` because @distube/ytdl-core types expect
      // tough-cookie Cookie instances, but the runtime accepts plain objects.
      return ytdl.createAgent(parsed as unknown as never);
    } catch (err) {
      console.warn("[youtube] Failed to parse YOUTUBE_COOKIES_JSON:", err);
    }
  }

  const raw = process.env.YOUTUBE_COOKIE;
  if (raw) {
    const cookies = raw.split(";").map((part) => {
      const [name, ...rest] = part.trim().split("=");
      return { name, value: rest.join("="), domain: ".youtube.com" };
    });
    return ytdl.createAgent(cookies as unknown as never);
  }

  return undefined;
}

export async function fetchVideoInfo(url: string): Promise<VideoInfo> {
  const agent = buildYtdlAgent();
  const info = await ytdl.getInfo(url, agent ? { agent } : undefined);
  const details = info.videoDetails;

  const thumbnails = details.thumbnails ?? [];
  const thumbnail =
    thumbnails.length > 0
      ? thumbnails[thumbnails.length - 1].url
      : `https://i.ytimg.com/vi/${details.videoId}/hqdefault.jpg`;

  return {
    id: details.videoId,
    title: details.title,
    author: details.author?.name ?? "Unknown",
    durationSec: Number(details.lengthSeconds) || 0,
    thumbnail,
  };
}

export function isValidYoutubeUrl(url: string): boolean {
  try {
    return ytdl.validateURL(url);
  } catch {
    return false;
  }
}

export function sanitizeFilename(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120) || "audio";
}
