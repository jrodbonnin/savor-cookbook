# Video URL importing — local first version

Open /dashboard, choose **Video URL**, paste a full public video URL, and import. Review the editable AI recipe and inferred labels, then save. The saved recipe keeps the canonical original link and the exact text used for extraction. Reopening also shows which material was actually retrieved.

## Platform behavior

- YouTube videos and Shorts: retrieve the public watch-page description and try available subtitle tracks (English creator captions preferred, then English automatic captions, then another available track). Finished videos up to 30 minutes only. Empty/blocked subtitles are explicitly marked unavailable; a useful description can still produce a recipe. This version does not transcribe downloaded audio or inspect frames.
- TikTok: retrieve the full public /@creator/video/… page and read the creator caption from its public page state. Spoken audio is not transcribed. Shortened share links must first be opened by the user and replaced with the full video address. Region/login/bot restrictions can block access.
- Instagram Reels: manual caption/transcript fallback, retaining the original link. Automatic retrieval is deliberately unavailable. Meta's current oEmbed documentation restricts the endpoint to front-end display and prohibits repurposing its content for extraction: https://developers.facebook.com/documentation/instagram-platform/oembed
- Every accepted platform supports **Paste a caption/transcript instead**. That path does not fetch the video and is labeled user-provided. Retrieval failures show a fixed error and reveal this fallback; the next attempt uses the normal cooldown and quota.

## Real public examples verified locally

1. https://www.youtube.com/watch?v=4QcK3MXl9sg — The Greatest Pancake Recipe of All Time (The GOAT). Real description retrieved; caption endpoint returned no transcript. Existing OpenAI extractor returned 9 ingredients and 10 instructions. Edited, saved, reopened with source link; cache recovery and browser edit/save verified.
2. https://www.tiktok.com/@thesapor/video/7627915104280956174 — Garlic Parmesan Chicken Pasta. Real creator caption retrieved; no spoken transcript. Existing OpenAI extractor returned 20 ingredients and 20 instructions. Edited, saved and reopened with source link.

These were application server requests, not copied search snippets or hardcoded recipe responses. They ran on the existing google-auth-test database/Auth branch using the demo account. Two new saved test recipes remain in that branch. Existing recipes were hash-compared and preserved. Local success does not guarantee a platform accepts Vercel/datacenter IPs; test actual deployment egress separately after deployment approval.

## Limits and safety

- Authentication, exact-origin POST checks, existing 5 attempts/user/day, 30 shared attempts/day and 30-second cooldown apply before platform fetches or OpenAI calls.
- Same request UUID/source recovers a cached draft without another OpenAI call, retaining original retrieved text/provenance.
- URL allowlist and exact path validation; https only; no user credentials, custom ports, arbitrary hosts, redirects, or following links in creator descriptions.
- Fixed first-party fetch targets, 18-second retrieval deadline, maximum 2.5 MB page and 300 KB subtitle response, bounded streaming reads, maximum 6,000 characters sent to the existing AI extractor. Long sources explicitly show truncation.
- No browser cookies, OAuth tokens, external embed JavaScript, audio/video downloads, yt-dlp/ffmpeg binaries, paid scraping services, or new credentials are used.
- AI provenance labeling, editing, server-side ownership checks and demo Premium remain in place. No frame-analysis or speech-retrieval claim is made unless subtitles were actually returned.

## Database and deployment

Migration 003_video_sources.sql adds nullable source_video to savor.recipes and nullable source_text/source_video to savor.ai_imports. Existing records need no backfill; text imports and old recipes still work. Applied only to the existing test branch during this work. Production has not been migrated or deployed. Apply the committed migration to the intended production database as a separately approved release step before deploying this code.

No dependency was added. pnpm remains 11.22.0. `pnpm test:videos` runs the parser, URL safety, bounds, caption provenance, fallback, and schema tests without network access or API charges. All 42 project tests and TypeScript passed; a production build passed. Real API checks additionally verified text-only generation, manual fallback generation, cooldown rejection, anonymous rejection, retry recovery, edit/save/reopen, cross-account denial and existing recipe preservation. Google OAuth itself was not repeated; auth code was unchanged in this feature.
