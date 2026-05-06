# YouTube → MP3 Downloader

A Vercel-friendly Next.js app that fetches YouTube video metadata, lets you
preview it, and streams the audio back as a 192 kbps MP3 file. Built with:

- **Next.js 16** (App Router) + **TypeScript** + **Tailwind CSS 4**
- [`@distube/ytdl-core`](https://github.com/distubejs/ytdl-core) for the
  YouTube audio stream
- [`fluent-ffmpeg`](https://github.com/fluent-ffmpeg/node-fluent-ffmpeg) +
  [`ffmpeg-static`](https://github.com/eugeneware/ffmpeg-static) for MP3
  encoding (no separate ffmpeg install needed; the binary is bundled)

Everything runs in Next.js Route Handlers, so the whole app deploys as a
single Vercel project — no separate backend.

## Local development

```bash
npm install
npm run dev
# open http://localhost:3000
```

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it at <https://vercel.com/new>.
3. Accept the default build settings (`next build`).
4. Deploy.

The included `vercel.json` sets `maxDuration: 60` for the `/api/download`
route, which gives ffmpeg time to encode reasonably long videos. On the Hobby
plan the hard limit is 60s; on Pro you can raise it up to 300s. Videos longer
than 20 minutes are rejected by the server regardless (configurable via
`MAX_DURATION_SECONDS` in `src/lib/youtube.ts`).

## Optional: YouTube cookies

YouTube increasingly blocks requests from datacenter IPs (Vercel, Fly,
Render, etc.) and shows a "Sign in to confirm you're not a bot" page. If
that happens, supply cookies from a logged-in browser session via either
environment variable:

- **`YOUTUBE_COOKIES_JSON`** — recommended. A JSON array exported from a
  browser extension like [Get cookies.txt LOCALLY](https://chromewebstore.google.com/detail/get-cookiestxt-locally/cclelndahbckbenkjhflpdbgdldlbecc).
  Convert the cookies.txt to JSON, e.g.:
  ```json
  [
    {"name": "VISITOR_INFO1_LIVE", "value": "abc...", "domain": ".youtube.com"},
    {"name": "SID", "value": "xyz...", "domain": ".youtube.com"}
  ]
  ```
- **`YOUTUBE_COOKIE`** — fallback. The raw value of the `Cookie:` header
  copied from devtools, e.g. `VISITOR_INFO1_LIVE=abc; SID=xyz`.

Add either as an environment variable in your Vercel project settings.

## Endpoints

| Method | Path            | Body / Query             | Description                                     |
| ------ | --------------- | ------------------------ | ----------------------------------------------- |
| `POST` | `/api/info`     | `{ "url": "<yt url>" }`  | Returns `{ id, title, author, thumbnail, ... }` |
| `GET`  | `/api/download` | `?url=<yt url>`          | Streams the audio as `audio/mpeg` (MP3)         |

Both endpoints are rate-limited to 5 requests / minute / IP (in-memory; see
`src/lib/rate-limit.ts` — back this with Vercel KV / Upstash for real
production use).

## Important: legal use only

Downloading copyrighted YouTube videos without permission may violate
[YouTube's Terms of Service](https://www.youtube.com/t/terms) and
applicable copyright law. Only use this tool with content you own, content
licensed under Creative Commons / public domain, or where the rights holder
has granted you permission.

## Project structure

```
src/
├── app/
│   ├── api/
│   │   ├── info/route.ts       # POST /api/info
│   │   └── download/route.ts   # GET  /api/download
│   ├── layout.tsx
│   ├── page.tsx                # Frontend UI
│   └── globals.css
└── lib/
    ├── youtube.ts              # ytdl-core helpers + cookie agent
    └── rate-limit.ts           # naive in-memory limiter
```
