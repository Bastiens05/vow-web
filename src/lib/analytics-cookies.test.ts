import { describe, expect, it } from "vitest";
import {
  analyticsCookieDomains,
  analyticsCookieExpiry,
  analyticsCookieNames,
  analyticsCookiePaths,
  isAnalyticsCookieName,
} from "./analytics-cookies";

describe("analytics cookies", () => {
  it("keeps _ga and _ga_<ID>, including the current measurement id", () => {
    expect(isAnalyticsCookieName("_ga")).toBe(true);
    expect(isAnalyticsCookieName("_ga_NC1M8FRSXF")).toBe(true);
    expect(isAnalyticsCookieName("_gid")).toBe(false);
    expect(analyticsCookieNames("_ga=GA1.1.1; session=abc; _ga_NC1M8FRSXF=GS1.1", "G-NC1M8FRSXF")).toEqual([
      "_ga",
      "_ga_NC1M8FRSXF",
    ]);
  });

  it("covers host and parent domain variants", () => {
    expect(analyticsCookieDomains("www.ringlink.fr")).toEqual([
      "",
      "www.ringlink.fr",
      ".www.ringlink.fr",
      "ringlink.fr",
      ".ringlink.fr",
    ]);
    expect(analyticsCookieDomains("localhost")).toEqual(["", "localhost", ".localhost"]);
  });

  it("covers the root path and each path prefix", () => {
    expect(analyticsCookiePaths("/mariage/abc/galerie")).toEqual(["/", "/mariage", "/mariage/abc", "/mariage/abc/galerie"]);
  });

  it("expires a cookie on the given path and domain", () => {
    expect(analyticsCookieExpiry("_ga", "/", ".ringlink.fr")).toBe(
      "_ga=;expires=Thu, 01 Jan 1970 00:00:00 GMT;Max-Age=0;path=/;domain=.ringlink.fr",
    );
  });
});
