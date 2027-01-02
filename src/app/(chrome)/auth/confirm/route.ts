import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { Database } from "@/lib/database.types";
import { isAuthOtpType, type AuthOtpType } from "@/lib/domain/auth-confirm";
import { safeNextPath } from "@/lib/domain/paths";
import { getPublicSupabaseEnv } from "@/lib/env";
import { invitationTokenFromNext } from "@/lib/domain/couple-notify";
import { landingPath } from "@/server/auth-landing";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = safeNextPath(url.searchParams.get("next") || readCookie(request, "vow-auth-next"), "/espace");
  const origin = requestOrigin(request, url.origin);
  const recovery = invitationRecoveryUrl(next, origin);
  const failure = NextResponse.redirect(new URL(recovery ?? "/connexion?error=lien", origin));
  if (!tokenHash || !isAuthOtpType(type)) return failure;

  let supabaseUrl = "";
  let key = "";
  try {
    ({ url: supabaseUrl, key } = getPublicSupabaseEnv());
  } catch {
    return failure;
  }
  const pending: Array<{ name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] }> = [];
  const supabase = createServerClient<Database>(supabaseUrl, key, {
    cookies: {
      getAll() {
        return parseCookies(request);
      },
      setAll(cookiesToSet) {
        pending.splice(0, pending.length, ...cookiesToSet);
      },
    },
  });

  const { error } = await supabase.auth.verifyOtp({
    type: type as AuthOtpType,
    token_hash: tokenHash,
  });
  if (error) {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const destination = await landingPath(supabase, next, true);
      const success = NextResponse.redirect(new URL(destination, origin));
      pending.forEach(({ name, value, options }) => success.cookies.set(name, value, options));
      return success;
    }
    return failure;
  }
  const landed = type === "recovery" || next.startsWith("/mot-de-passe") ? "/mot-de-passe" : await landingPath(supabase, next, true);
  const invited = Boolean(invitationTokenFromNext(next));
  const destination =
    invited && (type === "signup" || type === "invite" || type === "magiclink")
      ? `/mot-de-passe?next=${encodeURIComponent(landed)}`
      : (type === "signup" || type === "invite") && !landed.startsWith("/mariage/") && !landed.startsWith("/invitation/")
        ? "/mot-de-passe"
        : landed;
  const success = NextResponse.redirect(new URL(destination, origin));
  pending.forEach(({ name, value, options }) => success.cookies.set(name, value, options));
  success.cookies.set("vow-auth-next", "", { path: "/", maxAge: 0 });
  return success;
}

function parseCookies(request: Request) {
  return (
    request.headers
      .get("cookie")
      ?.split(";")
      .map((part) => {
        const index = part.indexOf("=");
        if (index === -1) return { name: part.trim(), value: "" };
        return { name: part.slice(0, index).trim(), value: decodeURIComponent(part.slice(index + 1).trim()) };
      }) ?? []
  );
}

function readCookie(request: Request, name: string) {
  return parseCookies(request).find((cookie) => cookie.name === name)?.value ?? "";
}

function requestOrigin(request: Request, fallback: string) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return fallback;
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

function invitationRecoveryUrl(next: string, origin: string): string | null {
  const token = invitationTokenFromNext(next);
  if (!token) return null;
  return new URL(`/invitation/${token}?lien=utilise`, origin).toString();
}
