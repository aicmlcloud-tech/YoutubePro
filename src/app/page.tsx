"use client";

import { useState } from "react";

type VideoInfo = {
  id: string;
  title: string;
  author: string;
  durationSec: number;
  thumbnail: string;
  tooLong: boolean;
  maxDurationSec: number;
};

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFetchInfo(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!url.trim()) {
      setError("Please paste a YouTube URL.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to fetch video info.");
      } else {
        setInfo(data as VideoInfo);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const downloadHref = info
    ? `/api/download?url=${encodeURIComponent(url.trim())}`
    : "";

  return (
    <div className="min-h-full flex flex-col bg-gradient-to-br from-zinc-50 via-white to-zinc-100 dark:from-zinc-950 dark:via-zinc-900 dark:to-black">
      <header className="w-full border-b border-zinc-200/60 dark:border-zinc-800/60">
        <div className="mx-auto max-w-3xl px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center text-white font-bold">
              ♪
            </div>
            <span className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              YT &rarr; MP3
            </span>
          </div>
          <a
            href="https://github.com"
            className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            GitHub
          </a>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-6 py-12">
        <div className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            YouTube to MP3
          </h1>
          <p className="mt-3 text-zinc-600 dark:text-zinc-400">
            Paste a YouTube link, preview, and download the audio as MP3.
          </p>
        </div>

        <form
          onSubmit={handleFetchInfo}
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 backdrop-blur p-2 flex gap-2 shadow-sm"
        >
          <input
            type="url"
            placeholder="https://www.youtube.com/watch?v=..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="flex-1 bg-transparent px-4 py-3 outline-none text-zinc-900 dark:text-zinc-50 placeholder:text-zinc-400"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 px-5 py-3 font-medium hover:opacity-90 disabled:opacity-50 transition"
          >
            {loading ? "Loading..." : "Fetch"}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900/50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
            {error}
          </div>
        )}

        {info && (
          <div className="mt-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm">
            <div className="flex flex-col sm:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={info.thumbnail}
                alt={info.title}
                className="w-full sm:w-64 h-48 sm:h-auto object-cover"
              />
              <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-50 line-clamp-2">
                    {info.title}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    {info.author} &middot; {formatDuration(info.durationSec)}
                  </p>
                </div>
                {info.tooLong ? (
                  <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
                    Video is longer than{" "}
                    {Math.floor(info.maxDurationSec / 60)} minutes &mdash;
                    download disabled.
                  </div>
                ) : (
                  <a
                    href={downloadHref}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-white px-5 py-3 font-medium hover:opacity-90 transition self-start"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    Download MP3
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/30 px-5 py-4 text-sm text-zinc-600 dark:text-zinc-400">
          <p className="font-medium text-zinc-800 dark:text-zinc-200 mb-1">
            Please use responsibly
          </p>
          <p>
            Only download content you own, content licensed under Creative
            Commons / public domain, or where the rights holder has granted you
            permission. Downloading copyrighted YouTube content without
            permission may violate YouTube&rsquo;s Terms of Service and
            applicable copyright law.
          </p>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-3xl px-6 py-6 text-center text-xs text-zinc-500">
        Built with Next.js &middot; @distube/ytdl-core &middot; ffmpeg
      </footer>
    </div>
  );
}
