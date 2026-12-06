import { notFound } from "next/navigation";

export default function OfflinePreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="min-h-dvh bg-ivory px-5 pt-8 text-ink">
      <script src="/jour-cache.js" />
      <p className="text-sm text-muted">Espace mariés</p>
      <h1 className="mt-2 font-serif text-4xl font-normal">Cérémonie</h1>
      <p className="mt-3 text-base">16 h · Jardin des tilleuls</p>
    </div>
  );
}
