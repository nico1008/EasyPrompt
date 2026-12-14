"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type GlyphName } from "@/components/Icon";
import "./CatalogControls.css";

export function CatalogMenu({
  label,
  valueLabel,
  icon,
  active = false,
  children,
}: {
  label: string;
  valueLabel?: string;
  icon: GlyphName;
  active?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLButtonElement>('[role^="menuitem"]')?.focus();
    });
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  function navigateMenu(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([disabled])')
    );
    if (!items.length) return;
    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home"
      ? 0
      : event.key === "End"
        ? items.length - 1
        : event.key === "ArrowDown"
          ? (current + 1 + items.length) % items.length
          : (current - 1 + items.length) % items.length;
    items[next]?.focus();
  }

  return (
    <div className={`catalog-menu${open ? " is-open" : ""}`} ref={rootRef}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`catalog-menu-trigger${active ? " is-active" : ""}`}
        aria-label={valueLabel ? `${label}: ${valueLabel}` : label}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-haspopup="menu"
        title={valueLabel ? `${label}: ${valueLabel}` : label}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name={icon} size={15} />
        <span>{valueLabel ?? label}</span>
        <Icon name="chevron" size={13} />
      </button>
      {open && (
        <div
          id={menuId}
          className="catalog-menu-popover"
          role="menu"
          aria-label={label}
          onKeyDown={navigateMenu}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("button")) {
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function CatalogMenuSection({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="catalog-menu-section">
      {label && <span className="catalog-menu-label">{label}</span>}
      {children}
    </div>
  );
}
