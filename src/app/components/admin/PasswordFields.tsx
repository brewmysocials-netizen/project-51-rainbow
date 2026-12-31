import styles from "./Admin.module.css";

export function readPasswords(
  form: HTMLFormElement
): { current: string; next: string } | { error: string } {
  const data = new FormData(form);
  const next = String(data.get("next"));
  if (next.length < 14) return { error: "Use at least 14 characters for the new password." };
  if (next !== data.get("again")) return { error: "The new passwords do not match." };
  return { current: String(data.get("current")), next };
}

export default function PasswordFields({
  email,
  currentLabel = "Current password",
}: {
  email: string;
  currentLabel?: string;
}) {
  return (
    <>
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      {(
        [
          ["current", currentLabel, "current-password"],
          ["next", "New password", "new-password"],
          ["again", "New password again", "new-password"],
        ] as const
      ).map(([name, label, autoComplete]) => (
        <div className={styles.field} key={name}>
          <label htmlFor={`password-${name}`}>{label}</label>
          <input
            id={`password-${name}`}
            name={name}
            type="password"
            autoComplete={autoComplete}
            maxLength={256}
            required
          />
          {name === "next" ? <p className={styles.help}>At least 14 characters.</p> : null}
        </div>
      ))}
    </>
  );
}
