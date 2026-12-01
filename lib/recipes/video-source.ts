// Used only by the server import route. No media, scripts, embeds, or external
// recipe-page links are downloaded/executed. Pure parsers are exported for tests.
import { normalizeVideoUrl } from './video-policy.ts';
import { youtubeMetadata } from './youtube-api.ts';
import { VideoSourceError } from './video-errors.ts';
export { VideoSourceError } from './video-errors.ts';
export type VideoSource = {
  url: string; platform: 'youtube' | 'tiktok' | 'instagram'; title: string; method: 'retrieved' | 'pasted';
  descriptionRetrieved: boolean; transcriptRetrieved: boolean;
  transcriptKind: 'creator' | 'automatic' | 'unavailable';
  truncated: boolean;
};

export function decodeText(value: string) {
  return value.replace(/<[^>]*>/g, ' ').replace(/&#(x[\da-f]+|\d+);/gi, (_, n: string) => {
    const code = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  }).replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t]+/g, ' ').trim();
}
async function boundedText(url: string, maxBytes: number, signal: AbortSignal, fetcher: typeof fetch) {
  const response = await fetcher(url, { redirect: 'manual', signal, cache: 'no-store', headers: { Accept: 'text/html,application/json,text/xml,text/vtt;q=0.9', 'Accept-Language': 'en' } });
  if (!response.ok || response.status >= 300) { await response.body?.cancel(); throw new VideoSourceError('The platform blocked retrieval or the video is unavailable.'); }
  const type = response.headers.get('content-type') || '';
  if (!/text\/|json|xml/.test(type)) { await response.body?.cancel(); throw new VideoSourceError('The platform did not return readable captions or a description.'); }
  if (Number(response.headers.get('content-length')) > maxBytes) { await response.body?.cancel(); throw new VideoSourceError('The video information exceeds the safe import limit.'); }
  const reader = response.body?.getReader(); if (!reader) return '';
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength;
    if (size > maxBytes) { await reader.cancel(); throw new VideoSourceError('The video information exceeds the safe import limit.'); }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}
function meta(html: string, key: string) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const attrs = Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g)].map(m => [m[1].toLowerCase(), m[3]]));
    if (attrs.property === key || attrs.name === key) return decodeText(attrs.content || '');
  }
  return '';
}
export function assembleSource(video: Omit<VideoSource, 'truncated'>, description: string, transcript: string) {
  // Keep both channels when a long description accompanies available speech.
  const descriptionLimit = transcript ? 2600 : 5500;
  const transcriptLimit = description ? 2900 : 5500;
  const text = `Video title: ${video.title.slice(0, 140)}\n` +
    (description ? `Creator description/caption:\n${description.slice(0, descriptionLimit)}\n` : '') +
    (transcript ? `${video.transcriptKind === 'automatic' ? 'Automatic' : 'Creator'} subtitles (spoken content):\n${transcript.slice(0, transcriptLimit)}` : 'No spoken transcript retrieved. Do not invent speech or claim to inspect video frames.');
  return { text, video: { ...video, truncated: description.length > descriptionLimit || transcript.length > transcriptLimit } };
}
export async function retrieveVideoSource(input: string, fetcher: typeof fetch = fetch, youtubeApiKey?: string) {
  const normalized = normalizeVideoUrl(input);
  const signal = AbortSignal.timeout(18000);
  let title = '', description = '', transcript = '', transcriptKind: VideoSource['transcriptKind'] = 'unavailable';
  try {
    if (normalized.platform === 'instagram') {
      // Meta's oEmbed data is restricted to display, not recipe extraction.
      // No unauthorised Graph API, cookies, or login-wall bypass is attempted.
      throw new VideoSourceError('Instagram automatic retrieval is unavailable in this version. Paste the creator caption or transcript below; the original Reel link will still be saved.');
    }
    if (normalized.platform === 'youtube') {
      const metadata = await youtubeMetadata(new URL(normalized.url).searchParams.get('v')!, youtubeApiKey, fetcher, signal);
      title = metadata.title;
      description = metadata.description;
    } else {
      const html = await boundedText(normalized.url, 2500000, signal, fetcher);
      // Public TikTok page state, not oEmbed markup or third-party scraper APIs.
      const state = html.match(/<script[^>]*id=["']__UNIVERSAL_DATA_FOR_REHYDRATION__["'][^>]*>([\s\S]*?)<\/script>/);
      if (state) {
        try { const item = JSON.parse(state[1]).__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct;
          description = typeof item?.desc === 'string' ? item.desc : ''; } catch { /* Fall through to explicit unavailable error. */ }
      }
      title = meta(html, 'og:title').slice(0, 140) || 'TikTok recipe';
    }
    if ((description + transcript).trim().length < 40) throw new VideoSourceError('No useful caption or transcript could be retrieved. Paste the creator caption or spoken instructions below.');
    return assembleSource({ ...normalized, title, method: 'retrieved', descriptionRetrieved: !!description, transcriptRetrieved: !!transcript, transcriptKind }, description, transcript);
  } catch (error) {
    if (error instanceof VideoSourceError) throw error;
    throw new VideoSourceError('The platform did not provide readable video information in time. Paste its caption or transcript below.');
  }
}
