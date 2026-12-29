"use client";

import { useMemo, useState } from "react";
import {
  categoriesOf,
  COLLECTIONS,
  type BulkAction,
  type CollectionId,
} from "@/lib/content/collections";
import { Icon } from "./icons";
import { ago, groupOf, imageOf, itemName, publicPath, titleOf, type Content } from "./shared";
import { Menu, Switch, Thumb, type Confirmation } from "./ui";
import styles from "./Admin.module.css";

type Status = "all" | "live" | "hidden";
type Sort = "site" | "recent" | "title";

interface Props {
  id: CollectionId;
  content: Content;
  siteUrl: string;
  go: (route: string) => void;
  bulk: (id: CollectionId, action: BulkAction, ids: string[]) => Promise<boolean>;
  confirm: (confirmation: Confirmation) => void;
}

export default function CollectionView({ id, content, siteUrl, go, bulk, confirm }: Props) {
  const collection = COLLECTIONS[id];
  const entries = content[id];
  const categories = categoriesOf(collection);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [group, setGroup] = useState("");
  const [sort, setSort] = useState<Sort>("site");
  const [layout, setLayout] = useState<"list" | "grid">(
    id === "products" || id === "gallery" ? "grid" : "list"
  );
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[] | null>(null);

  const groups = useMemo(
    () =>
      id === "events" || collection.parent
        ? []
        : [...new Set(entries.map((entry) => groupOf(id, entry, content)).filter(Boolean))],
    [collection, content, entries, id]
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = entries.filter(
      (entry) =>
        (status === "all" || entry.published === (status === "live")) &&
        (!group || groupOf(id, entry, content) === group) &&
        (!query ||
          `${titleOf(id, entry)} ${groupOf(id, entry, content)}`.toLowerCase().includes(query))
    );
    if (sort === "recent") list.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
    if (sort === "title") list.sort((a, b) => titleOf(id, a).localeCompare(titleOf(id, b)));
    if (sort === "site" && id === "events") {
      list.sort((a, b) => String(a.data.date).localeCompare(String(b.data.date)));
    }
    if (!draft) return list;
    return list.sort((a, b) => draft.indexOf(a.id) - draft.indexOf(b.id));
  }, [content, draft, entries, group, id, search, sort, status]);

  const live = entries.filter((entry) => entry.published).length;
  const canReorder =
    id !== "events" && sort === "site" && !search.trim() && status === "all" && visible.length > 1;
  const chosen = visible.filter((entry) => selected.has(entry.id)).map((entry) => entry.id);

  async function run(action: BulkAction, ids: string[]) {
    setBusy(true);
    const ok = await bulk(id, action, ids);
    if (ok && action !== "reorder") setSelected(new Set());
    setBusy(false);
  }

  function askDelete(ids: string[]) {
    const [first] = entries.filter((entry) => entry.id === ids[0]);
    confirm({
      title: ids.length === 1 ? `Delete “${titleOf(id, first)}”?` : `Delete ${itemName(collection, ids.length)}?`,
      text: "It is removed from the website straight away and cannot be brought back. To take it off the website for now, hide it instead.",
      action: "Delete",
      danger: true,
      run: () => run("delete", ids),
    });
  }

  function toggle(entryId: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (!next.delete(entryId)) next.add(entryId);
      return next;
    });
  }

  function reordered(from: string, to: string): string[] {
    const ids = visible.map((entry) => entry.id);
    const target = ids.indexOf(to);
    ids.splice(ids.indexOf(from), 1);
    ids.splice(target, 0, from);
    return ids;
  }

  async function drop() {
    setDragging(null);
    if (!draft) return;
    const before = entries.filter((entry) => draft.includes(entry.id)).map((entry) => entry.id);
    if (draft.join() !== before.join()) await run("reorder", draft);
    setDraft(null);
  }

  async function move(index: number, step: number) {
    await run("reorder", reordered(visible[index].id, visible[index + step].id));
  }

  return (
    <div data-hue={id}>
      <div className={styles.pageHead}>
        <div>
          <h1>{collection.label}</h1>
          <p>
            {live} live, {entries.length - live} hidden. {collection.note}
          </p>
        </div>
        {collection.parent ? (
          <a className={styles.button} href={`#/${collection.parent}`}>
            <Icon name="back" size={17} />
            {COLLECTIONS[collection.parent].label}
          </a>
        ) : null}
        {categories ? (
          <a className={styles.button} href={`#/${categories}`}>
            <Icon name={categories} size={17} />
            Categories
          </a>
        ) : null}
        <a
          className={styles.button}
          href={`${siteUrl}${collection.path}`}
          target="_blank"
          rel="noreferrer"
        >
          <Icon name="external" size={17} />
          View page
        </a>
        <a className={styles.primary} href={`#/${id}/new`}>
          <Icon name="plus" size={18} />
          Add {collection.singular}
        </a>
      </div>

      <div className={styles.filters}>
        <label className={styles.searchField}>
          <Icon name="search" size={18} />
          <input
            type="search"
            aria-label={`Search ${collection.label}`}
            placeholder={`Search ${collection.label.toLowerCase()}`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className={styles.segments} role="group" aria-label="Show">
          {(["all", "live", "hidden"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {{ all: "All", live: "Live", hidden: "Hidden" }[value]}
            </button>
          ))}
        </div>
        {groups.length > 1 ? (
          <select
            aria-label={id === "gallery" ? "Row" : "Category"}
            value={group}
            onChange={(event) => setGroup(event.target.value)}
          >
            <option value="">{id === "gallery" ? "All rows" : "All categories"}</option>
            {groups.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        ) : null}
        <select
          aria-label="Sort by"
          value={sort}
          onChange={(event) => setSort(event.target.value as Sort)}
        >
          <option value="site">{id === "events" ? "By date" : "Website order"}</option>
          <option value="recent">Recently edited</option>
          <option value="title">A to Z</option>
        </select>
        <div className={styles.segments} role="group" aria-label="Layout">
          {(["grid", "list"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-label={value === "grid" ? "Grid" : "List"}
              aria-pressed={layout === value}
              onClick={() => setLayout(value)}
            >
              <Icon name={value} size={18} />
            </button>
          ))}
        </div>
      </div>

      {visible.length > 0 ? (
        <div className={styles.selectBar} data-active={chosen.length > 0}>
          <label>
            <input
              type="checkbox"
              checked={chosen.length === visible.length}
              ref={(node) => {
                if (node) node.indeterminate = chosen.length > 0 && chosen.length < visible.length;
              }}
              onChange={() =>
                setSelected(
                  chosen.length === visible.length ? new Set() : new Set(visible.map((e) => e.id))
                )
              }
            />
            {chosen.length ? `${chosen.length} selected` : `Select all ${visible.length}`}
          </label>
          {chosen.length ? (
            <>
              <button type="button" className={styles.button} disabled={busy} onClick={() => run("publish", chosen)}>
                Publish
              </button>
              <button type="button" className={styles.button} disabled={busy} onClick={() => run("hide", chosen)}>
                Hide
              </button>
              <button type="button" className={styles.dangerQuiet} disabled={busy} onClick={() => askDelete(chosen)}>
                Delete
              </button>
            </>
          ) : canReorder ? (
            <span className={styles.wideOnly}>Drag items to change their order on the website.</span>
          ) : null}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className={styles.empty}>
          <Icon name={id} size={36} />
          {entries.length === 0 ? (
            <>
              <h2>No {collection.label.toLowerCase()} yet</h2>
              <p>Add the first {collection.singular} and it appears on the website when you save.</p>
              <a className={styles.primary} href={`#/${id}/new`}>
                Add {collection.singular}
              </a>
            </>
          ) : (
            <>
              <h2>Nothing matches</h2>
              <p>Try another word, or clear the filters to see everything.</p>
              <button
                type="button"
                className={styles.button}
                onClick={() => {
                  setSearch("");
                  setStatus("all");
                  setGroup("");
                }}
              >
                Clear filters
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className={layout === "grid" ? styles.grid : styles.list}>
          {visible.map((entry, index) => {
            const title = titleOf(id, entry);
            return (
              <li
                key={entry.id}
                data-selected={selected.has(entry.id)}
                data-hidden={!entry.published}
                data-dragging={dragging === entry.id}
                draggable={canReorder && !busy}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  setDragging(entry.id);
                }}
                onDragOver={(event) => {
                  if (!dragging) return;
                  event.preventDefault();
                  if (dragging !== entry.id) setDraft(reordered(dragging, entry.id));
                }}
                onDrop={(event) => event.preventDefault()}
                onDragEnd={() => void drop()}
              >
                <input
                  type="checkbox"
                  className={styles.pick}
                  aria-label={`Select ${title}`}
                  checked={selected.has(entry.id)}
                  onChange={() => toggle(entry.id)}
                />
                <a className={styles.itemLink} href={`#/${id}/${entry.id}`} draggable={false}>
                  <Thumb
                    src={imageOf(id, entry)}
                    icon={id}
                    sizes={layout === "grid" ? "240px" : "64px"}
                  />
                  <span className={styles.itemText}>
                    <strong>{title}</strong>
                    <span>{groupOf(id, entry, content)}</span>
                  </span>
                </a>
                <time className={styles.itemTime}>{ago(entry.updatedAt)}</time>
                <span className={styles.itemControls}>
                  <Switch
                    checked={entry.published}
                    label={`Show ${title} on the website`}
                    disabled={busy}
                    onChange={(on) => void run(on ? "publish" : "hide", [entry.id])}
                  />
                  <Menu
                    label={`More actions for ${title}`}
                    items={[
                      { label: "Edit", icon: "blogs", onSelect: () => go(`${id}/${entry.id}`) },
                      { label: "Duplicate", icon: "copy", onSelect: () => go(`${id}/new/${entry.id}`) },
                      ...(entry.published
                        ? [
                            {
                              label: "View on website",
                              icon: "external" as const,
                              href: `${siteUrl}${publicPath(id, entry)}`,
                            },
                          ]
                        : []),
                      ...(canReorder
                        ? [
                            {
                              label: "Move earlier",
                              disabled: index === 0 || busy,
                              onSelect: () => void move(index, -1),
                            },
                            {
                              label: "Move later",
                              disabled: index === visible.length - 1 || busy,
                              onSelect: () => void move(index, 1),
                            },
                          ]
                        : []),
                      {
                        label: "Delete",
                        icon: "trash",
                        danger: true,
                        onSelect: () => askDelete([entry.id]),
                      },
                    ]}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
