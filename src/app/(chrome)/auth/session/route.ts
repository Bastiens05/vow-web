import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { Database } from "@/lib/database.types";
import { safeNextPath } from "@/lib/domain/paths";
import { getPublicSupabaseEnv } from "@/lib/env";
import { landingPath } from "@/server/auth-landing";

export async function POST(request: Request) {
  const origin = requestOrigin(request);
  let body: { access_token?: unknown; refresh_token?: unknown; next?: unknown };
  try {
    body = (await request.json()) as { access_token?: unknown; refresh_token?: unknown; next?: unknown };
  } catch {
    return NextResponse.json({ error: "Corps illisible." }, { status: 400 });
  }
  const access = typeof body.access_token === "string" ? body.access_token : "";
  const refresh = typeof body.refresh_token === "string" ? body.refresh_token : "";
  const next = safeNextPath(body.next, "/espace");
  if (!access || !refresh) {
    return NextResponse.json({ error: "Session incomplète." }, { status: 400 });
  }

  let url = "";
  let key = "";
  try {
    ({ url, key } = getPublicSupabaseEnv());
  } catch {
    return NextResponse.json({ error: "Service indisponible." }, { status: 503 });
  }
  const pending: Array<{ name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] }> = [];
  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return [];
      },
      setAll(cookiesToSet) {
        pending.splice(0, pending.length, ...cookiesToSet);
      },
    },
  });
  const { error } = await supabase.auth.setSession({ access_token: access, refresh_token: refresh });
  if (error) return NextResponse.json({ error: "Lien invalide." }, { status: 401 });
  const destination = await landingPath(supabase, next, true);
  const response = NextResponse.json({ next: destination });
  pending.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  response.headers.set("cache-control", "no-store");
  void origin;
  return response;
}

function requestOrigin(request: Request) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : new URL(request.url).origin;
}
