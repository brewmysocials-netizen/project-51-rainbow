"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import FramedImage from "@/app/components/common/FramedImage";
import SiteImage from "@/app/components/common/SiteImage";
import {
  parseEntry,
  slugify,
  type Collection,
  type CollectionId,
  type Entry,
  type Field,
} from "@/lib/content/collections";
import { api, uploadFile } from "./api";
import { Icon } from "./icons";
import { MediaPicker } from "./MediaLibrary";
import NewCategoryDialog from "./NewCategoryDialog";
import { collectionFor, groupOf, publicPath, type Content } from "./shared";
import { Menu, Switch, type Confirmation } from "./ui";
import styles from "./Admin.module.css";

interface Props {
  id: CollectionId;
  entry: Entry | null;
  copyOf?: Entry;
  content: Content;
  siteUrl: string;
  onDirty: (dirty: boolean) => void;
  confirm: (confirmation: Confirmation) => void;
  onDelete: (entry: Entry) => Promise<void>;
  /** Loads the content again after a category was added here. */
  reload: () => Promise<void>;
  onSaved: (message: string) => Promise<void>;
}

function initialValues(collection: Collection, entry: Entry | null, copyOf?: Entry) {
  const source = entry ?? copyOf;
  const values = Object.fromEntries(
    collection.fields.map((field) => {
      const value = source?.data[field.name];
      const text = Array.isArray(value) ? value.join("\n\n") : (value ?? "");
      if (field.optionsFrom) return [field.name, slugify(text)];
      return [field.name, text || ((source ? field.whenEmpty : field.initial) ?? "")];
    })
  );
  if (!entry && copyOf) {
    values[collection.titleField] = `${values[collection.titleField]} (copy)`;
    if ("slug" in values) values.slug = slugify(values[collection.titleField]);
  }
  return values;
}

