"use client";

export function DownloadAll({ files }: { files: { id: string; name: string }[] }) {
  if (files.length === 0) return null;
  return (
    <button
      type="button"
      className="inline-flex min-h-12 items-center rounded-full border border-line px-5 text-sm"
      onClick={() => {
        files.forEach((file, index) => {
          window.setTimeout(() => {
            const link = document.createElement("a");
            link.href = `/api/deliveries/${file.id}`;
            link.download = file.name;
            link.rel = "noreferrer";
            document.body.append(link);
            link.click();
            link.remove();
          }, index * 350);
        });
      }}
    >
      Tout télécharger
    </button>
  );
}
