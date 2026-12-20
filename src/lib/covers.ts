const LOCAL_COVER = /^\/(?:covers|floorplans)\/[0-9]+\.jpe?g$/i;

export function safeCoverImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value) return null;
  if (LOCAL_COVER.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    const ok =
      host.endsWith(".pgimgs.com") ||
      host.endsWith(".propertyguru.com.sg") ||
      host.endsWith(".99.co") ||
      host.endsWith(".edgeprop.sg") ||
      host.endsWith(".srx.com.sg") ||
      host === "propertyguru.com.sg" ||
      host === "99.co" ||
      host === "edgeprop.sg" ||
      host === "srx.com.sg";
    return ok ? url.toString() : null;
  } catch {
    return null;
  }
}

export function listingCoverPath(listingUrl: string | null | undefined): string | null {
  if (!listingUrl) return null;
  const match = listingUrl.match(/\/l\/(\d+)/) || listingUrl.match(/\/listing\/(?:[^/]+-)?(\d+)/);
  return match ? `/covers/${match[1]}.jpg` : null;
}
