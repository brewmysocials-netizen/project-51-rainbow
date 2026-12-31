"use client";

import { useState } from "react";
import { COLLECTIONS, slugify, type CategoryCollectionId } from "@/lib/content/collections";
import { api } from "./api";
import { Dialog } from "./ui";
import styles from "./Admin.module.css";

/** Adds a category by name without leaving the editor. Its other details can be filled in later. */
export default function NewCategoryDialog({
  id,
  onAdded,
  onClose,
}: {
  id: CategoryCollectionId;
  onAdded: (slug: string) => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const collection = COLLECTIONS[id];

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    const slug = slugify(name);
    if (!slug) return setError("Enter a name with letters or numbers.");
    setBusy(true);
    const defaults = Object.fromEntries(collection.fields.map((f) => [f.name, f.initial ?? ""]));
    const result = await api(`/api/admin/content/${id}`, "POST", {
      data: { ...defaults, name, slug },
      published: true,
      position: null,
    });
    if (result.ok) return onAdded(slug);
    setBusy(false);
    setError(
      result.fields.slug ? "There is already a category like this." : result.fields.name || result.error
    );
  }

  return (
    <Dialog label={`New ${collection.singular}`} onClose={() => !busy && onClose()}>
      <h2>New {collection.singular}</h2>
      <form onSubmit={submit}>
        <div className={styles.field}>
          <label htmlFor="new-category">Name</label>
          <input
            id="new-category"
            name="name"
            autoFocus
            required
            maxLength={collection.fields.find((field) => field.name === "name")?.max}
          />
          <p className={styles.errorText} role="alert">
            {error}
          </p>
        </div>
        <div className={styles.dialogActions}>
          <button type="button" className={styles.button} disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button className={styles.primary} disabled={busy}>
            {busy ? "Adding…" : "Add category"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
