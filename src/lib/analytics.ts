export function gaMeasurementId(env: Record<string, string | undefined> = process.env): string {
  return (env.NEXT_PUBLIC_GA_MEASUREMENT_ID || env.NEXT_PUBLIC_GA_ID || "").trim();
}
