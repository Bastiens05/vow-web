export function gaMeasurementId(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
    NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  },
): string {
  return (env.NEXT_PUBLIC_GA_ID || env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "").trim();
}
