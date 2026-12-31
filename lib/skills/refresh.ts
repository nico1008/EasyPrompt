import "server-only";
import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { additionalKeys } from "./popular";
import { fetchInstalls, RegistryError, type InstallSnapshot } from "./installs";

const sixHours = 6 * 60 * 60;
let pending: Promise<InstallSnapshot> | undefined;
let retryAt = 0;

// Coalesce simultaneous misses in a warm process. Never cache a failed response.
async function refresh(token: string | undefined) {
  if (pending) return pending;
  if (!token) throw new RegistryError("Vercel OIDC unavailable");
  if (Date.now() < retryAt) throw new RegistryError("Registry retry deferred");
  pending = fetchInstalls(token).catch(error => {
    const failure = error instanceof RegistryError ? error : new RegistryError("Registry request failed");
    retryAt = Date.now() + failure.retryAfter * 1000;
    throw failure;
  }).finally(() => { pending = undefined; });
  return pending;
}

export async function readInstalls(): Promise<InstallSnapshot | null> {
  const token = process.env.VERCEL === "1"
    ? (await headers()).get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN
    : process.env.VERCEL_OIDC_TOKEN;
  if (!token && process.env.VERCEL !== "1") return null;

  // Credentials rotate. Keep them out of cache keys, results and logs. Revalidation
  // must throw on failure so the Data Cache keeps the previous complete snapshot.
  const cached = unstable_cache(() => refresh(token),
    ["skill-installs-v1", ...additionalKeys], { revalidate: sixHours });
  try {
    return await cached();
  } catch (error) {
    if (!(error instanceof RegistryError)) throw error;
    console.warn("Skill popularity unavailable:", error.message);
    return null;
  }
}
