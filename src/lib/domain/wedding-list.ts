export function weddingListRequested(all: string | string[] | undefined): boolean {
  return all === "1" || (Array.isArray(all) && all.includes("1"));
}
