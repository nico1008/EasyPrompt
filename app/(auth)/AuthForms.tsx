"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { signInAction, signUpAction, requestPasswordResetAction, updatePasswordAction } from "@/lib/auth/actions";
import { safeAuthRedirect } from "@/lib/auth/redirects";
import { deriveUsernameFromEmail } from "@/lib/auth/usernames";
import { usernameSchema } from "@/lib/auth/schemas";

const forms = {
  login: { action: signInAction, label: "Log in", pending: "Logging in…" },
  signup: { action: signUpAction, label: "Create account", pending: "Creating account…" },
  forgot: { action: requestPasswordResetAction, label: "Send reset link", pending: "Sending…" },
  reset: { action: updatePasswordAction, label: "Update password", pending: "Updating…" },
};
type Mode = keyof typeof forms;

function PasswordField({ name, label, current, error, help, onChange, value, recovery }: {
  name: "password" | "confirmPassword";
  label: string;
  current?: boolean;
  error?: string;
  help?: string;
  recovery?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <div className="auth-label">
        <label htmlFor={name}>{label}</label>
        {recovery && <Link href={recovery}>Forgot password?</Link>}
      </div>
      <div className="auth-secret">
        <input id={name} name={name} className="input" type={visible ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"} required
          spellCheck={false} autoCapitalize="none" autoCorrect="off"
          value={value} onChange={event => onChange(event.target.value)}
          aria-invalid={Boolean(error)} aria-describedby={error || help ? name + "-help" : undefined} />
        <button type="button" aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          onClick={() => setVisible(!visible)}>
          <Icon name={visible ? "eyeOff" : "eye"} size={17} />
        </button>
      </div>
      {(error || help) && <span id={name + "-help"} className={error ? "auth-field-err" : "helper"}>{error || help}</span>}
    </div>
  );
}

export function AuthForm({ mode, next, expired }: { mode: Mode; next?: string; expired?: boolean }) {
  const config = forms[mode];
  const [state, action, pending] = useActionState(config.action, {});
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [edited, setEdited] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [corrected, setCorrected] = useState<Set<string>>(new Set());
  const form = useRef<HTMLFormElement>(null);
  const destination = safeAuthRedirect(next);
  const href = (path: string) => path + "?next=" + encodeURIComponent(destination);
  const creating = mode === "signup";
  const choosingPassword = creating || mode === "reset";
  const mismatch = confirmation && !password.startsWith(confirmation);
  const error = (key: string) => corrected.has(key) ? undefined : state.fieldErrors?.[key]?.[0];

  useEffect(() => {
    if (state.ok) {
      setPassword("");
      setConfirmation("");
    } else if (state.fieldErrors || state.error) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"][tabindex]')?.focus();
    }
  }, [state]);

  if (state.ok) {
    return (
      <div className="auth-success" role="status">
        <Icon name="check" size={18} />
        <div>
          <h1>{mode === "reset" ? "Password updated" : "Check your inbox"}</h1>
          <p>{state.message}</p>
        </div>
        {mode === "reset" ? (
          <Link className="btn btn-primary" href={destination}>{destination === "/my" ? "Go to My Library" : "Continue"}</Link>
        ) : (
          <div className="auth-links">
            <Link href={href("/login")}>Back to login</Link>
            {creating && <Link href={href("/forgot-password")}>Reset password</Link>}
            <button type="button" onClick={() => window.location.reload()}>Try another email</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <form ref={form} action={action} className="auth-form" noValidate
      onSubmit={() => setCorrected(new Set())}
      onChange={event => {
        const key = (event.target as HTMLInputElement).name;
        setCorrected(prev => {
          const next = new Set(prev).add(key);
          if (key === "password") next.add("confirmPassword");
          if (key === "email" && !edited) next.add("username");
          return next;
        });
      }}>
      <input type="hidden" name="next" value={destination} />
      {expired && !state.error && <p className="auth-error" role="alert">That email link is invalid or expired. Log in or request another reset link.</p>}
      {state.error && <p className="auth-error" tabIndex={-1} role="alert">{state.error}</p>}
      {mode !== "reset" && (
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" className="input" type="email" value={email}
            placeholder="you@example.com" autoComplete="email" autoCapitalize="none" spellCheck={false} required
            onChange={event => {
              setEmail(event.target.value);
              if (creating && !edited) setUsername(deriveUsernameFromEmail(event.target.value));
            }}
            aria-invalid={Boolean(error("email"))} aria-describedby={error("email") ? "email-err" : undefined} />
          {error("email") && <span id="email-err" className="auth-field-err">{error("email")}</span>}
        </div>
      )}
      {creating && (
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" className="input" autoComplete="username"
            spellCheck={false} autoCapitalize="none" required value={username}
            onChange={event => { setEdited(true); setUsername(event.target.value); }}
            aria-invalid={Boolean(error("username"))} aria-describedby="username-help" />
          <span id="username-help" className={error("username") ? "auth-field-err" : "helper"}>
            {error("username") || (usernameSchema.safeParse(username).success
              ? "Public profile · /" + username.trim().toLowerCase()
              : "3–30 letters or numbers, with optional single hyphens.")}
          </span>
        </div>
      )}
      {mode !== "forgot" && (
        <PasswordField name="password" label={mode === "reset" ? "New password" : "Password"}
          current={mode === "login"} value={password} onChange={setPassword} error={error("password")}
          recovery={mode === "login" ? href("/forgot-password") : undefined}
          help={choosingPassword ? "Use 8–72 characters." : undefined} />
      )}
      {choosingPassword && (
        <PasswordField name="confirmPassword" label="Confirm password" value={confirmation}
          onChange={setConfirmation} error={mismatch ? "Passwords don’t match." : confirmation !== password || !confirmation ? error("confirmPassword") : undefined}
          help={confirmation && password === confirmation ? "Passwords match." : undefined} />
      )}
      <button className="btn btn-primary btn-lg" type="submit" disabled={pending}>
        {pending ? config.pending : config.label} {!pending && <Icon name="arrow-right" size={16} />}
      </button>
      <div className="auth-links">
        {mode === "login" && <span>New to EasyPrompt? <Link href={href("/signup")}>Create an account</Link></span>}
        {creating && <span>Already have an account? <Link href={href("/login")}>Log in</Link></span>}
        {mode === "forgot" && <Link href={href("/login")}>Back to login</Link>}
        {mode === "reset" && <Link href={href("/forgot-password")}>Request a new link</Link>}
      </div>
    </form>
  );
}
