"use client";

/* Bookmark toggle. Hydrates its on/off state client-side (RLS own row) so it
 * works on the static catalog, and writes through the Zod-validated server
 * action with optimistic UI. Lives inside Link-wrapped cards, so it stops click
 * propagation. Gated by isSupabaseConfigured(); anonymous users see the same
 * stable button chrome and get an account prompt on click. */

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { currentAuthNext } from "@/components/AuthGatedButton";
import { AuthPromptDialog } from "@/components/AuthPromptDialog";
import { Icon } from "@/components/Icon";
import { Toast } from "@/components/Toast";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useSupabaseAccountState } from "@/lib/supabase/useUser";
import { fetchIsBookmarked } from "@/lib/bookmarks/client";
import { setBookmarkAction } from "@/lib/bookmarks/actions";
import type { BookmarkTarget } from "@/lib/bookmarks/schema";

export function BookmarkButton({
  target,
  compact = false,
}: {
  target: BookmarkTarget;
  compact?: boolean;
}) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bookmarkLoaded, setBookmarkLoaded] = useState(false);
  const [pop, setPop] = useState(false);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [authNext, setAuthNext] = useState("/");
  const [error, setError] = useState("");
  const busyRef = useRef(false);
  const hydrationRef = useRef(0);
  const mutationRef = useRef(0);
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { account, loaded } = useSupabaseAccountState();
  const loggedIn = Boolean(account);
  const authPending = !loaded;

  useEffect(() => {
    if (!isSupabaseConfigured() || !loggedIn) {
      setOn(false);
      setBookmarkLoaded(true);
      return;
    }
    setBookmarkLoaded(false);
    const hydrationId = hydrationRef.current + 1;
    const mutationAtStart = mutationRef.current;
    hydrationRef.current = hydrationId;
    let active = true;
    void fetchIsBookmarked(target).then((b) => {
      if (
        active &&
        hydrationRef.current === hydrationId &&
        mutationRef.current === mutationAtStart
      ) {
        setOn(b);
        setBookmarkLoaded(true);
      }
    }).catch(() => {
      if (active && hydrationRef.current === hydrationId) {
        setError("Could not load Favorites. Please refresh.");
        setBookmarkLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [loggedIn, target.kind, target.key]);

  const toggle = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    const prev = on;
    const next = !prev;
    const mutationId = mutationRef.current + 1;
    mutationRef.current = mutationId;
    setOn(next); // optimistic
    if (next) {
      // Pop the icon only when switching ON.
      setPop(true);
      window.setTimeout(() => setPop(false), 340);
    }
    try {
      const res = await setBookmarkAction(target, next);
      if (!res.ok) {
        if (mutationRef.current === mutationId) setOn(prev);
        setError(res.error ?? "Couldn't update Favorites.");
        return;
      }
      if (typeof res.bookmarked === "boolean" && mutationRef.current === mutationId) {
        setOn(res.bookmarked);
      }
      if (pathname.startsWith("/my")) router.refresh();
    } catch {
      if (mutationRef.current === mutationId) setOn(prev);
      setError("Couldn't update Favorites. Please try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [on, pathname, router, target]);

  if (!isSupabaseConfigured()) return null;

  const label = target.kind === "skill"
    ? (on ? "Remove from My Library" : "Add to My Library")
    : (on ? "Remove from favorites" : "Add to favorites");
  const objectLabel = target.kind === "skill" ? "Skill" : target.kind === "catalog_workflow" || target.kind === "user_workflow"
    ? "Workflow"
    : target.kind === "example_prompt" || target.kind === "user_prompt" ? "Prompt" : "Template";
  const authCopy = target.kind === "skill" ? {
    title: "Add this Skill to My Library",
    body: "Log in or create an account to keep the GitHub link in Favorites and access it on any device.",
  } : {
    title: `Favorite this ${objectLabel}`,
    body: `Create an account to add this ${objectLabel} to Favorites in My Library.`,
  };

  return (
    <>
      <Toast show={Boolean(error)} message={error} />
      <button
        type="button"
        className={`bookmark-btn${on ? " on" : ""}${authPending || !bookmarkLoaded ? " is-pending" : ""}`}
        aria-pressed={on}
        aria-label={compact ? label : undefined}
        title={label}
        disabled={busy || authPending || !bookmarkLoaded}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!loggedIn) {
            setAuthNext(currentAuthNext(pathname));
            setAuthPromptOpen(true);
            return;
          }
          void toggle();
        }}
      >
        <Icon
          name={on ? "bookmarkActive" : "bookmark"}
          size={16}
          className={`${on ? "bookmark-on" : ""}${pop ? " bookmark-pop" : ""}`.trim() || undefined}
        />
        {!compact && (target.kind === "skill" ? (on ? "In My Library" : "Add to My Library") : (on ? "Favorited" : "Favorite"))}
      </button>
      <AuthPromptDialog
        open={authPromptOpen}
        next={authNext}
        title={authCopy.title}
        body={authCopy.body}
        onClose={() => setAuthPromptOpen(false)}
      />
    </>
  );
}
