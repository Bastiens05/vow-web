export function DownloadAll({ href, count }: { href: string; count: number }) {
  if (count <= 0) return null;
  return (
    <a className="inline-flex min-h-12 items-center rounded-full border border-line px-5 text-sm" href={href}>
      Tout télécharger
    </a>
  );
}
