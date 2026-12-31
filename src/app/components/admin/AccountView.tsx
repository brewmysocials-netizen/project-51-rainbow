"use client";

import { useState } from "react";
import { api } from "./api";
import DeviceList from "./DeviceList";
import PasswordFields, { readPasswords } from "./PasswordFields";
import type { Notify } from "./shared";
import { useTeam } from "./useTeam";
import styles from "./Admin.module.css";

export default function AccountView({
  email,
  notify,
  sessionEnded,
}: {
  email: string;
  notify: Notify;
  sessionEnded: (status: number) => boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { team, error: loadError, load, logOut } = useTeam(notify, sessionEnded);
  const sessions = team?.find((member) => member.email === email)?.sessions;

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = readPasswords(form);
    if ("error" in input) return setError(input.error);
    setBusy(true);
    setError("");
    const result = await api("/api/admin/account", "PUT", input);
    setBusy(false);
    if (result.ok) {
      form.reset();
      notify("Password changed. Your other devices were logged out.");
      await load();
    } else if (!sessionEnded(result.status)) setError(result.error);
  }

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1>Your account</h1>
          <p>Logged in as {email}</p>
        </div>
      </div>
      <div className={styles.accountColumns}>
        <form className={styles.panel} onSubmit={changePassword}>
          <h2>Change password</h2>
          <PasswordFields email={email} />
          <p className={styles.errorText} role="alert">
            {error}
          </p>
          <button className={styles.primary} disabled={busy}>
            Change password
          </button>
        </form>
        <section className={styles.panel}>
          <h2>Your devices</h2>
          <p className={styles.muted}>
            Each device stays logged in for 7 days. Log out any you do not recognise, then change
            your password.
          </p>
          {sessions ? (
            <DeviceList sessions={sessions} onLogOut={({ id }) => void logOut({ id })} />
          ) : (
            <p role="status">{loadError || "Loading your devices…"}</p>
          )}
          {sessions && sessions.length > 1 ? (
            <button type="button" className={styles.button} onClick={() => void logOut({ email })}>
              Log out all other devices
            </button>
          ) : null}
        </section>
      </div>
    </>
  );
}
