"use client";

import { useActionState, useEffect, useState } from "react";
import { SupportCard } from "@/components/SupportCard";
import { Icon } from "@/components/Icon";
import { redeemEntitlementAction } from "@/lib/entitlements/actions";
import { adoptAccountToken } from "@/lib/premium/client";
import type { Plan } from "@/lib/access/code";

const PLAN_LABEL: Record<Plan, string> = {
  lifetime: "Lifetime",
  pass: "Day pass",
  subscription: "Subscription",
};

export function ProSection({ currentPlan, entExp, unavailable }: {
  currentPlan: Plan | null; entExp?: string; unavailable: boolean;
}) {
  const [state, action, pending] = useActionState(redeemEntitlementAction, {});
  const [code, setCode] = useState("");
  const [edited, setEdited] = useState(false);

  useEffect(() => {
    if (state.ok && state.token && state.plan) {
      adoptAccountToken(state.token, state.plan);
      setCode("");
    }
  }, [state]);

  const plan = state.ok && state.plan ? state.plan : currentPlan;
  const until = entExp && new Date(entExp).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="settings-support">
      <SupportCard />
      <details className="settings-legacy">
        <summary>Previously issued Pro codes <Icon name="chevron" size={15} /></summary>
        {unavailable && !state.ok ? (
          <p>Couldn’t load your code status. Reload the page to try again.</p>
        ) : plan ? (
          <p role="status">Thanks for supporting EasyPrompt. Your {PLAN_LABEL[plan].toLowerCase()} code is on this account{until ? " until " + until + " (UTC)" : ""}.</p>
        ) : (
          <form action={action} onSubmit={() => setEdited(false)}>
            <div className="field">
              <label htmlFor="a-code">Existing code</label>
              <p id="code-hint">You can link an older code to your account here. Every tool is free with or without a code.</p>
              <div className="code-entry">
                <input id="a-code" name="code" className="input" placeholder="Paste your code" required
                  autoComplete="off" autoCapitalize="none" spellCheck={false}
                  aria-invalid={Boolean(!edited && state.error)} aria-describedby="code-hint"
                  value={code} readOnly={pending} onChange={event => { setEdited(true); setCode(event.target.value); }} />
                <button className="btn btn-primary" disabled={pending || !code.trim()}>{pending ? "Checking…" : "Link code"}</button>
              </div>
              {!edited && state.error && <p className="field-error" role="alert">{state.error}</p>}
            </div>
          </form>
        )}
      </details>
    </div>
  );
}
