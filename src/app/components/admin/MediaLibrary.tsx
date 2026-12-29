"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import SiteImage from "@/app/components/common/SiteImage";
import { COLLECTION_IDS, type CollectionId, type MediaFile } from "@/lib/content/collections";
import { api, uploadFile } from "./api";
import { Icon } from "./icons";
import { ago, count, titleOf, type Content, type Notify } from "./shared";
import { Dialog, Menu, type Confirmation } from "./ui";
import styles from "./Admin.module.css";

interface Use {
  id: CollectionId;
  entryId: string;
  title: string;
}

/** Which entries use each file. */
function findUses(content: Content): Map<string, Use[]> {
  const uses = new Map<string, Use[]>();
  for (const id of COLLECTION_IDS) {
    for (const entry of content[id]) {
      for (const path of new Set([entry.data.image, entry.data.thumbnail, entry.data.pdf])) {
        if (typeof path !== "string" || !path) continue;
        const use = { id, entryId: entry.id, title: titleOf(id, entry) };
        uses.set(path, [...(uses.get(path) ?? []), use]);
      }
    }
  }
  return uses;
}

const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function MediaLibrary({
  content,
  notify,
  confirm,
  sessionEnded,
}: {
  content: Content;
  notify: Notify;
  confirm: (confirmation: Confirmation) => void;
  sessionEnded: (status: number) => boolean;
}) {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [error, setError] = useState("");
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [over, setOver] = useState(false);
  const uses = useMemo(() => findUses(content), [content]);

  const load = useCallback(async () => {
    const result = await api<{ files: MediaFile[] }>("/api/admin/media");
    if (result.ok) {
      setFiles(result.data.files);
      setError("");
    } else if (!sessionEnded(result.status)) setError(result.error);
  }, [sessionEnded]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function upload(list: FileList) {
    const chosen = [...list];
    let done = 0;
    for (const [index, file] of chosen.entries()) {
      setUploading(chosen.length - index);
      const result = await uploadFile(file);
      if (result.ok) done += 1;
      else notify(`${file.name}: ${result.error}`, true);
    }
    setUploading(0);
    if (done) notify(`Uploaded ${count(done, "file")}.`);
    await load();
  }

  async function remove(file: MediaFile) {
    const result = await api(`/api/admin/media/${file.path.slice("/media/".length)}`, "DELETE");
    if (result.ok) notify("Deleted the file.");
    else if (!sessionEnded(result.status)) notify(result.error, true);
    await load();
  }

  const shown = files?.filter((file) => !unusedOnly || !uses.has(file.path));
  const total = files?.reduce((sum, file) => sum + file.size, 0) ?? 0;

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (event.dataTransfer.files.length) void upload(event.dataTransfer.files);
      }}
    >
      <div className={styles.pageHead}>
        <div>
          <h1>Media library</h1>
          <p>
            {files?.length ? `${count(files.length, "uploaded file")}, ${fileSize(total)}. ` : ""}
            Drop files anywhere on this page to upload them.
          </p>
        </div>
        <label className={styles.primary} data-disabled={uploading > 0}>
          <Icon name="plus" size={18} />
          {uploading ? `Uploading, ${uploading} left` : "Upload files"}
          <input
            type="file"
            multiple
            disabled={uploading > 0}
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            onChange={async (event) => {
              const input = event.target;
              if (input.files?.length) await upload(input.files);
              input.value = "";
            }}
          />
        </label>
      </div>

      {files?.length ? (
        <div className={styles.filters}>
          <div className={styles.segments} role="group" aria-label="Show">
            <button type="button" aria-pressed={!unusedOnly} onClick={() => setUnusedOnly(false)}>
              All
            </button>
            <button type="button" aria-pressed={unusedOnly} onClick={() => setUnusedOnly(true)}>
              Not used
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className={styles.empty}>
          <h2>The library did not load</h2>
          <p>{error}</p>
          <button type="button" className={styles.button} onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : !shown ? (
        <p className={styles.muted} role="status">
          Loading files…
        </p>
      ) : shown.length === 0 ? (
        <div className={styles.empty} data-over={over}>
          <Icon name="media" size={36} />
          <h2>{unusedOnly ? "Every file is in use" : "No uploads yet"}</h2>
          <p>
            {unusedOnly
              ? "There is nothing to clean up."
              : "Photos and PDFs you upload appear here. Pictures the website launched with are built in, so they are not listed."}
          </p>
        </div>
      ) : (
        <ul className={styles.mediaGrid} data-over={over}>
          {shown.map((file) => {
            const used = uses.get(file.path) ?? [];
            const isPdf = file.path.endsWith(".pdf");
            return (
              <li key={file.path}>
                <a
                  className={styles.mediaImage}
                  href={file.path}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open file uploaded ${ago(file.uploadedAt)}`}
                >
                  {isPdf ? (
                    <Icon name="file" size={36} />
                  ) : (
                    <SiteImage src={file.path} alt="" fill sizes="240px" />
                  )}
                </a>
                <div className={styles.mediaText}>
                  {used.length ? (
                    <a href={`#/${used[0].id}/${used[0].entryId}`}>
                      {used[0].title}
                      {used.length > 1 ? ` and ${used.length - 1} more` : ""}
                    </a>
                  ) : (
                    <strong>Not used</strong>
                  )}
                  <span>
                    {isPdf ? "PDF, " : ""}
                    {fileSize(file.size)}, {ago(file.uploadedAt)}
                  </span>
                </div>
                <Menu
                  label="File actions"
                  items={[
                    {
                      label: "Copy link",
                      icon: "copy",
                      onSelect: () => {
                        navigator.clipboard.writeText(file.path).then(
                          () => notify("Copied the link."),
                          () => notify("The browser blocked copying.", true)
                        );
                      },
                    },
                    {
                      label: used.length ? "In use, cannot delete" : "Delete",
                      icon: "trash",
                      danger: true,
                      disabled: used.length > 0,
                      onSelect: () =>
                        confirm({
                          title: "Delete this file?",
                          text: "It cannot be brought back.",
                          action: "Delete",
                          danger: true,
                          run: () => remove(file),
                        }),
                    },
                  ]}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Lets the editor reuse an uploaded picture or one that is already on the website. */
export function MediaPicker({
  id,
  content,
  onPick,
  onClose,
}: {
  /** Pictures already used in this collection are listed first. */
  id: CollectionId;
  content: Content;
  onPick: (path: string) => void;
  onClose: () => void;
}) {
  const [uploads, setUploads] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const uses = useMemo(() => findUses(content), [content]);

  useEffect(() => {
    let current = true;
    void api<{ files: MediaFile[] }>("/api/admin/media").then((result) => {
      if (current && result.ok) setUploads(result.data.files.map((file) => file.path));
    });
    return () => {
      current = false;
    };
  }, []);

  const query = search.trim().toLowerCase();
  const own = [...uses].filter(([, list]) => list.some((use) => use.id === id)).map(([path]) => path);
  const shown = [...new Set([...uploads, ...own, ...uses.keys()])]
    .filter((path) => !path.endsWith(".pdf"))
    .map((path) => ({ path, name: uses.get(path)?.[0].title ?? "Not used yet" }))
    .filter(({ path, name }) => `${name} ${path}`.toLowerCase().includes(query))
    .slice(0, 120);

  return (
    <Dialog label="Pick an image" className={styles.picker} onClose={onClose}>
      <div className={styles.pickerHead}>
        <h2>Pick an image</h2>
        <input
          type="search"
          autoFocus
          aria-label="Search images"
          placeholder="Search by name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button type="button" className={styles.iconButton} aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <ul className={styles.pickerGrid}>
        {shown.map(({ path, name }) => (
          <li key={path}>
            <button type="button" onClick={() => onPick(path)}>
              <span className={styles.mediaImage}>
                <SiteImage src={path} alt="" fill sizes="160px" />
              </span>
              <span>{name}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 ? <p className={styles.muted}>No image matches “{search}”.</p> : null}
    </Dialog>
  );
}
