"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PasswordField } from "@/components/PasswordField";
import { Icon } from "@/components/Icon";
import { updateProfileAction, updatePasswordAction, deleteAccountAction } from "@/lib/auth/actions";
import { usernameSchema, type ActionState } from "@/lib/auth/schemas";
import { refreshAccountState } from "@/lib/supabase/useUser";

const sections = [
  { id: "profile", label: "Profile", icon: "user" },
  { id: "security", label: "Security", icon: "shield" },
  { id: "pro", label: "Pro access", icon: "zap" },
] as const;

export function AccountForms({ username, bio, email, profileUnavailable, children }: {
  username: string;
  bio: string;
  email?: string;
  profileUnavailable: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const active = sections.find(section => section.id === params.get("section"))?.id ?? "profile";

  // Preserve old anchor links while keeping section changes in App Router history.
  useEffect(() => {
    function syncLegacyAnchor() {
      const hash = window.location.hash.slice(1);
      if (!["password", "danger-zone", "security", "profile", "pro"].includes(hash)) return;
      const section = hash === "password" || hash === "danger-zone" ? "security" : hash;
      const path = section === "profile" ? "/settings" : "/settings?section=" + section;
      router.replace(path + (hash === "danger-zone" ? "#danger-zone" : ""));
    }
    syncLegacyAnchor();
    window.addEventListener("hashchange", syncLegacyAnchor);
    return () => window.removeEventListener("hashchange", syncLegacyAnchor);
  }, [router]);

  return (
    <>
      <header className="settings-title">
        <h1>Settings</h1>
        {username && <Link className="btn btn-ghost btn-sm" href={"/" + username}>
          <Icon name="globe" size={15} /> View profile
        </Link>}
      </header>
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {sections.map(section => (
            <a key={section.id} href={section.id === "profile" ? "/settings" : "/settings?section=" + section.id}
              aria-current={active === section.id ? "page" : undefined}
              onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                if (active !== section.id) window.history.pushState(null, "", event.currentTarget.href);
              }}>
              <Icon name={section.icon} size={16} />{section.label}
            </a>
          ))}
        </nav>
        <div className="settings-content">
          <div hidden={active !== "profile"}>
            {profileUnavailable
              ? <div className="settings-card"><h2>Couldn’t load your profile</h2>
                  <p>Reload the page to try again. Your other settings are still available.</p>
                  <button className="btn btn-ghost btn-sm" onClick={() => window.location.reload()}>Reload</button>
                </div>
              : <ProfileForm username={username} bio={bio} />}
          </div>
          {active === "security" && <Security email={email} />}
          <div hidden={active !== "pro"}>{children}</div>
        </div>
      </div>
    </>
  );
}

function useFormFeedback(state: ActionState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.fieldErrors || state.error) {
      ref.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"][tabindex]')?.focus();
    }
  }, [state]);
  return ref;
}

function ProfileForm({ username, bio }: { username: string; bio: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, {});
  const [name, setName] = useState(username);
  const [text, setText] = useState(bio);
  const [edited, setEdited] = useState(false);
  const ref = useFormFeedback(state);
  const normalized = name.trim().toLowerCase();
  const changed = normalized !== username || text.trim() !== bio.trim();
  const nameError = !edited && state.fieldErrors?.username?.[0];
  const bioError = !edited && state.fieldErrors?.bio?.[0];
  const valid = usernameSchema.safeParse(normalized).success;

  useEffect(() => {
    if (state.ok) {
      setName(username);
      setText(bio);
      refreshAccountState();
    }
  }, [state, username, bio]);

  function discard() {
    setName(username);
    setText(bio);
    setEdited(true);
    ref.current?.querySelector("input")?.focus();
  }

  return (
    <div className="settings-profile">
      <form className="settings-card" ref={ref} action={action} onSubmit={() => setEdited(false)}
        onChange={() => setEdited(true)} noValidate>
        <header><h2>Public profile</h2><p>Choose how people see you and your published work.</p></header>
        <div className="field">
          <label htmlFor="a-user">Username</label>
          <input id="a-user" className="input" name="username" value={name} required readOnly={pending}
            autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={30}
            placeholder="your-name" onChange={event => setName(event.target.value)}
            aria-invalid={Boolean(nameError)} aria-describedby="name-hint" />
          <span id="name-hint" className={nameError ? "field-error" : "helper"}>
            {nameError || (!valid ? "Use 3–30 letters or numbers with optional single hyphens." :
              username && username !== normalized ? "Your profile link will change. The old link won’t redirect." :
              "Your username is part of your public profile link.")}
          </span>
        </div>
        <div className="field">
          <label htmlFor="a-bio">Bio <span>Optional</span></label>
          <textarea id="a-bio" name="bio" className="textarea" rows={4} maxLength={200} value={text}
            placeholder="What do you build? Who is it for?" readOnly={pending}
            onChange={event => setText(event.target.value)} aria-invalid={Boolean(bioError)} aria-describedby="bio-count" />
          <div id="bio-count"><span className="field-error">{bioError}</span><small>{text.length} / 200</small></div>
        </div>
        {!edited && state.error && <p className="field-error" role="alert" tabIndex={-1}>{state.error}</p>}
        <footer>
          {!edited && state.ok && <span className="settings-success" role="status"><Icon name="check" size={15} /> Profile updated</span>}
          {changed && <button className="btn btn-ghost btn-sm" type="button" disabled={pending} onClick={discard}>Discard</button>}
          <button className="btn btn-primary btn-sm" disabled={!changed || pending}>{pending ? "Saving…" : "Save changes"}</button>
        </footer>
      </form>
      <aside className="settings-preview" aria-label="Profile preview">
        <div className="preview-board"><span><Icon name="eye" size={14} /> Live preview</span></div>
        <div className="preview-body">
          <span className="preview-initial" aria-hidden="true">{normalized[0]?.toUpperCase() || "?"}</span>
          <strong>{normalized || "Your username"}</strong>
          {valid && <code>/{normalized}</code>}
          {text.trim() && <p>{text.trim()}</p>}
        </div>
        <div className="preview-note"><Icon name="lock" size={15} />Your email and private work stay hidden.</div>
      </aside>
    </div>
  );
}

