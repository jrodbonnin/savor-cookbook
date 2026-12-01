// Fixed categories only. Never pass provider text, URLs, headers, or errors to a logger.
export type YouTubeDiagnostic = {
  httpStatus: number | null;
  contentType: 'html' | 'json' | 'xml' | 'text' | 'other' | 'missing';
  playerParsed: boolean;
  videoDetailsPresent: boolean;
  playabilityCategory: 'not_received' | 'ok' | 'login_required' | 'unplayable' | 'error' |
    'live_stream_offline' | 'content_check_required' | 'age_check_required' | 'unknown';
};
export function diagnosticContentType(value: string | null): YouTubeDiagnostic['contentType'] {
  const mime = value?.split(';', 1)[0].trim().toLowerCase();
  if (!mime) return 'missing';
  if (mime === 'text/html') return 'html';
  if (mime === 'application/json') return 'json';
  if (mime === 'text/xml' || mime === 'application/xml') return 'xml';
  if (mime === 'text/plain' || mime === 'text/vtt') return 'text';
  return 'other';
}
export function diagnosticPlayability(value: unknown): YouTubeDiagnostic['playabilityCategory'] {
  switch (value) {
    case 'OK': return 'ok';
    case 'LOGIN_REQUIRED': return 'login_required';
    case 'UNPLAYABLE': return 'unplayable';
    case 'ERROR': return 'error';
    case 'LIVE_STREAM_OFFLINE': return 'live_stream_offline';
    case 'CONTENT_CHECK_REQUIRED': return 'content_check_required';
    case 'AGE_CHECK_REQUIRED': return 'age_check_required';
    default: return 'unknown';
  }
}
export function logYouTubeDiagnostic(value: YouTubeDiagnostic) {
  console.info('[savor-youtube-retrieval]', JSON.stringify({
    httpStatus: value.httpStatus, contentType: value.contentType,
    playerParsed: value.playerParsed, videoDetailsPresent: value.videoDetailsPresent,
    playabilityCategory: value.playabilityCategory,
  }));
}
