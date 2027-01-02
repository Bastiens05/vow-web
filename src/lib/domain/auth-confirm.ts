import { safeNextPath } from "@/lib/domain/paths";

export const AUTH_OTP_TYPES = ["signup", "invite", "magiclink", "recovery", "email_change", "email"] as const;
export type AuthOtpType = (typeof AUTH_OTP_TYPES)[number];

export function isAuthOtpType(value: string | null | undefined): value is AuthOtpType {
  return Boolean(value && AUTH_OTP_TYPES.includes(value as AuthOtpType));
}

export function invitationConfirmUrl(input: {
  site: string;
  tokenHash: string;
  type: string;
  next: string;
}): string {
  const site = input.site.replace(/\/$/, "");
  const params = new URLSearchParams({
    token_hash: input.tokenHash,
    type: input.type,
    next: safeNextPath(input.next, "/espace"),
  });
  return `${site}/auth/confirm?${params.toString()}`;
}

export function hashSessionTokens(hash: string): { accessToken: string; refreshToken: string; type: string | null } | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const accessToken = params.get("access_token")?.trim() ?? "";
  const refreshToken = params.get("refresh_token")?.trim() ?? "";
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken, type: params.get("type") };
}

export function coupleGreetingName(partnerOne?: string | null, partnerTwo?: string | null): string {
  const names = [partnerOne, partnerTwo].map((name) => name?.trim() ?? "").filter(Boolean);
  if (names.length === 2) return `${names[0]} et ${names[1]}`;
  return names[0] ?? "";
}

export function greetingLine(name: string): string {
  const clean = name.trim();
  if (!clean || /^bonjour$/i.test(clean)) return "Bonjour,";
  return `Bonjour ${clean},`;
}
