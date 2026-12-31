"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";
import BrandFrame from "./BrandFrame";
import styles from "./Admin.module.css";

export default function AdminLogin() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const result = await api("/api/admin/login", "POST", {
      email: form.get("email"),
      password: form.get("password"),
    });
    if (result.ok) {
      router.refresh();
      return;
    }
    setError(result.error);
    setBusy(false);
  }

  return (
    <BrandFrame>
      <form className={styles.frameForm} onSubmit={submit}>
        <h1>Log in</h1>
        <label className={styles.loginField}>
          Email
          <input name="email" type="email" autoComplete="username" required maxLength={254} />
        </label>
        <label className={styles.loginField}>
          Password
          <input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={256}
          />
        </label>
        <label className={styles.showPassword}>
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show password
        </label>
        <p className={styles.errorText} role="alert">
          {error}
        </p>
        <button className={styles.primary} disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
        <p className={styles.help}>
          Forgot your password? Ask a teammate to reset it for you on their Team page.
        </p>
      </form>
    </BrandFrame>
  );
}
