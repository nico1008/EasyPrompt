import { readInstalls } from "@/lib/skills/refresh";

// Daily warm-up and freshness check. This route cannot force a refresh or choose a source.
export async function GET() {
  const snapshot = await readInstalls();
  const healthy = snapshot && Date.now() - Date.parse(snapshot.updatedAt) < 48 * 60 * 60 * 1000;
  return Response.json({
    updatedAt: snapshot?.updatedAt ?? null,
    indexed: snapshot ? Object.keys(snapshot.counts).length : 0,
  }, { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
