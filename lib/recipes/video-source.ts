// Used only by the server import route. No media, scripts, embeds, or external
// recipe-page links are downloaded/executed. Pure parsers are exported for tests.
import { normalizeVideoUrl } from './video-policy.ts';
import { diagnosticContentType, diagnosticPlayability, logYouTubeDiagnostic, type YouTubeDiagnostic } from './youtube-diagnostics.ts';
export type VideoSource = {
  url: string; platform: 'youtube' | 'tiktok' | 'instagram'; title: string; method: 'retrieved' | 'pasted';
  descriptionRetrieved: boolean; transcriptRetrieved: boolean;
  transcriptKind: 'creator' | 'automatic' | 'unavailable';
  truncated: boolean;
};
export class VideoSourceError extends Error {}

export function decodeText(value: string) {
  return value.replace(/<[^>]*>/g, ' ').replace(/&#(x[\da-f]+|\d+);/gi, (_, n: string) => {
    const code = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  }).replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t]+/g, ' ').trim();
}
export function playerResponse(html: string): Record<string, any> | null {
  const match = /(?:var\s+ytInitialPlayerResponse\s*=|window\["ytInitialPlayerResponse"\]\s*=)\s*/.exec(html);
  if (!match) return null;
  const start = match.index + match[0].length;
  let depth = 0, quoted = false, escaped = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (quoted) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) { try { return JSON.parse(html.slice(start, i + 1)); } catch { return null; } }
  }
  return null;
}
export function captionText(raw: string): string {
  try {
    const data = JSON.parse(raw);
    return decodeText((data.events || []).flatMap((event: any) => (event.segs || []).map((seg: any) => typeof seg.utf8 === 'string' ? seg.utf8 : '')).join(' '));
  } catch {
    // Both legacy timedtext XML and WebVTT are accepted, never interpreted as HTML.
    if (!/^\s*(?:<\?xml|<transcript|WEBVTT)/.test(raw)) return '';
    return decodeText(raw.replace(/^WEBVTT.*$/gm, '').replace(/^\d.*-->.*$/gm, '').replace(/^\d+\s*$/gm, ''));
  }
}
export function safeCaptionUrl(raw: string) {
  const u = new URL(raw);
  if (u.protocol !== 'https:' || u.hostname !== 'www.youtube.com' || u.pathname !== '/api/timedtext' || u.port || u.username || u.password) throw new VideoSourceError('The caption address was not safe to retrieve.');
  u.searchParams.set('fmt', 'json3');
  return u.href;
}
async function boundedText(url: string, maxBytes: number, signal: AbortSignal, fetcher: typeof fetch, observe?: (response: Response) => void) {
  const response = await fetcher(url, { redirect: 'manual', signal, cache: 'no-store', headers: { Accept: 'text/html,application/json,text/xml,text/vtt;q=0.9', 'Accept-Language': 'en' } });
  observe?.(response);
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
export async function retrieveVideoSource(input: string, fetcher: typeof fetch = fetch, diagnostic: (value: YouTubeDiagnostic) => void = logYouTubeDiagnostic) {
  const normalized = normalizeVideoUrl(input);
  const signal = AbortSignal.timeout(18000);
  const observation: YouTubeDiagnostic = { httpStatus: null, contentType: 'missing', playerParsed: false, videoDetailsPresent: false, playabilityCategory: 'not_received' };
  let title = '', description = '', transcript = '', transcriptKind: VideoSource['transcriptKind'] = 'unavailable';
  try {
    if (normalized.platform === 'instagram') {
      // Meta's oEmbed data is restricted to display, not recipe extraction.
      // No unauthorised Graph API, cookies, or login-wall bypass is attempted.
      throw new VideoSourceError('Instagram automatic retrieval is unavailable in this version. Paste the creator caption or transcript below; the original Reel link will still be saved.');
    }
    const html = await boundedText(normalized.url, 2500000, signal, fetcher, normalized.platform === 'youtube' ? response => {
      observation.httpStatus = response.status;
      observation.contentType = diagnosticContentType(response.headers.get('content-type'));
    } : undefined);
    if (normalized.platform === 'youtube') {
      const player = playerResponse(html);
      observation.playerParsed = player !== null;
      observation.videoDetailsPresent = !!player?.videoDetails;
      observation.playabilityCategory = diagnosticPlayability(player?.playabilityStatus?.status);
      if (!player?.videoDetails || player.playabilityStatus?.status !== 'OK') throw new VideoSourceError('This YouTube video is unavailable, private, or requires sign-in.');
      const details = player.videoDetails;
      if (details.isLiveContent || Number(details.lengthSeconds) > 1800) throw new VideoSourceError('Use a finished cooking video of 30 minutes or less, or paste its transcript.');
      title = String(details.title || '').slice(0, 140);
      description = String(details.shortDescription || '').trim();
      const tracks: any[] = player.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      const track = tracks.find(t => t.languageCode?.startsWith('en') && t.kind !== 'asr') || tracks.find(t => t.languageCode?.startsWith('en')) || tracks[0];
      if (track?.baseUrl) {
        try {
          transcript = captionText(await boundedText(safeCaptionUrl(track.baseUrl), 300000, signal, fetcher));
          if (transcript) transcriptKind = track.kind === 'asr' ? 'automatic' : 'creator';
        } catch { /* Description may still be useful; explicitly report missing speech. */ }
      }
    } else {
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
  } finally {
    // One fixed-size event per YouTube attempt, including failures. Logging must
    // never change the import result. Existing daily quotas bound event volume.
    if (normalized.platform === 'youtube') { try { diagnostic({ ...observation }); } catch { /* Observability is best effort. */ } }
  }
}
