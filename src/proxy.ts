import { NextResponse, type NextRequest } from "next/server";
import { canonicalHostRedirect } from "@/lib/canonical-host";
import { updateSession } from "@/lib/supabase/update-session";

export async function proxy(request: NextRequest) {
  const destination = canonicalHostRedirect({
    host: (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host).split(",")[0] ?? "",
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    vercelEnv: process.env.VERCEL_ENV,
  });
  if (destination) return NextResponse.redirect(destination, 308);
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
