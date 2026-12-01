import { z } from 'zod';
import { VideoSourceError } from './video-errors.ts';

// Called only from the authenticated server route. The key is passed from its
// server environment; no browser input or URL parameter can supply credentials.
const Metadata = z.object({ items: z.array(z.object({
  id: z.string(),
  snippet: z.object({ title: z.string().max(1000), description: z.string().max(20000), liveBroadcastContent: z.enum(['none', 'live', 'upcoming']) }),
  contentDetails: z.object({ duration: z.string().max(50), contentRating: z.object({ ytRating: z.string().optional() }).optional() }),
  status: z.object({ privacyStatus: z.enum(['public', 'unlisted', 'private']), uploadStatus: z.string() }),
})).max(1) });
const fallback = ' Paste the creator description or transcript below; the original video link will be kept.';

export function youtubeDurationSeconds(value: string): number | null {
  const m = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(value);
  if (!m || !m.slice(1).some(v => v !== undefined)) return null;
  const seconds = Number(m[1] || 0) * 86400 + Number(m[2] || 0) * 3600 + Number(m[3] || 0) * 60 + Number(m[4] || 0);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

export async function youtubeMetadata(id: string, apiKey: string | undefined, fetcher: typeof fetch, signal: AbortSignal) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new VideoSourceError('Use a supported public YouTube video link.');
  if (!apiKey?.trim() || apiKey !== apiKey.trim()) throw new VideoSourceError('YouTube importing needs configuration by the project owner.' + fallback);
  const url = new URL('https://www.googleapis.com/youtube/v3/videos');
  url.searchParams.set('part', 'snippet,contentDetails,status');
  url.searchParams.set('id', id);
  url.searchParams.set('fields', 'items(id,snippet(title,description,liveBroadcastContent),contentDetails(duration,contentRating(ytRating)),status(privacyStatus,uploadStatus))');
  let response: Response;
  try {
    response = await fetcher(url.href, { signal, redirect: 'manual', cache: 'no-store', headers: { Accept: 'application/json', 'X-Goog-Api-Key': apiKey } });
  } catch { throw new VideoSourceError('YouTube did not respond in time or could not be reached.' + fallback); }
  if (!response.ok) {
    await response.body?.cancel();
    if (response.status === 429) throw new VideoSourceError('YouTube importing is temporarily at its usage limit.' + fallback);
    if (response.status === 400 || response.status === 401 || response.status === 403) throw new VideoSourceError('YouTube denied the API request. The project owner should check the API key, enabled API, restrictions, and quota.' + fallback);
    throw new VideoSourceError('YouTube metadata is temporarily unavailable.' + fallback);
  }
  // Bound decompressed bytes, even when Content-Length is absent or misleading.
  const limit = 100000;
  if (!response.headers.get('content-type')?.toLowerCase().includes('application/json') || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel(); throw new VideoSourceError('YouTube returned unreadable video information.' + fallback);
  }
  const reader = response.body?.getReader();
  if (!reader) throw new VideoSourceError('YouTube returned no video information.' + fallback);
  const chunks: Uint8Array[] = []; let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) { await reader.cancel(); throw new VideoSourceError('YouTube video information exceeds the safe import limit.' + fallback); }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof VideoSourceError) throw error;
    throw new VideoSourceError('YouTube video information could not be read in time.' + fallback);
  }
  let data;
  try { data = Metadata.parse(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
  catch { throw new VideoSourceError('YouTube returned unexpected video information.' + fallback); }
  const item = data.items[0];
  if (!item || item.id !== id || item.status.privacyStatus !== 'public' || item.status.uploadStatus !== 'processed') throw new VideoSourceError('This video is not available as a public, processed YouTube video.' + fallback);
  if (item.contentDetails.contentRating?.ytRating === 'ytAgeRestricted') throw new VideoSourceError('Age-restricted YouTube videos are not supported.' + fallback);
  const seconds = youtubeDurationSeconds(item.contentDetails.duration);
  if (item.snippet.liveBroadcastContent !== 'none' || seconds === null || seconds > 1800) throw new VideoSourceError('Use a finished cooking video of 30 minutes or less.' + fallback);
  const description = item.snippet.description.trim();
  if (description.length < 40) throw new VideoSourceError('The YouTube description does not contain enough recipe information. Savor cannot retrieve spoken instructions with this API.' + fallback);
  return { title: item.snippet.title.trim().slice(0, 140), description };
}
