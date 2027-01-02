export default function HomeLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10" aria-busy="true" aria-label="Chargement">
      <div className="h-3 w-28 rounded bg-[rgba(107,127,98,0.12)]" />
      <div className="mt-4 h-9 w-56 rounded bg-[rgba(107,127,98,0.12)]" />
      <div className="mt-8 h-48 rounded bg-[rgba(107,127,98,0.12)]" />
    </div>
  );
}
