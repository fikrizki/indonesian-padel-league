export interface ParsedYouTubeInfo {
  videoId: string;
  startSeconds: number;
  canonicalWatchUrl: string;
}

function parseTimeParamToSeconds(raw: string | null): number {
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return parseInt(raw, 10);

  let total = 0;
  const hMatch = raw.match(/(\d+)h/i);
  const mMatch = raw.match(/(\d+)m/i);
  const sMatch = raw.match(/(\d+)s/i);
  if (hMatch) total += parseInt(hMatch[1], 10) * 3600;
  if (mMatch) total += parseInt(mMatch[1], 10) * 60;
  if (sMatch) total += parseInt(sMatch[1], 10);
  if (total > 0) return total;

  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Parses YouTube Watch, YouTube Live (/live/ID), Short (youtu.be/ID), Embed, or Shorts URLs.
 */
export function parseYouTubeUrl(input?: string | null): ParsedYouTubeInfo | null {
  if (!input || !input.trim()) return null;
  const trimmed = input.trim();

  // Direct 11-char video ID check if user pasted only ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return {
      videoId: trimmed,
      startSeconds: 0,
      canonicalWatchUrl: `https://www.youtube.com/watch?v=${trimmed}`,
    };
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.replace(/^www\./i, '').replace(/^m\./i, '').toLowerCase();

    let videoId: string | null = null;

    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0] || null;
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v');
      } else {
        const parts = url.pathname.split('/').filter(Boolean);
        // Handles /live/VIDEO_ID, /embed/VIDEO_ID, /shorts/VIDEO_ID, /v/VIDEO_ID
        if (
          parts.length >= 2 &&
          ['live', 'embed', 'shorts', 'v'].includes(parts[0].toLowerCase())
        ) {
          videoId = parts[1];
        }
      }
    }

    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    const tParam = url.searchParams.get('t') || url.searchParams.get('start');
    const startSeconds = parseTimeParamToSeconds(tParam);

    return {
      videoId,
      startSeconds,
      canonicalWatchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch {
    return null;
  }
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  startSeconds = 0,
  autoplay = false
): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
  });
  if (startSeconds > 0) {
    params.set('start', String(Math.floor(startSeconds)));
  }
  if (autoplay) {
    params.set('autoplay', '1');
  }
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

export function buildYouTubeTimestampWatchUrl(videoId: string, seconds = 0): string {
  const sec = Math.max(0, Math.floor(seconds));
  return sec > 0
    ? `https://youtu.be/${videoId}?t=${sec}`
    : `https://www.youtube.com/watch?v=${videoId}`;
}

/**
 * Parses "HH:MM:SS" or "MM:SS" or "SS" into total seconds for stream offset syncing.
 */
export function parseClockInputToSeconds(clock: string): number {
  const clean = clock.trim();
  if (!clean) return 0;
  const parts = clean.split(':').map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}
