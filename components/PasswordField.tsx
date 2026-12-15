"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";
import "./PasswordField.css";

export function PasswordField({ name, label, current, readOnly, error, help, onChange, value, recovery }: {
  name: "password" | "confirmPassword";
  label: string;
  current?: boolean;
  readOnly?: boolean;
  error?: string;
  help?: string;
  recovery?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field password-field">
      <div className="auth-label">
        <label htmlFor={name}>{label}</label>
        {recovery && <Link href={recovery}>Forgot password?</Link>}
      </div>
      <div className="auth-secret">
        <input id={name} name={name} className="input" type={visible ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"} required readOnly={readOnly}
          spellCheck={false} autoCapitalize="none" autoCorrect="off"
          value={value} onChange={event => onChange(event.target.value)}
          aria-invalid={Boolean(error)} aria-describedby={error || help ? name + "-help" : undefined} />
        <button type="button" aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          onClick={() => setVisible(!visible)}>
          <Icon name={visible ? "eyeOff" : "eye"} size={17} />
        </button>
      </div>
      {(error || help) && <span id={name + "-help"} className={error ? "field-error" : "helper"}>{error || help}</span>}
    </div>
  );
}
