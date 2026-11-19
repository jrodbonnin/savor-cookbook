export type VideoPlatform = 'youtube' | 'tiktok' | 'instagram';
export function normalizeVideoUrl(input: string): { url: string; platform: VideoPlatform } {
  if (input.length > 2048) throw new Error('Paste a shorter public video URL.');
  let u: URL;
  try { u = new URL(input.trim()); } catch { throw new Error('Paste a complete https video link.'); }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) throw new Error('Use a public https video link without credentials or a custom port.');
  const host = u.hostname.toLowerCase();
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) {
    const id = host === 'youtu.be' ? u.pathname.slice(1) : u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)\/?$/)?.[1];
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error('Use a YouTube video or Short link.');
    return { platform: 'youtube', url: `https://www.youtube.com/watch?v=${id}` };
  }
  if (['www.tiktok.com', 'tiktok.com'].includes(host) && /^\/@[A-Za-z0-9._-]+\/video\/\d{15,22}\/?$/.test(u.pathname)) {
    return { platform: 'tiktok', url: `https://www.tiktok.com${u.pathname.replace(/\/$/, '')}` };
  }
  if (['www.instagram.com', 'instagram.com'].includes(host) && /^\/(?:reel|reels|p)\/[A-Za-z0-9_-]{5,100}\/?$/.test(u.pathname)) {
    return { platform: 'instagram', url: `https://www.instagram.com${u.pathname.replace(/\/$/, '')}/` };
  }
  throw new Error('Use a full YouTube, TikTok /@creator/video/… or Instagram Reel link. For shortened TikTok links, open the video and copy its full address.');
}
