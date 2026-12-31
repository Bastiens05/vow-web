export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-3xl px-5 py-8"
      aria-busy="true"
      aria-live="polite"
      aria-label="Chargement"
      style={{ color: "#f4efe8" }}
    >
      <div className="h-3 w-16 animate-pulse rounded-full" style={{ background: "rgba(244, 239, 232, 0.16)" }} />
      <div className="mt-4 h-9 w-2/3 animate-pulse rounded-xl" style={{ background: "rgba(244, 239, 232, 0.16)" }} />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded-full" style={{ background: "rgba(244, 239, 232, 0.1)" }} />
      <div className="mt-8 space-y-3">
        <div className="h-28 animate-pulse rounded-2xl" style={{ background: "rgba(255, 255, 255, 0.06)" }} />
        <div className="h-28 animate-pulse rounded-2xl" style={{ background: "rgba(255, 255, 255, 0.06)" }} />
      </div>
    </div>
  );
}
