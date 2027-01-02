import { NextResponse } from "next/server";
import { setAlbumFavoriteLimit } from "@/server/actions/album";

export async function POST(request: Request) {
  const { denyVendorWriteResponse } = await import("@/server/vendor-write");
  const denied = await denyVendorWriteResponse();
  if (denied) return denied;
  const body = (await request.json()) as { weddingId?: string; limit?: number };
  const result = await setAlbumFavoriteLimit(String(body.weddingId ?? ""), Number(body.limit ?? 60));
  if (result.error) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
