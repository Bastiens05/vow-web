/**
 * Ignored Build Step. Exit 0 skips the build, exit 1 runs it.
 * This file overrides the command saved in the Vercel project.
 * Preview builds run for main and every cursor/* branch.
 * Production builds run for main only, so a cursor branch never ships to production.
 */
const ref = process.env.VERCEL_GIT_COMMIT_REF ?? "";
const env = process.env.VERCEL_ENV ?? "preview";

if (env === "production") {
  process.exit(ref === "main" ? 1 : 0);
}

process.exit(ref === "main" || ref.startsWith("cursor/") ? 1 : 0);
