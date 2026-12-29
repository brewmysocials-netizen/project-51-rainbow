"use client";

import { useState } from "react";
import type { TeamMember } from "@/lib/content/team";
import { api } from "./api";
import DeviceList from "./DeviceList";
import { Icon } from "./icons";
import { count, type Notify } from "./shared";
import { Dialog, Menu } from "./ui";
import { useTeam } from "./useTeam";
import styles from "./Admin.module.css";

type Change = { kind: "add" } | { kind: "reset" | "remove"; member: TeamMember };

const nameOf = (member: TeamMember) => member.name || member.email;

export default function TeamView({
  email,
  notify,
  sessionEnded,
}: {
  email: string;
  notify: Notify;
  sessionEnded: (status: number) => boolean;
}) {
  const { team, error, load, logOut } = useTeam(notify, sessionEnded);
  const [change, setChange] = useState<Change | null>(null);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1>Team</h1>
          <p>Everyone here can change the whole website and manage this team.</p>
        </div>
        <button type="button" className={styles.primary} onClick={() => setChange({ kind: "add" })}>
          <Icon name="plus" size={18} />
          Add person
        </button>
      </div>

      {team ? (
        <ul className={styles.team}>
          {team.map((member) => (
            <li key={member.email} className={styles.panel}>
              <div className={styles.memberHead}>
                <span className={styles.avatar} aria-hidden="true">
                  {nameOf(member).charAt(0).toUpperCase()}
                </span>
                <div>
                  <h2>
                    {nameOf(member)}
                    {member.email === email ? " (you)" : ""}
                  </h2>
                  {member.name ? <p className={styles.muted}>{member.email}</p> : null}
                  {member.temporaryUntil ? (
                    <p className={styles.pending}>{temporaryText(member.temporaryUntil)}</p>
                  ) : null}
                </div>
                {member.email === email ? (
                  <a className={styles.button} href="#/account">
                    Change password
                  </a>
                ) : (
                  <Menu
                    label={`Actions for ${nameOf(member)}`}
                    items={[
                      {
                        label: "Reset password",
                        icon: "account",
                        onSelect: () => setChange({ kind: "reset", member }),
                      },
                      {
                        label: "Log out everywhere",
                        icon: "logout",
                        disabled: member.sessions.length === 0,
                        onSelect: () => void logOut({ email: member.email }),
                      },
                      {
                        label: "Remove from team",
                        icon: "trash",
                        danger: true,
                        onSelect: () => setChange({ kind: "remove", member }),
                      },
                    ]}
                  />
                )}
              </div>
              <DeviceList sessions={member.sessions} onLogOut={({ id }) => void logOut({ id })} />
            </li>
          ))}
        </ul>
      ) : error ? (
        <div className={styles.empty}>
          <h2>The team did not load</h2>
          <p>{error}</p>
          <button type="button" className={styles.button} onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : (
        <p role="status">Loading the team…</p>
      )}

      {change ? (
        <ChangeDialog
          change={change}
          sessionEnded={sessionEnded}
          onDone={load}
          onClose={() => setChange(null)}
          notify={notify}
        />
      ) : null}
    </>
  );
}

function temporaryText(until: number): string {
  const days = Math.ceil((until - Date.now()) / 86_400_000);
  return days > 0
    ? `Has a temporary password. It stops working in ${count(days, "day")}.`
    : "Their temporary password has run out. Reset it to let them in.";
}

const TEXT = {
  add: {
    title: "Add a person",
    text: "They get full access to this dashboard, including this page.",
    action: "Add person",
    method: "POST",
  },
  reset: {
    title: "Reset password",
    text: "Their old password stops working and they are logged out everywhere.",
    action: "Reset password",
    method: "PUT",
  },
  remove: {
    title: "Remove from team",
    text: "They are logged out straight away and can no longer log in. What they made stays on the website.",
    action: "Remove",
    method: "DELETE",
  },
} as const;

function ChangeDialog({
  change,
  notify,
  sessionEnded,
  onDone,
  onClose,
}: {
  change: Change;
  notify: Notify;
  sessionEnded: (status: number) => boolean;
  onDone: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const text = TEXT[change.kind];

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = change.kind === "add" ? String(data.get("email")) : change.member.email;
    setBusy(true);
    setError("");
    const result = await api<{ temporaryPassword?: string }>("/api/admin/team", text.method, {
      email,
      name: data.get("name") ?? "",
      password: data.get("password"),
    });
    setBusy(false);
    if (!result.ok) {
      if (!sessionEnded(result.status)) setError(result.error);
      return;
    }
    void onDone();
    if (result.data.temporaryPassword) {
      setCreated({ email: email.trim().toLowerCase(), password: result.data.temporaryPassword });
    } else {
      notify("Removed from the team.");
      onClose();
    }
  }

  if (created) {
    const message = `Dashboard: ${window.location.origin}/admin\nEmail: ${created.email}\nTemporary password: ${created.password}`;
    return (
      <Dialog label="Temporary password" onClose={onClose}>
        <h2>Send them these details</h2>
        <p>
          This password is shown only once and works for 7 days. They choose their own when they
          first log in.
        </p>
        <pre className={styles.secret}>{message}</pre>
        <div className={styles.dialogActions}>
          <button
            type="button"
            className={styles.button}
            onClick={() =>
              navigator.clipboard.writeText(message).then(
                () => notify("Copied the login details."),
                () => notify("The browser blocked copying. Select the text instead.", true)
              )
            }
          >
            <Icon name="copy" size={17} />
            Copy
          </button>
          <button type="button" className={styles.primary} onClick={onClose}>
            Done
          </button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog label={text.title} onClose={() => !busy && onClose()}>
      <h2>
        {change.kind === "add" ? text.title : `${text.title}: ${nameOf(change.member)}`}
      </h2>
      <p>{text.text}</p>
      <form onSubmit={submit}>
        {change.kind === "add" ? (
          <>
            <div className={styles.field}>
              <label htmlFor="member-name">Name</label>
              <input id="member-name" name="name" autoComplete="off" autoFocus required maxLength={80} />
            </div>
            <div className={styles.field}>
              <label htmlFor="member-email">Email</label>
              <input id="member-email" name="email" type="email" autoComplete="off" required maxLength={254} />
            </div>
          </>
        ) : null}
        <div className={styles.field}>
          <label htmlFor="member-confirm">Your own password</label>
          <input
            id="member-confirm"
            name="password"
            type="password"
            autoComplete="current-password"
            autoFocus={change.kind !== "add"}
            required
            maxLength={256}
          />
          <p className={styles.help}>Asked again to make sure it is you.</p>
        </div>
        <p className={styles.errorText} role="alert">
          {error}
        </p>
        <div className={styles.dialogActions}>
          <button type="button" className={styles.button} disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button
            className={change.kind === "remove" ? styles.danger : styles.primary}
            disabled={busy}
          >
            {busy ? "Working…" : text.action}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
