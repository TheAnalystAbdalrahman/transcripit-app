/**
 * Time formatting shared by the transcript list, exports and metadata.
 * All inputs are in SECONDS (the API's milliseconds are converted once in
 * normalizeSegmentsFromApi).
 */

/** "M:SS", or "H:MM:SS" from one hour: durations and readable export times. */
export function formatClock(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  const seconds = secs % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Parse duration strings like "1:23:45", "23:45", or numeric seconds into total seconds.
 */
export function parseDurationToSeconds(duration: string): number | null {
  const trimmed = duration.trim();
  if (!trimmed) return null;

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.floor(Number(trimmed));
  }

  const parts = trimmed.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => Number.isNaN(n))) {
    return null;
  }

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }

  return null;
}

/** Zero-padded "MM:SS", or "HH:MM:SS" when extended or 1h+: transcript timestamps. */
export function formatSegmentTimestamp(seconds: number, useExtended: boolean): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  if (useExtended || h > 0) {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/** Use HH:MM:SS timestamps throughout when the video is an hour or longer. */
export function shouldUseExtendedTimestamps(durationLabel: string): boolean {
  const secs = parseDurationToSeconds(durationLabel);
  return secs != null && secs >= 3600;
}

/** "Just now", "5m ago", "3h ago", "2d ago", then the date. */
export function formatTimeAgo(timestamp: number): string {
  const s = Math.floor((Date.now() - timestamp) / 1000);
  if (s < 60) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
