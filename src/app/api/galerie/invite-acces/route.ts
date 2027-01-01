import { NextResponse } from "next/server";
import { parseGuestToken } from "@/lib/domain/gallery-access";
import { hashGalleryPassword } from "@/lib/gallery/password";
import { loadGuestGallery } from "@/server/gallery-guest";

export async function POST(request: Request) {
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const opened = await loadGuestGallery(token, password);
  const parsed = parseGuestToken(token);
  if (!opened.ok || !parsed) {
    return NextResponse.redirect(new URL(`/galerie/${encodeURIComponent(token)}?erreur=1`, request.url));
  }
  const response = NextResponse.redirect(new URL(`/galerie/${encodeURIComponent(token)}`, request.url));
  response.cookies.set(`gallery_guest_${parsed.weddingId}`, hashGalleryPassword(token, password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}