export default function EntryEditor({
  id,
  entry,
  copyOf,
  content,
  siteUrl,
  onDirty,
  confirm,
  onDelete,
  reload,
  onSaved,
}: Props) {
  const collection = useMemo(() => collectionFor(id, content), [id, content]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    initialValues(collection, entry, copyOf)
  );
  const [published, setPublished] = useState(entry?.published ?? !copyOf);
  const [slugEdited, setSlugEdited] = useState(entry !== null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState<"saving" | `uploading:${string}` | null>(null);
  const [addingCategory, setAddingCategory] = useState<Field | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  // Products and posts refer to a category by its slug.
  const slugFixed = Boolean(collection.parent && entry);
  const hasSlug = collection.fields.some((field) => field.type === "slug");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        form.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function change(name: string, value: string) {
    onDirty(true);
    setValues((previous) => {
      const next = { ...previous, [name]: value };
      if (hasSlug && !slugEdited && name === collection.titleField) next.slug = slugify(value);
      return next;
    });
    setErrors((previous) => ({ ...previous, [name]: "" }));
  }

  async function upload(field: Field, file: File) {
    if (busy) return;
    setErrors((previous) => ({ ...previous, [field.name]: "" }));
    if ((file.type === "application/pdf") !== (field.type === "pdf")) {
      const message = field.type === "pdf" ? "Choose a PDF file." : "Choose an image file.";
      setErrors((previous) => ({ ...previous, [field.name]: message }));
      return;
    }
    setBusy(`uploading:${field.name}`);
    const result = await uploadFile(file);
    if (result.ok) change(field.name, result.data.path);
    else setErrors((previous) => ({ ...previous, [field.name]: result.error }));
    setBusy(null);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const showErrors = (fields: Record<string, string>) => {
      setErrors(fields);
      const first = collection.fields.find((field) => fields[field.name]);
      if (first) document.getElementById(`field-${first.name}`)?.focus();
    };
    // No position is sent, so the item keeps its place in the list.
    const body = { data: values, published, position: null };
    const parsed = parseEntry(collection, body);
    if (!parsed.ok) {
      showErrors(parsed.errors);
      setFormError("Check the marked fields.");
      return;
    }
    setBusy("saving");
    setFormError("");
    const base = `/api/admin/content/${id}`;
    const result = entry
      ? await api(`${base}/${entry.id}`, "PUT", body)
      : await api(base, "POST", body);
    if (result.ok) {
      await onSaved(published ? "Saved. It’s live on the website." : "Saved. It’s hidden from visitors.");
      return;
    }
    showErrors(result.fields);
    setFormError(
      result.status === 401
        ? "You have been logged out. Copy your text, then reload the page to log in."
        : result.error
    );
    setBusy(null);
  }

  function fileField(field: Field) {
    const value = values[field.name];
    const isPdf = field.type === "pdf";
    const uploading = busy === `uploading:${field.name}`;
    return (
      <div
        className={styles.dropzone}
        data-over={dropTarget === field.name}
        data-filled={Boolean(value)}
        onDragOver={(event) => {
          event.preventDefault();
          setDropTarget(field.name);
        }}
        onDragLeave={() => setDropTarget(null)}
        onDrop={(event) => {
          event.preventDefault();
          setDropTarget(null);
          const file = event.dataTransfer.files[0];
          if (file) void upload(field, file);
        }}
      >
        {value && !isPdf ? (
          <span className={styles.dropPreview}>
            <SiteImage src={value} alt="Current image" fill sizes="320px" />
          </span>
        ) : null}
        {value && isPdf ? (
          <a href={value} target="_blank" rel="noopener noreferrer" className={styles.pdfLink}>
            <Icon name="file" />
            Open current PDF
          </a>
        ) : null}
        <div className={styles.dropActions}>
          <p role="status">
            {uploading
              ? "Uploading…"
              : `Drop ${isPdf ? "a PDF" : "an image"} here${value ? " to replace it" : ""}, or`}
          </p>
          <label className={styles.button} data-disabled={busy !== null}>
            Choose file
            <input
              id={`field-${field.name}`}
              type="file"
              accept={isPdf ? "application/pdf" : "image/jpeg,image/png,image/webp,image/gif"}
              aria-label={`${field.label}: choose file`}
              aria-describedby={`help-${field.name}`}
              disabled={busy !== null}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(field, file);
                event.target.value = "";
              }}
            />
          </label>
          {isPdf ? null : (
            <button
              type="button"
              className={styles.button}
              disabled={busy !== null}
              onClick={() => setPicking(field.name)}
            >
              Pick from library
            </button>
          )}
          {value && !field.required ? (
            <button type="button" className={styles.dangerQuiet} onClick={() => change(field.name, "")}>
              Remove
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  function control(field: Field) {
    const common = {
      id: `field-${field.name}`,
      value: values[field.name],
      "aria-invalid": Boolean(errors[field.name]),
      "aria-describedby": `help-${field.name}`,
    };
    switch (field.type) {
      case "textarea":
      case "paragraphs":
        return (
          <textarea
            {...common}
            rows={field.type === "paragraphs" ? 18 : 4}
            maxLength={field.max}
            onChange={(event) => change(field.name, event.target.value)}
          />
        );
      case "select":
        return (
          <div className={styles.selectRow}>
            <select {...common} onChange={(event) => change(field.name, event.target.value)}>
              <option value="">Choose…</option>
              {field.options?.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {field.optionsFrom ? (
              <button
                type="button"
                className={styles.button}
                onClick={() => setAddingCategory(field)}
              >
                <Icon name="plus" size={17} />
                New category
              </button>
            ) : null}
          </div>
        );
      case "choice":
        return (
          <div
            className={styles.choices}
            role="radiogroup"
            aria-label={field.label}
            aria-describedby={`help-${field.name}`}
          >
            {field.options?.map((option, index) => (
              <label key={option.value}>
                <input
                  id={index === 0 ? `field-${field.name}` : undefined}
                  type="radio"
                  name={field.name}
                  value={option.value}
                  checked={values[field.name] === option.value}
                  onChange={() => change(field.name, option.value)}
                />
                {option.swatch ? (
                  <span className={styles.swatch} style={{ background: option.swatch }} />
                ) : null}
                {option.label}
              </label>
            ))}
          </div>
        );
      case "image":
      case "pdf":
        return fileField(field);
      default:
        return (
          <input
            {...common}
            type={field.type === "date" ? "date" : "text"}
            readOnly={field.type === "slug" && slugFixed}
            maxLength={field.max}
            onChange={(event) => {
              if (field.type === "slug") setSlugEdited(true);
              change(field.name, event.target.value);
            }}
          />
        );
    }
  }

  const draft: Entry = { id: "preview", position: 0, published, data: values };
  const title = values[collection.titleField];
  const picture = values.thumbnail || values.image;
  const summary = values.excerpt || values.description || "";

  return (
    <>
    <form ref={form} onSubmit={save} noValidate data-hue={id}>
      <div className={styles.editorHead}>
        <a className={styles.iconButton} href={`#/${id}`} aria-label={`Back to ${collection.label}`}>
          <Icon name="back" />
        </a>
        <h1>{entry ? title || "Untitled" : `New ${collection.singular}`}</h1>
        {entry ? (
          <Menu
            label="More actions"
            items={[
              ...(entry.published
                ? [
                    {
                      label: "View on website",
                      icon: "external" as const,
                      href: `${siteUrl}${publicPath(id, entry)}`,
                    },
                  ]
                : []),
              {
                label: "Delete",
                icon: "trash",
                danger: true,
                onSelect: () =>
                  confirm({
                    title: `Delete “${title}”?`,
                    text: "It is removed from the website straight away and cannot be brought back.",
                    action: "Delete",
                    danger: true,
                    run: () => onDelete(entry),
                  }),
              },
            ]}
          />
        ) : null}
        <button className={styles.primary} disabled={busy !== null} title="Ctrl S">
          {busy === "saving" ? "Saving…" : "Save"}
        </button>
      </div>
      <p className={styles.errorText} role="alert">
        {formError}
      </p>

      <div className={styles.editorColumns}>
        <div className={styles.panel}>
          {collection.fields.map((field) => {
            const length = values[field.name].length;
            const nearLimit = field.max && length > field.max * 0.8;
            return (
              <div className={styles.field} key={field.name} data-short={field.type === "date"}>
                <div className={styles.fieldHead}>
                  <label htmlFor={`field-${field.name}`}>{field.label}</label>
                  <span>
                    {nearLimit ? `${length} of ${field.max}` : field.required ? "" : "Optional"}
                  </span>
                </div>
                {control(field)}
                <p
                  id={`help-${field.name}`}
                  className={errors[field.name] ? styles.errorText : styles.help}
                >
                  {errors[field.name] || field.help}
                </p>
              </div>
            );
          })}
        </div>

        <div className={styles.editorSide}>
          <section className={styles.panel}>
            <div className={styles.visibility}>
              <div>
                <h2>{published ? "Live" : "Hidden"}</h2>
                <p>{published ? "Visitors can see this." : "Only you can see this."}</p>
              </div>
              <Switch
                checked={published}
                label="Show on the website"
                onChange={(on) => {
                  onDirty(true);
                  setPublished(on);
                }}
              />
            </div>
          </section>
          <section className={styles.panel}>
            <h2>Preview</h2>
            <div className={styles.previewCard} data-kind={id}>
              <span className={styles.previewImage}>
                {picture && id === "blogs" ? (
                  <FramedImage
                    src={picture}
                    alt=""
                    sizes="320px"
                    crop={values.thumbnailFit !== "whole"}
                  />
                ) : picture ? (
                  <SiteImage src={picture} alt="" fill sizes="320px" />
                ) : (
                  <Icon name={id} size={32} />
                )}
              </span>
              <span className={styles.previewTag}>{groupOf(id, draft, content)}</span>
              <strong>{title || "Your title"}</strong>
              {summary ? <p>{summary}</p> : null}
              {values.linkUrl ? <em>{values.linkLabel || "Find out more"}</em> : null}
            </div>
          </section>
        </div>
      </div>

      {picking ? (
        <MediaPicker
          id={id}
          content={content}
          onClose={() => setPicking(null)}
          onPick={(path) => {
            change(picking, path);
            setPicking(null);
          }}
        />
      ) : null}
    </form>
    {addingCategory?.optionsFrom ? (
      <NewCategoryDialog
        id={addingCategory.optionsFrom}
        onClose={() => setAddingCategory(null)}
        onAdded={async (slug) => {
          await reload();
          change(addingCategory.name, slug);
          setAddingCategory(null);
        }}
      />
    ) : null}
    </>
  );
}
