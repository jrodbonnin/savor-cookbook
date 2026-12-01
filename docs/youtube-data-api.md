# YouTube description importing

This local implementation uses the official `GET https://www.googleapis.com/youtube/v3/videos` endpoint. It requests only the video ID, title, description, live state, duration, age restriction, privacy and processing status. It does not fetch the watch page, subtitles, audio, media, linked recipe websites or video frames.

The existing YouTube watch, Shorts, embed, mobile and youtu.be URLs normalize to a canonical source link. That link is retained in the existing draft/save/reopen flow. Public processed videos up to 30 minutes are supported; short descriptions show manual entry. The existing AI extractor checks longer descriptions for usable ingredients AND instructions and offers manual entry if they are insufficient. Inferred details retain their existing labels.

## Owner configuration before real testing

1. Select the existing Savor project in Google Cloud Console. Enable **YouTube Data API v3** under **APIs & Services → Library**.
2. Under **APIs & Services → Credentials**, create a dedicated API key. Restrict its API access to **YouTube Data API v3**. This is separate from the OAuth client used for Google login; do not replace the OAuth client or add login scopes.
3. Paste the key directly into the ignored local `.env.local` as `YOUTUBE_API_KEY`, preserving other values. Do not paste it into chat, source code, or a `NEXT_PUBLIC_` variable.
4. Restart local development. Later, after deployment approval, configure the same server-only variable for the intended Vercel environments. Browser HTTP-referrer restrictions are not appropriate for this server request. IP restrictions require known, stable server egress addresses; do not guess an IP or buy infrastructure for this change.

The key is sent in `X-Goog-Api-Key`, never in a URL. The implementation does not log request headers, keys, provider bodies, errors or source text. Requests have an 18-second retrieval deadline, a 100 KB decompressed response cap, no automatic retries and no redirect following. Existing authenticated import quotas apply before this lookup and before OpenAI. Manual entry remains usable without a YouTube key. No new dependency or database migration is needed.

## Verification status

All 51 automated tests, TypeScript checks and a local production build passed. Automated tests use clearly identified provider fixtures and mocked Responses API transport to verify URL normalization, source preservation, metadata validation, limits, key handling, timeout/error behavior, and description-only extraction instructions.

Real local checks used the actual metadata retriever and Responses API extractor (with only Next server-only/HTTP module adapters for command-line execution):

- `https://www.youtube.com/watch?v=4QcK3MXl9sg`: metadata HTTP 200; description retrieved; no transcript claimed; editable recipe generated with 9 ingredients and 11 instructions.
- `https://www.youtube.com/watch?v=vkcHmpKxFwg`: metadata HTTP 200; description retrieved; extraction correctly declined insufficient recipe information, requiring manual entry.
- Original disposable manual-entry text produced a valid recipe and retained its source link. It was not presented as a transcript of the linked video.
- A promotional description was declined rather than reconstructed from general knowledge.

These checks made two Google API requests and at most four real OpenAI calls, with zero database writes. They did not start an authenticated local browser session or test Vercel egress. Production API configuration and post-deployment verification remain required; no push or deployment was performed.
