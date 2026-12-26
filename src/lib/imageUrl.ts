// Runtime image resizing for remote images (Unsplash + Supabase Storage).
// Same photo, smaller bytes: cards/hero no longer download full-size files.
// Local/bundled assets and unknown hosts pass through untouched.

export function optimizeImageUrl(
  url: string | undefined | null,
  width: number,
  quality = 68
): string {
  if (!url || typeof url !== 'string') return url || '';
  try {
    const parsed = new URL(url);

    if (parsed.hostname === 'images.unsplash.com') {
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', String(quality));
      parsed.searchParams.set('fm', 'webp');
      return parsed.toString();
    }

    // Supabase Storage image transformation:
    // /storage/v1/object/public/<bucket>/<path>
    //   -> /storage/v1/render/image/public/<bucket>/<path>?width=&quality=&format=webp
    if (
      parsed.hostname.endsWith('.supabase.co') &&
      parsed.pathname.includes('/storage/v1/object/public/')
    ) {
      parsed.pathname = parsed.pathname.replace(
        '/storage/v1/object/public/',
        '/storage/v1/render/image/public/'
      );
      parsed.searchParams.set('width', String(width));
      parsed.searchParams.set('quality', String(quality));
      parsed.searchParams.set('format', 'webp');
      return parsed.toString();
    }

    return url;
  } catch {
    return url;
  }
}

export function imageSrcSet(
  url: string | undefined | null,
  widths: number[],
  quality = 68
): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const optimized = widths.map((w) => optimizeImageUrl(url, w, quality));
  // Only emit a srcset when resizing actually changed the URL.
  if (optimized.every((candidate) => candidate === url)) return undefined;
  return optimized.map((candidate, i) => `${candidate} ${widths[i]}w`).join(', ');
}
