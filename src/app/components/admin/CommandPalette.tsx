"use client";

import { useMemo, useState } from "react";
import { COLLECTION_IDS, COLLECTIONS } from "@/lib/content/collections";
import { Icon, type IconName } from "./icons";
import { groupOf, titleOf, type Content } from "./shared";
import { Dialog } from "./ui";
import styles from "./Admin.module.css";

interface Result {
  route: string;
  icon: IconName;
  title: string;
  detail: string;
}

export default function CommandPalette({
  content,
  go,
  onClose,
}: {
  content: Content;
  go: (route: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const all = useMemo<Result[]>(
    () => [
      { route: "", icon: "home", title: "Overview", detail: "Page" },
      ...COLLECTION_IDS.flatMap((id): Result[] => [
        { route: id, icon: id, title: COLLECTIONS[id].label, detail: "Page" },
        { route: `${id}/new`, icon: "plus", title: `Add ${COLLECTIONS[id].singular}`, detail: "Action" },
      ]),
      { route: "media", icon: "media", title: "Media library", detail: "Page" },
      { route: "team", icon: "team", title: "Team", detail: "Page" },
      { route: "account", icon: "account", title: "Account", detail: "Page" },
      ...COLLECTION_IDS.flatMap((id) =>
        content[id].map((entry): Result => {
          const group = groupOf(id, entry, content);
          return {
            route: `${id}/${entry.id}`,
            icon: id,
            title: titleOf(id, entry),
            detail: `${group || COLLECTIONS[id].label}${entry.published ? "" : ", hidden"}`,
          };
        })
      ),
    ],
    [content]
  );

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return all
      .filter((r) => words.every((w) => `${r.title} ${r.detail}`.toLowerCase().includes(w)))
      .slice(0, 12);
  }, [all, query]);

  function choose(result: Result | undefined) {
    if (!result) return;
    onClose();
    go(result.route);
  }

  return (
    <Dialog label="Search the dashboard" className={styles.palette} onClose={onClose}>
      <label className={styles.paletteInput}>
        <Icon name="search" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-activedescendant={results[active] ? `palette-${active}` : undefined}
          aria-label="Search the dashboard"
          placeholder="Search products, posts and pages"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              if (results.length) setActive((active + step + results.length) % results.length);
            } else if (event.key === "Enter") {
              event.preventDefault();
              choose(results[active]);
            }
          }}
        />
      </label>
      <ul id="palette-results" role="listbox" aria-label="Results">
        {results.map((result, index) => (
          <li
            key={result.route}
            id={`palette-${index}`}
            role="option"
            aria-selected={index === active}
            onMouseMove={() => setActive(index)}
            onClick={() => choose(result)}
          >
            <Icon name={result.icon} size={18} />
            <span>{result.title}</span>
            <small>{result.detail}</small>
          </li>
        ))}
      </ul>
      {results.length === 0 ? <p className={styles.muted}>Nothing matches “{query}”.</p> : null}
    </Dialog>
  );
}