function Security({ email }: { email?: string }) {
  const [state, action, pending] = useActionState(updatePasswordAction, {});
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [edited, setEdited] = useState(false);
  const ref = useFormFeedback(state);
  useEffect(() => {
    if (state.ok) {
      setPassword("");
      setConfirmation("");
    }
  }, [state]);

  return (
    <div className="settings-security">
      <form className="settings-card" ref={ref} action={action} onSubmit={() => setEdited(false)}
        onChange={() => setEdited(true)} noValidate>
        <header><h2>Sign-in and security</h2>
          {email && <p className="settings-email"><Icon name="email" size={16} />{email}</p>}
        </header>
        <PasswordField readOnly={pending} label="New password" name="password" value={password} onChange={setPassword}
          error={!edited ? state.fieldErrors?.password?.[0] : undefined} help="Use 8–72 characters." />
        <PasswordField readOnly={pending} label="Confirm new password" name="confirmPassword" value={confirmation} onChange={setConfirmation}
          error={confirmation && !password.startsWith(confirmation) ? "Passwords don’t match." : !edited ? state.fieldErrors?.confirmPassword?.[0] : undefined}
          help={confirmation && confirmation === password ? "Passwords match." : undefined} />
        {!edited && state.error && <p role="alert" className="field-error" tabIndex={-1}>{state.error}</p>}
        <footer>
          {!edited && state.ok && <span className="settings-success" role="status"><Icon name="check" size={15} /> Password updated</span>}
          <button className="btn btn-primary btn-sm" disabled={pending || !password || !confirmation}>{pending ? "Updating…" : "Update password"}</button>
        </footer>
      </form>
      <DeleteAccount />
    </div>
  );
}

function DeleteAccount() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(deleteAccountAction, {});
  const [confirmation, setConfirmation] = useState("");
  const [attempted, setAttempted] = useState(false);
  return (
    <section className="settings-card settings-delete" id="danger-zone">
      <div><h3>Delete account</h3><p>Permanently remove your account and its content.</p></div>
      <button className="btn btn-sm" onClick={() => {
        setAttempted(false);
        setConfirmation("");
        dialog.current?.showModal();
      }}>Delete account</button>
      <dialog ref={dialog} aria-labelledby="delete-title" onCancel={event => { if (pending) event.preventDefault(); }}>
        <form className="settings-card" action={action} onSubmit={() => setAttempted(true)}>
          <header><h2 id="delete-title">Delete your account?</h2>
            <p>This will permanently delete your profile, Templates, Prompts, Workflows and Favorites. Public links to your work will stop working. This can’t be undone.</p>
          </header>
          <div className="field">
            <label htmlFor="confirmation">Type DELETE to confirm</label>
            <input id="confirmation" name="confirmation" className="input" autoComplete="off" spellCheck={false}
              value={confirmation} onChange={event => setConfirmation(event.target.value)} readOnly={pending} />
          </div>
          {attempted && !pending && state.error && <p className="field-error" role="alert">{state.error}</p>}
          <footer>
            <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</button>
            <button className="btn btn-sm settings-remove" disabled={pending || confirmation !== "DELETE"}>{pending ? "Deleting…" : "Delete permanently"}</button>
          </footer>
        </form>
      </dialog>
    </section>
  );
}
