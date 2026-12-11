import { NextResponse, type NextRequest } from "next/server";
import { isLandingOnly, landingDecision } from "@/lib/domain/landing-only";
import { updateSession } from "@/lib/supabase/update-session";

function quiet(request: NextRequest, pathname: string) {
  const headers = new Headers(request.headers);
  headers.set("x-vow-user-id", "");
  headers.set("x-vow-path", pathname);
  return headers;
}

export async function proxy(request: NextRequest) {
  if (!isLandingOnly()) return updateSession(request);
  const path = request.nextUrl.pathname;
  const decision = landingDecision(path);
  if (decision === "redirect") return NextResponse.redirect(new URL("/", request.url));
  if (decision === "rewrite") {
    const url = request.nextUrl.clone();
    url.pathname = "/ringlink";
    return NextResponse.rewrite(url, { request: { headers: quiet(request, "/ringlink") } });
  }
  return NextResponse.next({ request: { headers: quiet(request, path) } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
