import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import type { VideoTranscript } from '@/types';

function getCacheDir(): string {
  const dir = FileSystem.cacheDirectory;
  if (!dir) {
    throw new Error('Could not access temporary storage on this device');
  }
  return dir;
}

/** Escape text for safe insertion into HTML */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * A file name from a video title. Letters and digits in any script are kept
 * (the old ASCII-only filter turned Arabic, CJK or Cyrillic titles into an empty
 * name). Path separators, characters Windows/Android refuse, and control
 * characters are dropped. `%` and `#` go too: the name is joined into a
 * `file://` URI, where `%2e%2e%2f` would decode to `../` and `#` would cut the
 * path. Falls back to the video id when nothing is left.
 */
export function sanitizeFilename(title: string, videoId: string): string {
  const cleaned = title
    .normalize('NFC')
    .replace(/[\\/:*?"<>|%#\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, '_')
    .replace(/^[._]+|[._]+$/g, '');
  // Slice by code point so a surrogate pair is never cut in half.
  const name = Array.from(cleaned).slice(0, 60).join('');
  return name || `transcript_${videoId}`;
}

/**
 * Segment `start` / `duration` are in SECONDS by the time they reach here —
 * normalizeSegmentsFromApi in ./youtube.ts converts the API's milliseconds
 * once, and the player, useVideoSync, and on-screen timestamps all use seconds.
 * These helpers previously divided by 1000 again, collapsing every exported
 * timestamp to 0:00 and making SRT files unusable.
 */

/** Convert seconds to HH:MM:SS,mmm (SRT format). */
function secondsToSrtTime(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const whole = Math.floor(clamped);
  const milliseconds = Math.round((clamped - whole) * 1000);
  // Rounding .9996s upward would otherwise emit ",1000".
  const carry = milliseconds === 1000 ? 1 : 0;
  const ms = carry ? 0 : milliseconds;
  const secs = whole + carry;
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  const seconds = secs % 60;
  return (
    [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      seconds.toString().padStart(2, '0'),
    ].join(':') +
    ',' +
    ms.toString().padStart(3, '0')
  );
}

/** Convert seconds to MM:SS or HH:MM:SS (readable format). */
function secondsToReadableTime(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  const seconds = secs % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// ─── EXPORT AS .TXT ──────────────────────────────────────────────
export async function exportAsTxt(transcript: VideoTranscript): Promise<void> {
  const filename = sanitizeFilename(transcript.title, transcript.videoId);
  const videoUrl = `https://www.youtube.com/watch?v=${transcript.videoId}`;

  const lines = [
    `Title: ${transcript.title}`,
    `URL: ${videoUrl}`,
    `Duration: ${transcript.duration}`,
    `Language: ${transcript.language}`,
    `Exported: ${new Date().toLocaleString()}`,
    '',
    '─'.repeat(50),
    '',
    ...transcript.segments.map(
      (s) => `[${secondsToReadableTime(s.start)}] ${s.text}`
    ),
  ];

  const content = lines.join('\n');
  const path = `${getCacheDir()}${filename}.txt`;

  try {
    await FileSystem.writeAsStringAsync(path, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) throw new Error('Sharing is not available on this device');

    await Sharing.shareAsync(path, {
      mimeType: 'text/plain',
      dialogTitle: `Share ${transcript.title}`,
      UTI: 'public.plain-text',
    });
  } catch (e) {
    throw new Error(
      e instanceof Error ? e.message : 'Could not export transcript as text'
    );
  } finally {
    await FileSystem.deleteAsync(path, { idempotent: true });
  }
}

// ─── EXPORT AS .SRT ──────────────────────────────────────────────
export async function exportAsSrt(transcript: VideoTranscript): Promise<void> {
  const filename = sanitizeFilename(transcript.title, transcript.videoId);

  const lines: string[] = [];
  transcript.segments.forEach((seg, index) => {
    const startTime = secondsToSrtTime(seg.start);
    const endTime = secondsToSrtTime(seg.start + seg.duration);
    lines.push(`${index + 1}`);
    lines.push(`${startTime} --> ${endTime}`);
    lines.push(seg.text);
    lines.push(''); // blank line between entries
  });

  const content = lines.join('\n');
  const path = `${getCacheDir()}${filename}.srt`;

  try {
    await FileSystem.writeAsStringAsync(path, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) throw new Error('Sharing is not available on this device');

    await Sharing.shareAsync(path, {
      mimeType: 'application/x-subrip',
      dialogTitle: `Share ${transcript.title}`,
      UTI: 'public.text',
    });
  } catch (e) {
    throw new Error(
      e instanceof Error ? e.message : 'Could not export transcript as subtitles'
    );
  } finally {
    await FileSystem.deleteAsync(path, { idempotent: true });
  }
}

// ─── EXPORT AS .PDF ──────────────────────────────────────────────
export async function exportAsPdf(transcript: VideoTranscript): Promise<void> {
  const filename = sanitizeFilename(transcript.title, transcript.videoId);
  const videoUrl = `https://www.youtube.com/watch?v=${transcript.videoId}`;
  const titleSafe = escapeHtml(transcript.title);
  const videoUrlSafe = escapeHtml(videoUrl);

  // Build rows — alternate row colors for readability
  const rows = transcript.segments
    .map((seg, index) => {
      const bg = index % 2 === 0 ? '#1E293B' : '#162032';
      const time = secondsToReadableTime(seg.start);
      const isRtl = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(seg.text);
      const textSafe = escapeHtml(seg.text);
      return `
      <tr style="background:${bg}">
        <td style="
          padding:8px 12px;
          color:#38BDF8;
          font-family:monospace;
          font-size:12px;
          white-space:nowrap;
          vertical-align:top;
          border-right:1px solid #2E3F55;
        ">${time}</td>
        <td style="
          padding:8px 12px;
          color:#E2E8F0;
          font-size:13px;
          line-height:1.6;
          direction:${isRtl ? 'rtl' : 'ltr'};
          text-align:${isRtl ? 'right' : 'left'};
        ">${textSafe}</td>
      </tr>
    `;
    })
    .join('');

  // Full HTML — inline CSS only, no external resources
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8"/>
      <meta name="viewport" content="width=device-width"/>
      <title>${titleSafe}</title>
    </head>
    <body style="
      margin:0;
      padding:0;
      background:#0F0F0F;
      font-family:Arial,sans-serif;
    ">
      <!-- Header -->
      <div style="
        background:#DC2626;
        padding:24px 32px;
        margin-bottom:0;
      ">
        <div style="font-size:11px;color:rgba(255,255,255,0.7);letter-spacing:2px;text-transform:uppercase;margin-bottom:6px;">
          TranscripIt
        </div>
        <h1 style="
          margin:0;
          color:#FFFFFF;
          font-size:20px;
          font-weight:700;
          line-height:1.3;
        ">${titleSafe}</h1>
      </div>

      <!-- Meta info -->
      <div style="
        background:#1E293B;
        padding:16px 32px;
        display:flex;
        gap:32px;
        border-bottom:1px solid #2E3F55;
      ">
        <div>
          <div style="font-size:10px;color:#64748B;text-transform:uppercase;letter-spacing:1px;">Duration</div>
          <div style="font-size:13px;color:#94A3B8;margin-top:2px;">${escapeHtml(transcript.duration)}</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748B;text-transform:uppercase;letter-spacing:1px;">Language</div>
          <div style="font-size:13px;color:#94A3B8;margin-top:2px;">${escapeHtml(transcript.language ?? 'Auto')}</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748B;text-transform:uppercase;letter-spacing:1px;">Segments</div>
          <div style="font-size:13px;color:#94A3B8;margin-top:2px;">${transcript.segments.length}</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748B;text-transform:uppercase;letter-spacing:1px;">Source</div>
          <div style="font-size:13px;color:#38BDF8;margin-top:2px;">${videoUrlSafe}</div>
        </div>
      </div>

      <!-- Transcript table -->
      <table style="
        width:100%;
        border-collapse:collapse;
        margin-top:0;
      ">
        <thead>
          <tr style="background:#162032;">
            <th style="
              padding:10px 12px;
              color:#64748B;
              font-size:10px;
              text-transform:uppercase;
              letter-spacing:1px;
              text-align:left;
              width:80px;
              border-right:1px solid #2E3F55;
            ">Time</th>
            <th style="
              padding:10px 12px;
              color:#64748B;
              font-size:10px;
              text-transform:uppercase;
              letter-spacing:1px;
              text-align:left;
            ">Transcript</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      <!-- Footer -->
      <div style="
        padding:16px 32px;
        text-align:center;
        color:#475569;
        font-size:11px;
        border-top:1px solid #2E3F55;
        margin-top:16px;
      ">
        Generated by TranscripIt • ${new Date().toLocaleDateString()}
      </div>
    </body>
    </html>
  `;

  let printUri: string | null = null;
  const finalPath = `${getCacheDir()}${filename}.pdf`;

  try {
    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });
    printUri = uri;

    await FileSystem.moveAsync({ from: uri, to: finalPath });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) throw new Error('Sharing is not available on this device');

    await Sharing.shareAsync(finalPath, {
      mimeType: 'application/pdf',
      dialogTitle: `Share ${transcript.title}`,
      UTI: 'com.adobe.pdf',
    });
  } catch (e) {
    throw new Error(
      e instanceof Error ? e.message : 'Could not export transcript as PDF'
    );
  } finally {
    await FileSystem.deleteAsync(finalPath, { idempotent: true });
    if (printUri) {
      await FileSystem.deleteAsync(printUri, { idempotent: true });
    }
  }
}
