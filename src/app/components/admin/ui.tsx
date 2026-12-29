"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import SiteImage from "@/app/components/common/SiteImage";
import { Icon, type IconName } from "./icons";
import styles from "./Admin.module.css";

export function Dialog({
  label,
  className,
  onClose,
  children,
}: {
  label: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`${styles.dialog} ${className ?? ""}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.dialogBody}>{children}</div>
    </dialog>
  );
}

export interface Confirmation {
  title: string;
  text: string;
  action: string;
  cancel?: string;
  danger?: boolean;
  run: () => void | Promise<void>;
}

export function ConfirmDialog({
  confirmation,
  onClose,
}: {
  confirmation: Confirmation;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog label={confirmation.title} onClose={() => !busy && onClose()}>
      <h2>{confirmation.title}</h2>
      <p>{confirmation.text}</p>
      <div className={styles.dialogActions}>
        <button type="button" className={styles.button} disabled={busy} onClick={onClose}>
          {confirmation.cancel ?? "Cancel"}
        </button>
        <button
          type="button"
          className={confirmation.danger ? styles.danger : styles.primary}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await confirmation.run();
            onClose();
          }}
        >
          {confirmation.action}
        </button>
      </div>
    </Dialog>
  );
}

export interface MenuItem {
  label: string;
  icon?: IconName;
  danger?: boolean;
  disabled?: boolean;
  href?: string;
  onSelect?: () => void;
}

export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>("[role=menuitem]:not(:disabled)")?.focus();
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const all = [
        ...(root.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)") ?? []),
      ];
      const step = event.key === "ArrowDown" ? 1 : -1;
      const at = all.indexOf(document.activeElement as HTMLElement);
      all[(at + step + all.length) % all.length]?.focus();
    }
  }

  return (
    <div className={styles.menuRoot} ref={root} onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        type="button"
        className={styles.iconButton}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" />
      </button>
      {open ? (
        <div className={styles.menu} role="menu" aria-label={label}>
          {items.map((item) =>
            item.href ? (
              <a
                key={item.label}
                role="menuitem"
                href={item.href}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
              >
                {item.icon ? <Icon name={item.icon} size={17} /> : null}
                {item.label}
              </a>
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={item.danger ? styles.menuDanger : undefined}
                onClick={() => {
                  setOpen(false);
                  item.onSelect?.();
                }}
              >
                {item.icon ? <Icon name={item.icon} size={17} /> : null}
                {item.label}
              </button>
            )
          )}
        </div>
      ) : null}
    </div>
  );
}

export function Switch({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={styles.switch}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

export function Thumb({ src, icon, sizes }: { src: string; icon: IconName; sizes: string }) {
  return (
    <span className={styles.thumb}>
      {src ? <SiteImage src={src} alt="" fill sizes={sizes} /> : <Icon name={icon} />}
    </span>
  );
}
