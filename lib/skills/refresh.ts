import "server-only";
import { unstable_cache } from "next/cache";
import { getVercelOidcTokenSync } from "@vercel/oidc";
import { additionalKeys } from "./popular";
import { fetchInstalls, RegistryError, type InstallSnapshot } from "./installs";

const sixHours = 6 * 60 * 60;
let pending: Promise<InstallSnapshot> | undefined;
let retryAt = 0;
let lastFailure: RegistryError | undefined;

// Coalesce simultaneous misses in a warm process. Never cache a failed response.
async function refresh() {
  if (pending) return pending;
  if (lastFailure && Date.now() < retryAt) throw lastFailure;
  // The platform provides a rotated token through its request context. Next.js
  // may omit platform headers from the HTTP headers available to the app.
  let token: string;
  try {
    token = getVercelOidcTokenSync();
  } catch {
    throw new RegistryError("oidc_unavailable");
  }
  pending = fetchInstalls(token).catch(error => {
    const failure = error instanceof RegistryError ? error : new RegistryError(
      error instanceof Error && error.name === "TimeoutError" ? "timeout" : "request_failed"
    );
    lastFailure = failure;
    retryAt = Date.now() + failure.retryAfter * 1000;
    throw failure;
  }).finally(() => { pending = undefined; });
  return pending;
}

// Only cache complete snapshots. A failed revalidation must throw so Next keeps the old one.
const cached = unstable_cache(refresh, ["skill-installs-v2", ...additionalKeys], { revalidate: sixHours });

export async function readInstalls() {
  if (process.env.VERCEL !== "1" && !process.env.VERCEL_OIDC_TOKEN) {
    return { snapshot: null, issue: "oidc_unavailable" };
  }
  try {
    return { snapshot: await cached(), issue: null };
  } catch (error) {
    if (!(error instanceof RegistryError)) throw error;
    console.warn("Skill popularity unavailable", error.message);
    return { snapshot: null, issue: error.message };
  }
}
