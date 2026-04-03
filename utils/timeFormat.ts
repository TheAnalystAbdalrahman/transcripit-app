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

/** Use HH:MM:SS when total length is 1h+ or when explicitly requested. */
export function formatSegmentTimestamp(
  seconds: number,
  useExtended: boolean
): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  if (useExtended || h > 0) {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function shouldUseExtendedTimestamps(durationLabel: string): boolean {
  const secs = parseDurationToSeconds(durationLabel);
  return secs != null && secs >= 3600;
}
