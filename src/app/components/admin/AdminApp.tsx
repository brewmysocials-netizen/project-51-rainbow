"use client";

import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  categoriesOf,
  COLLECTIONS,
  CONTENT_IDS,
  isCollectionId,
  type BulkAction,
  type CollectionId,
} from "@/lib/content/collections";
import AccountView from "./AccountView";
import { api } from "./api";
import CollectionView from "./CollectionView";
import CommandPalette from "./CommandPalette";
import EntryEditor from "./EntryEditor";
import { Icon, type IconName } from "./icons";
import MediaLibrary from "./MediaLibrary";
import Overview from "./Overview";
import { itemName, type Content } from "./shared";
import TeamView from "./TeamView";
import { ConfirmDialog, type Confirmation } from "./ui";
import styles from "./Admin.module.css";

const THEME_KEY = "admin-theme";
const themeListeners = new Set<() => void>();

function subscribeTheme(listener: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", listener);
  themeListeners.add(listener);
  return () => {
    media.removeEventListener("change", listener);
    themeListeners.delete(listener);
  };
}

function readTheme(): "light" | "dark" {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const readRoute = () => window.location.hash.replace(/^#\/?/, "");

interface Toast {
  id: number;
  text: string;
  bad?: boolean;
}

export default function AdminApp({
  email,
  name,
  siteUrl,
}: {
  email: string;
  name: string;
  siteUrl: string;
}) {
  const router = useRouter();
  const [content, setContent] = useState<Content | null>(null);
  const [loadError, setLoadError] = useState("");
  const [route, setRoute] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  const routeRef = useRef("");
  const dirtyRef = useRef(false);
  const toastId = useRef(0);

  const notify = useCallback((text: string, bad?: boolean) => {
    const id = ++toastId.current;
    setToasts((all) => [...all.slice(-2), { id, text, bad }]);
    window.setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), bad ? 9000 : 4500);
  }, []);

  /** Returns true when the session has ended, and shows the login page. */
  const sessionEnded = useCallback(
    (status: number) => {
      // 403 means the password was reset, so a new one has to be chosen.
      if (status !== 401 && status !== 403) return false;
      router.refresh();
      return true;
    },
    [router]
  );

  const load = useCallback(async () => {
    const result = await api<{ content: Content }>("/api/admin/content");
    if (result.ok) {
      setContent(result.data.content);
      setLoadError("");
    } else if (!sessionEnded(result.status)) {
      setLoadError(result.error);
    }
  }, [sessionEnded]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // The open page is kept in the address (#/products), so Back, reload and bookmarks work.
  useEffect(() => {
    const show = (next: string) => {
      routeRef.current = next;
      dirtyRef.current = false;
      setRoute(next);
      setNavOpen(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    const onHashChange = () => {
      const next = readRoute();
      if (next === routeRef.current) return;
      if (!dirtyRef.current) return show(next);
      window.history.pushState(null, "", `#/${routeRef.current}`);
      setConfirmation({
        title: "Leave without saving?",
        text: "The changes you made here will be lost.",
        action: "Leave",
        cancel: "Keep editing",
        danger: true,
        run: () => {
          dirtyRef.current = false;
          window.location.hash = `/${next}`;
        },
      });
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) event.preventDefault();
    };
    show(readRoute());
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const go = useCallback((next: string) => {
    window.location.hash = `/${next}`;
  }, []);
  const setDirty = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  const bulk = useCallback(
    async (id: CollectionId, action: BulkAction, ids: string[]) => {
      const result = await api(`/api/admin/content/${id}/bulk`, "POST", { action, ids });
      if (!result.ok) {
        if (!sessionEnded(result.status)) notify(result.error, true);
      } else {
        const items = itemName(COLLECTIONS[id], ids.length);
        notify(
          {
            publish: `Published ${items}.`,
            hide: `Hid ${items} from the website.`,
            delete: `Deleted ${items}.`,
            reorder: "Saved the new order.",
          }[action]
        );
      }
      await load();
      return result.ok;
    },
    [load, notify, sessionEnded]
  );

  async function logOut() {
    const result = await api("/api/admin/logout", "POST");
    if (result.ok) router.refresh();
    else notify(result.error, true);
  }

  function toggleTheme() {
    localStorage.setItem(THEME_KEY, theme === "dark" ? "light" : "dark");
    themeListeners.forEach((listener) => listener());
  }

  const [section, item] = route.split("/");
  const collectionId = isCollectionId(section) ? section : null;
  const editing =
    collectionId && item && item !== "new"
      ? content?.[collectionId].find((entry) => entry.id === item)
      : undefined;
  const copyOf =
    collectionId && item === "new"
      ? content?.[collectionId].find((entry) => entry.id === route.split("/")[2])
      : undefined;

  const navLink = (to: string, icon: IconName | null, label: string, total?: number) => (
    <a
      key={to}
      href={`#/${to}`}
      className={styles.navLink}
      data-sub={icon === null}
      aria-current={section === to ? "page" : undefined}
    >
      {icon ? <Icon name={icon} /> : null}
      <span>{label}</span>
      {total !== undefined ? <small>{total}</small> : null}
    </a>
  );

  let view: React.ReactNode;
  if (section === "account") {
    view = <AccountView email={email} notify={notify} sessionEnded={sessionEnded} />;
  } else if (section === "team") {
    view = <TeamView email={email} notify={notify} sessionEnded={sessionEnded} />;
  } else if (!content) {
    view = loadError ? (
      <div className={styles.empty}>
        <h2>The content did not load</h2>
        <p>{loadError}</p>
        <button className={styles.primary} onClick={() => void load()}>
          Try again
        </button>
      </div>
    ) : (
      <div className={styles.loading} role="status">
        <Image src="/home/nav-foot/v-orange.webp" alt="" width={142} height={117} unoptimized />
        <p>Loading your content…</p>
      </div>
    );
  } else if (section === "media") {
    view = (
      <MediaLibrary
        content={content}
        notify={notify}
        confirm={setConfirmation}
        sessionEnded={sessionEnded}
      />
    );
  } else if (collectionId && item && (item === "new" || editing)) {
    view = (
      <EntryEditor
        key={route}
        id={collectionId}
        entry={editing ?? null}
        copyOf={copyOf}
        content={content}
        siteUrl={siteUrl}
        onDirty={setDirty}
        confirm={setConfirmation}
        onDelete={async (entry) => {
          if (!(await bulk(collectionId, "delete", [entry.id]))) return;
          setDirty(false);
          go(collectionId);
        }}
        reload={load}
        onSaved={async (text) => {
          setDirty(false);
          notify(text);
          await load();
          go(collectionId);
        }}
      />
    );
  } else if (collectionId && item) {
    view = (
      <div className={styles.empty}>
        <h2>This item no longer exists</h2>
        <p>It may have been deleted on another device.</p>
        <a className={styles.primary} href={`#/${collectionId}`}>
          Back to {COLLECTIONS[collectionId].label}
        </a>
      </div>
    );
  } else if (collectionId) {
    view = (
      <CollectionView
        key={collectionId}
        id={collectionId}
        content={content}
        siteUrl={siteUrl}
        go={go}
        bulk={bulk}
        confirm={setConfirmation}
      />
    );
  } else {
    view = <Overview content={content} />;
  }

  return (
    <div className={styles.app} data-theme={theme}>
      <a
        className={styles.skip}
        href="#admin-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("admin-content")?.focus();
        }}
      >
        Skip to content
      </a>

      {navOpen ? <div className={styles.scrim} onClick={() => setNavOpen(false)} /> : null}
      <header className={styles.topBar}>
        <button
          type="button"
          className={`${styles.iconButton} ${styles.navToggle}`}
          aria-label="Open menu"
          aria-expanded={navOpen}
          onClick={() => setNavOpen(true)}
        >
          <Icon name="menu" />
        </button>
        <a href="#/" className={styles.brand}>
          <Image
            src="/home/nav-foot/h-cream.webp"
            alt="51 Rainbow dashboard"
            width={579}
            height={105}
            priority
            unoptimized
          />
        </a>
        <button
          type="button"
          className={styles.searchButton}
          aria-label="Search or jump to a page"
          onClick={() => setPaletteOpen(true)}
        >
          <Icon name="search" size={18} />
          <span>Search or jump to…</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
          onClick={toggleTheme}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>
        <a className={styles.siteButton} href={siteUrl || "/"} target="_blank" rel="noreferrer">
          <span className={styles.wideOnly}>View website</span>
          <Icon name="external" size={17} />
        </a>
      </header>

      <aside className={styles.sidebar} data-open={navOpen}>
        <nav aria-label="Dashboard">
          {navLink("", "home", "Overview")}
          {CONTENT_IDS.map((id) => {
            const categories = categoriesOf(COLLECTIONS[id]);
            return (
              <Fragment key={id}>
                {navLink(id, id, COLLECTIONS[id].label, content?.[id].length)}
                {categories && (section === id || section === categories)
                  ? navLink(categories, null, "Categories", content?.[categories].length)
                  : null}
              </Fragment>
            );
          })}
          <hr />
          {navLink("media", "media", "Media library")}
          {navLink("team", "team", "Team")}
          {navLink("account", "account", "Your account")}
        </nav>
        <div className={styles.sidebarFoot}>
          <p title={email}>{name || email}</p>
          <button type="button" onClick={() => void logOut()}>
            <Icon name="logout" size={18} />
            Log out
          </button>
        </div>
      </aside>

      <div className={styles.page}>
        <div id="admin-content" className={styles.content} tabIndex={-1}>
          {view}
        </div>
      </div>

      {paletteOpen && content ? (
        <CommandPalette content={content} go={go} onClose={() => setPaletteOpen(false)} />
      ) : null}
      {confirmation ? (
        <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
      ) : null}
      <div className={styles.toasts} role="status">
        {toasts.map((toast) => (
          <p key={toast.id} data-bad={toast.bad}>
            <Icon name={toast.bad ? "alert" : "check"} size={18} />
            {toast.text}
          </p>
        ))}
      </div>
    </div>
  );
}
