/** Google Analytics cookies: `_ga` and `_ga_<MEASUREMENT>`. */

export function isAnalyticsCookieName(name: string): boolean {
  return name === "_ga" || name.startsWith("_ga_");
}

export function analyticsCookieNames(cookieHeader: string, measurementId = ""): string[] {
  const names = new Set<string>(["_ga"]);
  const suffix = measurementId.trim().replace(/^G-/i, "");
  if (suffix) names.add(`_ga_${suffix}`);
  for (const part of cookieHeader.split(";")) {
    const name = part.trim().split("=")[0]?.trim() ?? "";
    if (isAnalyticsCookieName(name)) names.add(name);
  }
  return [...names];
}

export function analyticsCookieDomains(hostname: string): string[] {
  const host = hostname.trim().replace(/^\./, "").toLowerCase();
  if (!host) return [""];
  const domains = new Set<string>(["", host, `.${host}`]);
  const labels = host.split(".").filter(Boolean);
  for (let index = 1; index < labels.length - 1; index += 1) {
    const parent = labels.slice(index).join(".");
    domains.add(parent);
    domains.add(`.${parent}`);
  }
  return [...domains];
}

export function analyticsCookiePaths(pathname: string): string[] {
  const paths = new Set<string>(["/"]);
  const segments = pathname.split("/").filter(Boolean);
  let current = "";
  for (const segment of segments) {
    current += `/${segment}`;
    paths.add(current);
  }
  return [...paths];
}

export function analyticsCookieExpiry(name: string, path: string, domain: string): string {
  const domainPart = domain ? `;domain=${domain}` : "";
  return `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;Max-Age=0;path=${path}${domainPart}`;
}
