export type ResolvedVideo =
  | { kind: 'embed'; label: string; src: string }
  | { kind: 'file'; label: string; src: string }
  | { kind: 'none'; label: string; src: null };

export function resolveVideoSource(rawUrl?: string | null): ResolvedVideo {
  const url = rawUrl?.trim() ?? '';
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
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,
      };
    }
  }
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = parsed.searchParams.get('v');
    if (vParam) {
      return {
        kind: 'embed',
        label: 'YouTube embed',
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vParam)}?rel=0`,
      };
    }
    const pathMatch = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/);
    if (pathMatch?.[1]) {
      return {
        kind: 'embed',
        label: 'YouTube embed',
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(pathMatch[1])}?rel=0`,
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
        src: `https://drive.google.com/file/d/${encodeURIComponent(match[1])}/preview`,
      };
    }
  }

  // Direct MP4 / WebM / OGG / MOV / Supabase Storage stream
  return { kind: 'file', label: 'Direct video stream', src: url };
}
