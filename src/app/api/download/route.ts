import { Readable } from "node:stream";
import { type NextRequest } from "next/server";
import ytdl from "@distube/ytdl-core";
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import {
  buildYtdlAgent,
  isValidYoutubeUrl,
  MAX_DURATION_SECONDS,
  sanitizeFilename,
} from "@/lib/youtube";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

function errorResponse(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request: NextRequest) {
  const limit = checkRateLimit(`dl:${getClientKey(request)}`);
  if (!limit.allowed) {
    return new Response(
      `Rate limit exceeded. Try again in ${limit.retryAfterSec}s.`,
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSec),
          "Content-Type": "text/plain; charset=utf-8",
        },
      },
    );
  }

  const url = request.nextUrl.searchParams.get("url");
  if (!url || !isValidYoutubeUrl(url)) {
    return errorResponse("Invalid YouTube URL", 400);
  }

  let info: ytdl.videoInfo;
  const agent = buildYtdlAgent();
  try {
    info = await ytdl.getInfo(url, agent ? { agent } : undefined);
  } catch (err) {
    console.error("[/api/download] getInfo failed", err);
    return errorResponse(
      "Could not fetch video info. It may be private, age-restricted, or YouTube is blocking this server.",
      502,
    );
  }

  const durationSec = Number(info.videoDetails.lengthSeconds) || 0;
  if (durationSec > MAX_DURATION_SECONDS) {
    return errorResponse(
      `Video too long (${durationSec}s). Max allowed is ${MAX_DURATION_SECONDS}s.`,
      400,
    );
  }
  if (info.videoDetails.isLiveContent) {
    return errorResponse("Live streams cannot be downloaded.", 400);
  }

  const filename = sanitizeFilename(info.videoDetails.title);

  let audioStream;
  try {
    audioStream = ytdl.downloadFromInfo(info, {
      quality: "highestaudio",
      filter: "audioonly",
      ...(agent ? { agent } : {}),
    });
  } catch (err) {
    console.error("[/api/download] downloadFromInfo failed", err);
    return errorResponse("Failed to start audio download.", 502);
  }

  audioStream.on("error", (err: Error) => {
    console.error("[/api/download] ytdl stream error", err);
  });

  const ffmpegStream = ffmpeg(audioStream)
    .audioBitrate(192)
    .toFormat("mp3")
    .on("error", (err) => {
      // Common when the client disconnects mid-stream.
      console.error("[/api/download] ffmpeg error:", err.message);
    });

  // Cast to Node Readable so we can convert to a Web ReadableStream.
  const nodeReadable = ffmpegStream.pipe() as unknown as Readable;
  const webStream = Readable.toWeb(
    nodeReadable,
  ) as unknown as ReadableStream<Uint8Array>;

  request.signal.addEventListener("abort", () => {
    audioStream.destroy();
    nodeReadable.destroy();
  });

  return new Response(webStream, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}.mp3"; filename*=UTF-8''${encodeURIComponent(filename)}.mp3`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
