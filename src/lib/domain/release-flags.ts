/** Fonctions reportées après la mise en production du 1er janvier. Activées seulement si le flag vaut true. */
export function laterFeatureEnabled(name: "tarifs" | "gallery" | "pennylane" | "founders", env: Record<string, string | undefined> = process.env): boolean {
  const key = {
    tarifs: "FEATURE_TARIFS",
    gallery: "FEATURE_GALLERY_PROD",
    pennylane: "FEATURE_PENNYLANE",
    founders: "FEATURE_FOUNDERS",
  }[name];
  return env[key] === "true";
}
