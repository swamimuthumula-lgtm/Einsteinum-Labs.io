export type VideoProvider =
  | 'youtube'
  | 'vimeo'
  | 'loom'
  | 'gdrive'
  | 'microsoft-stream'
  | 'direct';

export type ResolvedVideo =
  | {
      kind: 'embed';
      label: string;
      provider: VideoProvider;
      src: string;
      youtubeId?: string;
      externalUrl?: string;
    }
  | {
      kind: 'external';
      label: string;
      provider: 'microsoft-stream';
      src: string;
      externalUrl: string;
      reason: string;
    }
  | {
      kind: 'file';
      label: string;
      provider: 'direct';
      src: string;
      externalUrl?: string;
    }
  | { kind: 'none'; label: string; src: null };

/**
 * Extracts a clean http(s) URL even if the instructor pasted a full
 * `<iframe src="...">` embed snippet from Microsoft Stream or YouTube.
 */
export function extractVideoUrlFromInput(rawInput?: string | null): string {
  const trimmed = rawInput?.trim() ?? '';
  if (!trimmed) return '';

  if (/<iframe\b/i.test(trimmed)) {
    const srcMatch = trimmed.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (srcMatch?.[1]) {
      return srcMatch[1].replace(/&amp;/g, '&').trim();
    }
  }
  return trimmed;
}

export function resolveVideoSource(rawUrl?: string | null): ResolvedVideo {
  const url = extractVideoUrlFromInput(rawUrl);
  if (!url || !/^https?:\/\//i.test(url)) {
    return { kind: 'none', label: 'No video link', src: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { kind: 'none', label: 'Invalid URL', src: null };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube (watch, youtu.be, shorts, live, embed)
  if (host === 'youtu.be') {
    const id = parsed.pathname.slice(1).split('/')[0];
    if (id) {
      return {
        kind: 'embed',
        label: 'YouTube embed',
        provider: 'youtube',
        youtubeId: id,
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&controls=0&modestbranding=1&iv_load_policy=3`,
      };
    }
  }
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = parsed.searchParams.get('v');
    if (vParam) {
      return {
        kind: 'embed',
        label: 'YouTube embed',
        provider: 'youtube',
        youtubeId: vParam,
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vParam)}?rel=0&controls=0&modestbranding=1&iv_load_policy=3`,
      };
    }
    const pathMatch = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/);
    if (pathMatch?.[1]) {
      return {
        kind: 'embed',
        label: 'YouTube embed',
        provider: 'youtube',
        youtubeId: pathMatch[1],
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(pathMatch[1])}?rel=0&controls=0&modestbranding=1&iv_load_policy=3`,
      };
    }
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
    if (match?.[1]) {
      return {
        kind: 'embed',
        label: 'Vimeo embed',
        provider: 'vimeo',
        src: `https://player.vimeo.com/video/${encodeURIComponent(match[1])}`,
      };
    }
  }

  // Loom
  if (host === 'loom.com') {
    const match = parsed.pathname.match(/^\/(?:share|embed)\/([a-f0-9]+)/i);
    if (match?.[1]) {
      return {
        kind: 'embed',
        label: 'Loom embed',
        provider: 'loom',
        src: `https://www.loom.com/embed/${encodeURIComponent(match[1])}`,
      };
    }
  }

  // Google Drive shared video file
  if (host === 'drive.google.com') {
    const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    if (match?.[1]) {
      return {
        kind: 'embed',
        label: 'Google Drive embed',
        provider: 'gdrive',
        src: `https://drive.google.com/file/d/${encodeURIComponent(match[1])}/preview`,
      };
    }
  }

  // Microsoft Stream (on SharePoint / OneDrive / Stream Web)
  if (
    host.endsWith('.sharepoint.com') ||
    host === 'stream.office.com' ||
    host === 'web.microsoftstream.com' ||
    host.endsWith('.microsoftstream.com')
  ) {
    if (host === 'web.microsoftstream.com') {
      const legacyMatch = parsed.pathname.match(/^\/video\/([^/?#]+)/i);
      if (legacyMatch?.[1]) {
        return {
          kind: 'embed',
          label: 'Microsoft Stream',
          provider: 'microsoft-stream',
          src: `https://web.microsoftstream.com/embed/video/${encodeURIComponent(legacyMatch[1])}`,
          externalUrl: url,
        };
      }
    }

    // Only SharePoint's /_layouts/15/embed.aspx endpoint allows external iframe embedding.
    // Standard /:v:/ sharing links and stream.aspx send X-Frame-Options: SAMEORIGIN.
    if (/\/_layouts\/15\/embed\.aspx/i.test(parsed.pathname)) {
      return {
        kind: 'embed',
        label: 'Microsoft Stream embed',
        provider: 'microsoft-stream',
        src: url,
        externalUrl: url,
      };
    }

    return {
      kind: 'external',
      label: 'Microsoft Stream (open in Stream)',
      provider: 'microsoft-stream',
      src: url,
      externalUrl: url,
      reason:
        'SharePoint sharing links block iframe embedding. Use Share → Embed code (embed.aspx) in Microsoft Stream for inline playback, or open directly in Microsoft Stream.',
    };
  }

  // Direct MP4 / WebM / OGG / MOV / Supabase Storage stream
  return {
    kind: 'file',
    label: 'Direct video stream',
    provider: 'direct',
    src: url,
  };
}
