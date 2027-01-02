import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { Database } from "@/lib/database.types";
import { isAuthOtpType, type AuthOtpType } from "@/lib/domain/auth-confirm";
import { safeNextPath } from "@/lib/domain/paths";
import { getPublicSupabaseEnv } from "@/lib/env";
import { landingPath } from "@/server/auth-landing";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = safeNextPath(url.searchParams.get("next") || readCookie(request, "vow-auth-next"), "/espace");
  const origin = requestOrigin(request, url.origin);
  if (!code && !(tokenHash && isAuthOtpType(type))) {
    return fragmentFallback(origin, next);
  }

  let supabaseUrl = "";
  let key = "";
  try {
    ({ url: supabaseUrl, key } = getPublicSupabaseEnv());
  } catch {
    return NextResponse.redirect(new URL("/connexion?error=lien", origin));
  }
  const success = NextResponse.redirect(new URL("/espace", origin));
  const supabase = createServerClient<Database>(supabaseUrl, key, {
    cookies: {
      getAll() {
        return parseCookies(request);
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) => success.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([header, value]) => success.headers.set(header, value));
      },
    },
  });

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ type: type as AuthOtpType, token_hash: tokenHash ?? "" });
  if (error) return NextResponse.redirect(new URL("/connexion?error=lien", origin));

  const destination = type === "recovery" || next.startsWith("/mot-de-passe") ? "/mot-de-passe" : await landingPath(supabase, next, true);
  success.headers.set("location", new URL(destination, origin).toString());
  success.cookies.set("vow-auth-next", "", { path: "/", maxAge: 0 });
  return success;
}

function fragmentFallback(origin: string, next: string) {
  const destination = JSON.stringify(next);
  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Ouverture du lien</title></head>
<body>
<p>Connexion en cours…</p>
<script>
(function () {
  var hash = window.location.hash ? window.location.hash.slice(1) : "";
  var params = new URLSearchParams(hash);
  var access = params.get("access_token");
  var refresh = params.get("refresh_token");
  if (!access || !refresh) {
    window.location.replace("/connexion?error=lien");
    return;
  }
  fetch("/auth/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ access_token: access, refresh_token: refresh, next: ${destination} })
  }).then(function (response) { return response.json(); }).then(function (payload) {
    window.location.replace(payload.next || "/espace");
  }).catch(function () {
    window.location.replace("/connexion?error=lien");
  });
})();
</script>
</body></html>`;
  return new NextResponse(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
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
