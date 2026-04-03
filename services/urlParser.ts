/** YouTube video IDs are always 11 characters ([A-Za-z0-9_-]). */
const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

function isVideoId(value: string): boolean {
  return VIDEO_ID_PATTERN.test(value);
}

/**
 * Extract a YouTube video id from a pasted URL or raw id.
 * Supports watch?v= (any param order), youtu.be, shorts, embed, live, m.youtube, music.youtube, nocookie.
 */
export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (isVideoId(trimmed)) {
    return trimmed;
  }

  let urlString = trimmed;
  if (!/^https?:\/\//i.test(urlString)) {
    urlString = `https://${urlString}`;
  }

  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]?.split('?')[0];
    return id && isVideoId(id) ? id : null;
  }

  const isYouTubeHost =
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host.endsWith('.youtube.com') ||
    host.endsWith('.youtube-nocookie.com');

  if (!isYouTubeHost) {
    return null;
  }

  const path = url.pathname;

  if (path === '/watch' || path.startsWith('/watch/')) {
    const v = url.searchParams.get('v');
    if (v && isVideoId(v)) {
      return v;
    }
  }

  const shortPath = path.match(
    /^\/(shorts|embed|v|live)\/([a-zA-Z0-9_-]{11})/
  );
  if (shortPath && isVideoId(shortPath[2])) {
    return shortPath[2];
  }

  return null;
}

export function isValidYouTubeUrl(url: string): boolean {
  return extractVideoId(url) !== null;
}

export function buildYouTubeUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
