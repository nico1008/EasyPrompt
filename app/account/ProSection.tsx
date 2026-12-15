"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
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

  if (unavailable && !state.ok) {
    return (
      <section className="settings-card">
        <h2>Couldn’t load your plan</h2>
        <p>Reload the page to check your access before redeeming a code.</p>
        <button className="btn btn-ghost btn-sm" onClick={() => window.location.reload()}>Reload</button>
      </section>
    );
  }

  const plan = state.ok && state.plan ? state.plan : currentPlan;
  const until = entExp && new Date(entExp).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  return (
    <section className="settings-card settings-plan">
      <header>
        <div>
          <span className="eyebrow">Account plan</span>
          <h2>{plan ? "Pro · " + PLAN_LABEL[plan] : "Free"}</h2>
          <p>{plan ? "Pro Boosters are available on every device where you log in." :
            "Create, use and share Templates, Prompts and Workflows for free."}</p>
          {plan && until && <p>Access ends {until} (UTC).</p>}
          {!plan && <Link href="/pricing">Compare plans <Icon name="arrow-right" size={14} /></Link>}
        </div>
        <img src="/art/plan.png" width="172" height="128" alt="" />
      </header>
      {state.ok && !edited && <span className="settings-success" role="status"><Icon name="check" size={16} /> Pro activated</span>}
      {plan !== "lifetime" && (
        <form action={action} onSubmit={() => setEdited(false)}>
          <div className="field">
            <label htmlFor="a-code">Pro access code</label>
            <p id="code-hint">{plan ? "Redeeming a code replaces your current plan." :
              "Activate Pro Boosters for this account on all your devices."}</p>
            <div className="code-entry">
              <input id="a-code" name="code" className="input" placeholder="Paste your code" required
                autoComplete="off" autoCapitalize="none" spellCheck={false}
                aria-invalid={Boolean(!edited && state.error)} aria-describedby="code-hint"
                value={code} readOnly={pending} onChange={event => { setEdited(true); setCode(event.target.value); }} />
              <button className="btn btn-primary" disabled={pending || !code.trim()}>{pending ? "Checking…" : "Redeem code"}</button>
            </div>
            {!edited && state.error && <p className="field-error" role="alert">{state.error}</p>}
          </div>
        </form>
      )}
    </section>
  );
}
