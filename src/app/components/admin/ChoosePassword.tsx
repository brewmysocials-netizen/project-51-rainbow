"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";
import BrandFrame from "./BrandFrame";
import PasswordFields, { readPasswords } from "./PasswordFields";
import styles from "./Admin.module.css";

/** Shown after logging in with a temporary password. */
export default function ChoosePassword({ email }: { email: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = readPasswords(event.currentTarget);
    if ("error" in input) return setError(input.error);
    setBusy(true);
    setError("");
    const result = await api("/api/admin/account", "PUT", input);
    if (result.ok || result.status === 401) return router.refresh();
    setError(result.error);
    setBusy(false);
  }

  return (
    <BrandFrame>
      <form className={styles.frameForm} onSubmit={submit}>
        <h1>Choose your own password</h1>
        <p>The one you were given is temporary. Only you will know the new one.</p>
        <PasswordFields email={email} currentLabel="Temporary password" />
        <p className={styles.errorText} role="alert">
          {error}
        </p>
        <button className={styles.primary} disabled={busy}>
          {busy ? "Saving…" : "Save and open the dashboard"}
        </button>
        <button
          type="button"
          className={styles.button}
          disabled={busy}
          onClick={async () => {
            await api("/api/admin/logout", "POST");
            router.refresh();
          }}
        >
          Log out
        </button>
      </form>
    </BrandFrame>
  );
}
