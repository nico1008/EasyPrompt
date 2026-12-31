import { readCatalogKeys } from "@/lib/skills/repo";
import { checkRateLimit, clientIp } from "@/lib/rateLimit";

const headers = { "Cache-Control": "no-store" };

// Landing search needs folder names only. Do not load Skill bodies on the home page.
export async function GET(request: Request) {
  const limit = checkRateLimit("skill-search:" + clientIp(request), 60, 60_000);
  if (!limit.ok) return new Response(null, { status: 429, headers });
  const keys = await readCatalogKeys(AbortSignal.timeout(3000));
  return keys ? Response.json(keys, { headers }) : new Response(null, { status: 503, headers });
}
