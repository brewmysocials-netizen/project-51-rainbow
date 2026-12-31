"use client";

import { COLLECTION_IDS, COLLECTIONS, CONTENT_IDS, type CollectionId } from "@/lib/content/collections";
import { Icon } from "./icons";
import { ago, imageOf, itemName, membersOf, titleOf, type Content } from "./shared";
import { Thumb } from "./ui";
import styles from "./Admin.module.css";

interface Todo {
  id: CollectionId;
  href: string;
  text: string;
}

function findTodos(content: Content): Todo[] {
  const todos: Todo[] = [];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  for (const id of CONTENT_IDS) {
    const entries = content[id];
    const collection = COLLECTIONS[id];
    const live = entries.filter((e) => e.published);
    if (live.length === 0) {
      todos.push({
        id,
        href: entries.length ? `#/${id}` : `#/${id}/new`,
        text:
          id === "events" || id === "club"
            ? `The ${collection.label} page says “Coming soon”. Publish the first ${collection.singular}.`
            : `Nothing is published in ${collection.label}.`,
      });
    } else if (id === "events" && live.every((e) => String(e.data.date) < today)) {
      todos.push({ id, href: `#/${id}/new`, text: "Every event is in the past. Add the next one." });
    }
    const hidden = entries.length - live.length;
    if (hidden > 0) {
      todos.push({ id, href: `#/${id}`, text: `${itemName(collection, hidden)} hidden from visitors.` });
    }
  }
  for (const category of content["product-categories"]) {
    if (category.published && !membersOf("product-categories", category, content).length) {
      todos.push({
        id: "product-categories",
        href: "#/products/new",
        text: `“${titleOf("product-categories", category)}” has no products, so visitors do not see it.`,
      });
    }
  }
  return todos;
}

export default function Overview({ content }: { content: Content }) {
  const todos = findTodos(content);
  const recent = COLLECTION_IDS.flatMap((id) => content[id].map((entry) => ({ id, entry })))
    .sort((a, b) => (b.entry.updatedAt ?? 0) - (a.entry.updatedAt ?? 0))
    .slice(0, 7);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1>What’s on the website</h1>
          <p>Changes go live as soon as you save them.</p>
        </div>
      </div>

      <div className={styles.tiles}>
        {CONTENT_IDS.map((id) => {
          const collection = COLLECTIONS[id];
          const live = content[id].filter((entry) => entry.published);
          const hidden = content[id].length - live.length;
          const pictures = [...new Set(live.map((entry) => imageOf(id, entry)).filter(Boolean))];
          const wanted = id === "products" ? 6 : 3;
          // Spread the picks out, so products show several categories.
          const step = Math.max(1, Math.floor(pictures.length / wanted));
          const picks = pictures.filter((_, index) => index % step === 0).slice(0, wanted);
          return (
            <section key={id} className={styles.tile} data-kind={id}>
              <a href={`#/${id}`} className={styles.tileMain}>
                <strong>{collection.label}</strong>
                <span>
                  {live.length ? `${live.length} on the website` : "Nothing on the website yet"}
                  {hidden ? `, ${hidden} hidden` : ""}
                </span>
                {picks.length ? (
                  <span className={styles.tilePictures}>
                    {picks.map((src) => (
                      <Thumb key={src} src={src} icon={id} sizes="200px" />
                    ))}
                  </span>
                ) : null}
              </a>
              <a href={`#/${id}/new`} className={styles.tileAdd}>
                <Icon name="plus" size={18} />
                Add {collection.singular}
              </a>
            </section>
          );
        })}
      </div>

      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2>Recently edited</h2>
          <ul className={styles.recent}>
            {recent.map(({ id, entry }) => (
              <li key={entry.id} data-hue={id}>
                <a href={`#/${id}/${entry.id}`}>
                  <Thumb src={imageOf(id, entry)} icon={id} sizes="44px" />
                  <span className={styles.recentText}>
                    <strong>{titleOf(id, entry)}</strong>
                    <span>{COLLECTIONS[id].label}</span>
                  </span>
                  <time>{ago(entry.updatedAt)}</time>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel}>
          <h2>Needs attention</h2>
          {todos.length ? (
            <ul className={styles.todos}>
              {todos.map((todo) => (
                <li key={todo.text} data-hue={todo.id}>
                  <a href={todo.href}>
                    <Icon name={todo.id} />
                    {todo.text}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>Everything is published and up to date.</p>
          )}
        </section>
      </div>
    </>
  );
}
