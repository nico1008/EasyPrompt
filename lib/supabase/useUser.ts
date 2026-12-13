"use client";

/* Reactive signed-in account state for client UI like the nav. Reads through a
 * same-origin route that uses the server auth cookie, so local dev and
 * production behave the same after server-action logins. The shared layout still
 * never calls cookies(), keeping marketing and catalog pages static. */

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isSupabaseConfigured } from "./env";

export type SupabaseAccountProfile = {
  username: string | null;
};

export type SupabaseAccountUser = {
  email: string;
  profile: SupabaseAccountProfile;
};

export type SupabaseAccountState = {
  account: SupabaseAccountUser | null;
  authLikely: boolean;
  loaded: boolean;
};

type AccountStateResponse = {
  configured: boolean;
  user: SupabaseAccountUser | null;
};

const AUTH_HINT_COOKIE = "easyprompt.auth";

function hasAuthHintCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim().startsWith(`${AUTH_HINT_COOKIE}=`));
}

async function fetchAccountState(signal: AbortSignal): Promise<SupabaseAccountUser | null> {
  const res = await fetch("/api/account-state", {
    cache: "no-store",
    credentials: "same-origin",
    signal,
  });
  if (!res.ok) return null;
  const data = (await res.json()) as AccountStateResponse;
  return data.user;
}

export const AccountStateContext = createContext<SupabaseAccountState | null>(null);

/** Run once in AuthProvider so cards, navigation and actions share the same snapshot. */
export function useAccountStateSource(): SupabaseAccountState {
  const [state, setState] = useState<SupabaseAccountState>({
    account: null,
    authLikely: false,
    loaded: false,
  });
  const pathname = usePathname();

  // /api/account-state is the only source of truth for display auth. Browser
  // Supabase auth events are deliberately ignored because server actions own
  // sign-in/sign-out and can leave the browser client with stale/null state.
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      const hint = hasAuthHintCookie();
      if (hint) setState((prev) => prev.authLikely ? prev : { ...prev, authLikely: true });
      try {
        const account = await fetchAccountState(controller.signal);
        if (!controller.signal.aborted) {
          setState({ account, authLikely: Boolean(account), loaded: true });
        }
      } catch {
        if (!controller.signal.aborted) setState((prev) => ({ ...prev, loaded: true }));
      } finally {
        pending = false;
      }
    }
    void refresh();
    function onVisibilityChange() {
      if (document.visibilityState === "visible") void refresh();
    }
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname]);

  return state;
}

export function useSupabaseAccountState(): SupabaseAccountState {
  const state = useContext(AccountStateContext);
  if (!state) throw new Error("Account state requires AuthProvider.");
  return state;
}

export function useSupabaseAccount(): SupabaseAccountUser | null {
  return useSupabaseAccountState().account;
}

export function useSupabaseUser(): string | null {
  return useSupabaseAccount()?.email ?? null;
}
