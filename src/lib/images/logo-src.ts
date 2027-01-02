export function logoSrcWithVersion(url: string | null, version: string | number | null | undefined): string | null {
  if (!url) return null;
  const stamp = version == null || version === "" ? Date.now() : version;
  const join = url.includes("?") ? "&" : "?";
  return `${url}${join}v=${encodeURIComponent(String(stamp))}`;
}
