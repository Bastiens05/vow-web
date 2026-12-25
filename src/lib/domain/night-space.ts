import { isPublicPath } from "@/lib/domain/chrome";

/** Night theme for signed-in vendor and couple app screens. Public, auth and aperçu pages keep their own look. */
export function ringlinkNightSpace(input: { signedIn: boolean; path: string }) {
  if (
    input.path.startsWith("/apercu/espace-nuit") ||
    input.path.startsWith("/apercu/espace-couple") ||
    input.path.startsWith("/apercu/tesla-") ||
    input.path.startsWith("/apercu/abonnement-essai") ||
    input.path.startsWith("/apercu/lot-3b") ||
    input.path.startsWith("/apercu/lot-4") ||
    input.path.startsWith("/apercu/lot-2512a")
  ) return true;
  if (!input.signedIn) return false;
  if (!input.path || isPublicPath(input.path)) return false;
  return true;
}
