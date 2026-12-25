export function isAuthCookieName(name: string) {
  return name.includes("auth-token") || name.startsWith("sb-");
}
