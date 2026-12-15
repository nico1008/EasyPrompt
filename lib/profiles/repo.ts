import "server-only";

/* Public profile reads via the security-definer public_profile* RPCs. Anon-safe;
 * never reads the signed-in user, so the /[username] route stays cacheable. */

import { createPublicClient } from "@/lib/supabase/server";
import { categoryLabel } from "@/data/templates";
import { blurbFromBody } from "@/lib/community/map";

export type PublicProfile = {
  username: string;
  bio: string | null;
  createdAt: string;
  reputation: number;
};

export type PublicProfileItem = {
  objectType: "prompt" | "template" | "workflow";
  slug: string;
  title: string;
  blurb: string;
  category: string | null;
  updatedAt: string;
  uses: number;
};

export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("public_profile", {
    p_username: username.toLowerCase(),
  });
  if (error) throw new Error("Could not load this profile.");
  if (!data?.length) return null;
  const r = data[0];
  return {
    username: r.username ?? username,
    bio: r.bio,
    createdAt: r.created_at,
    reputation: r.reputation,
  };
}

export async function getPublicProfileContent(username: string): Promise<PublicProfileItem[]> {
  const supabase = createPublicClient();
  const args = { p_username: username.toLowerCase() };
  const [content, workflows] = await Promise.all([
    supabase.rpc("public_profile_content", args),
    supabase.rpc("public_profile_workflows", args),
  ]);
  if (content.error || workflows.error) throw new Error("Could not load published work.");
  const items: PublicProfileItem[] = content.data.map((r) => ({
    objectType: r.object_type,
    slug: r.share_slug,
    title: r.title,
    blurb:
      r.object_type === "prompt"
        ? blurbFromBody(r.preview, "")
        : r.preview?.trim() || "",
    category: r.category ? categoryLabel(r.category) : null,
    updatedAt: r.updated_at,
    uses: r.uses,
  }));
  for (const row of workflows.data) {
    items.push({
      objectType: "workflow",
      slug: row.share_slug,
      title: row.title,
      blurb: row.blurb,
      category: row.category ? categoryLabel(row.category) : null,
      updatedAt: row.updated_at,
      uses: 0,
    });
  }
  return items.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}
