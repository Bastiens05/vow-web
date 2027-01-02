/** Vérifie le secret des crons Vercel. Sans CRON_SECRET, tout appel est refusé. */
export function cronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  return header === `Bearer ${secret}`;
}

export function cronUnauthorized(): Response {
  return Response.json({ ok: false, error: "Cron non autorisé." }, { status: 401 });
}
