import { CATEGORIES } from "@/data/categories";

/** Shared by the admin UI and the API, so both agree on fields and validation. */

export const COLLECTION_IDS = [
  "products",
  "product-categories",
  "blogs",
  "blog-categories",
  "events",
  "club",
  "gallery",
] as const;
export type CollectionId = (typeof COLLECTION_IDS)[number];

export type CategoryCollectionId = "product-categories" | "blog-categories";

export type EntryData = Record<string, string | string[]>;

export interface Entry {
  id: string;
  position: number;
  published: boolean;
  data: EntryData;
  /** Milliseconds since 1970. Missing on built-in content. */
  updatedAt?: number;
}

export type BulkAction = "publish" | "hide" | "delete" | "reorder";

export interface MediaFile {
  path: string;
  size: number;
  uploadedAt: number;
}

export interface Field {
  name: string;
  label: string;
  type:
    | "text"
    | "textarea"
    | "paragraphs"
    | "image"
    | "pdf"
    | "date"
    | "select"
    | "choice"
    | "slug"
    | "url";
  required?: boolean;
  max?: number;
  options?: { value: string; label: string; swatch?: string }[];
  /** The options are the entries of this collection, by slug. */
  optionsFrom?: CategoryCollectionId;
  /** Preselected on new entries. */
  initial?: string;
  /** What an empty value means on older entries. */
  whenEmpty?: string;
  help?: string;
}

export interface Collection {
  id: CollectionId;
  label: string;
  singular: string;
  path: string;
  titleField: string;
  subtitleField?: string;
  imageField: string;
  /** Where a new entry goes when no order is given. */
  newEntries: "first" | "last";
  note?: string;
  /** Set on categories: the collection they sort. Their slug never changes once created. */
  parent?: "products" | "blogs";
  fields: Field[];
}

const image = (required: boolean, label = "Image"): Field => ({
  name: "image",
  label,
  type: "image",
  required,
});

const categorySlug = (example: string): Field => ({
  name: "slug",
  label: "Web address",
  type: "slug",
  required: true,
  max: 60,
  help: `For example: ${example}. It cannot be changed later, so links keep working.`,
});

const COLOUR_NAMES: Record<string, string> = {
  scoop: "Peach",
  falooda: "Rose pink",
  thickshakes: "Mango",
  sundaes: "Lavender",
  cakes: "Strawberry",
  waffles: "Sky blue",
  "brownie-desserts": "Pistachio",
  coco: "Blush",
  smoothies: "Honey",
  "fresh-cream": "Lilac",
  milkshakes: "Ice blue",
  "live-ice-cream": "Mint",
  "party-tubs": "Vanilla",
};

export const COLLECTIONS: Record<CollectionId, Collection> = {
  blogs: {
    id: "blogs",
    label: "Blogs",
    singular: "blog post",
    path: "/blogs",
    titleField: "title",
    subtitleField: "category",
    imageField: "image",
    newEntries: "first",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 160 },
      {
        name: "slug",
        label: "Web address",
        type: "slug",
        required: true,
        max: 100,
        help: "The end of the link: /blogs/your-story. Changing it breaks old links to this post.",
      },
      {
        name: "category",
        label: "Category",
        type: "select",
        required: true,
        optionsFrom: "blog-categories",
      },
      { name: "excerpt", label: "Short summary", type: "textarea", required: true, max: 600 },
      { ...image(true, "Cover image"), help: "Shown at the top of the story." },
      {
        name: "thumbnail",
        label: "Thumbnail photo",
        type: "image",
        help: "Shown on the Blogs page. Leave it empty to use the cover image.",
      },
      {
        name: "thumbnailFit",
        label: "Photo fit",
        type: "choice",
        initial: "whole",
        whenEmpty: "fill",
        options: [
          { value: "whole", label: "Show the whole photo" },
          { value: "fill", label: "Fill the frame, cropping the edges" },
        ],
        help: "The frame on the website is always the same size. A photo of any shape fits inside it.",
      },
      {
        name: "content",
        label: "Story",
        type: "paragraphs",
        required: true,
        max: 50000,
        help: "Leave an empty line between paragraphs.",
      },
      {
        name: "pdf",
        label: "PDF",
        type: "pdf",
        help: "Up to 20 MB. Readers get a button to open it at the end of the story.",
      },
    ],
  },
  events: {
    id: "events",
    label: "Events",
    singular: "event",
    path: "/events",
    titleField: "title",
    subtitleField: "date",
    imageField: "image",
    newEntries: "last",
    note: "The page shows “Coming soon” until at least one event is published. Events are sorted by date.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 160 },
      { name: "date", label: "Date", type: "date", required: true },
      { name: "time", label: "Time", type: "text", max: 80, help: "For example: 6 pm to 10 pm" },
      { name: "location", label: "Location", type: "text", max: 200 },
      { name: "description", label: "Description", type: "textarea", required: true, max: 2000 },
      image(false),
      { name: "linkUrl", label: "Button link", type: "url", max: 500 },
      { name: "linkLabel", label: "Button text", type: "text", max: 40 },
    ],
  },
  products: {
    id: "products",
    label: "Products",
    singular: "product",
    path: "/products",
    titleField: "name",
    subtitleField: "category",
    imageField: "image",
    newEntries: "last",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 120 },
      {
        name: "category",
        label: "Category",
        type: "select",
        required: true,
        optionsFrom: "product-categories",
      },
      { ...image(true), help: "A cut-out with a transparent background looks best." },
    ],
  },
  "product-categories": {
    id: "product-categories",
    label: "Product categories",
    singular: "product category",
    path: "/products",
    titleField: "name",
    imageField: "image",
    newEntries: "last",
    parent: "products",
    note: "A category appears on the website once it has a live product. Hiding one also hides its products.",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 32 },
      categorySlug("/products/your-category"),
      {
        name: "description",
        label: "Short description",
        type: "textarea",
        max: 200,
        help: "Shown under the name on the menu page.",
      },
      {
        name: "tagline",
        label: "Tagline",
        type: "text",
        max: 60,
        help: "The small line above the name on the category’s own page.",
      },
      {
        ...image(false, "Menu picture"),
        help: "The big picture on the menu wheel. A cut-out with a transparent background looks best. Leave it empty to use the first product’s picture.",
      },
      {
        name: "colour",
        label: "Colour",
        type: "choice",
        initial: "scoop",
        options: CATEGORIES.map((c) => ({
          value: c.slug,
          label: COLOUR_NAMES[c.slug] ?? c.name,
          swatch: c.theme.bg,
        })),
        help: "The background tint of this category’s products.",
      },
    ],
  },
  "blog-categories": {
    id: "blog-categories",
    label: "Blog categories",
    singular: "blog category",
    path: "/blogs",
    titleField: "name",
    imageField: "image",
    newEntries: "last",
    parent: "blogs",
    note: "These are the filter buttons on the Blogs page. Hiding one also hides its posts.",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 40 },
      categorySlug("your-category"),
    ],
  },
  club: {
    id: "club",
    label: "Rainbow Club",
    singular: "club item",
    path: "/rainbow-club",
    titleField: "title",
    subtitleField: "tag",
    imageField: "image",
    newEntries: "last",
    note: "The page shows “Coming soon” until at least one item is published.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 160 },
      { name: "tag", label: "Label", type: "text", max: 40, help: "For example: Member perk" },
      { name: "description", label: "Description", type: "textarea", required: true, max: 2000 },
      image(false),
      { name: "linkUrl", label: "Button link", type: "url", max: 500 },
      { name: "linkLabel", label: "Button text", type: "text", max: 40 },
    ],
  },
  gallery: {
    id: "gallery",
    label: "Gallery",
    singular: "gallery image",
    path: "/gallery",
    titleField: "alt",
    subtitleField: "row",
    imageField: "image",
    newEntries: "last",
    fields: [
      image(true),
      {
        name: "alt",
        label: "Description",
        type: "text",
        required: true,
        max: 200,
        help: "Read aloud to visitors who cannot see the image.",
      },
      {
        name: "row",
        label: "Row",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "Row 1 (top)" },
          { value: "2", label: "Row 2 (middle)" },
          { value: "3", label: "Row 3 (bottom)" },
        ],
      },
      {
        name: "size",
        label: "Width",
        type: "select",
        required: true,
        options: [
          { value: "small", label: "Small" },
          { value: "medium", label: "Medium" },
          { value: "large", label: "Large" },
        ],
      },
    ],
  },
};

/** The main kinds of content, without their categories. */
export const CONTENT_IDS = COLLECTION_IDS.filter((id) => !COLLECTIONS[id].parent);

/** Fills in the category choices, which are content themselves. */
export function withCategories(collection: Collection, categories: Entry[]): Collection {
  return {
    ...collection,
    fields: collection.fields.map((field) =>
      field.optionsFrom
        ? {
            ...field,
            options: categories.map(({ data }) => ({
              value: String(data.slug),
              label: String(data.name),
            })),
          }
        : field
    ),
  };
}

export const categoriesOf = (collection: Collection) =>
  collection.fields.find((field) => field.optionsFrom)?.optionsFrom;

export function isCollectionId(value: string): value is CollectionId {
  return (COLLECTION_IDS as readonly string[]).includes(value);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/, "");
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function checkField(field: Field, value: string): string | null {
  if (!value) return field.required ? `${field.label} is required.` : null;
  if (field.max && value.length > field.max) {
    return `${field.label} must be ${field.max} characters or fewer.`;
  }
  switch (field.type) {
    case "slug":
      return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
        ? null
        : `${field.label} can only use lowercase letters, numbers and single hyphens.`;
    case "date":
      return isValidDate(value) ? null : `${field.label} is not a valid date.`;
    case "select":
    case "choice":
      return field.options?.some((o) => o.value === value)
        ? null
        : `Choose a valid ${field.label.toLowerCase()}.`;
    case "image":
      return value.length <= 500 &&
        /^\/(?![/\\])[^\\?#]+$/.test(value) &&
        !value.endsWith(".pdf")
        ? null
        : `${field.label} must be an uploaded image.`;
    case "pdf":
      return /^\/media\/[0-9a-f-]{36}\.pdf$/.test(value)
        ? null
        : `${field.label} must be an uploaded PDF.`;
    case "url":
      return /^(https:\/\/[^\s/]|mailto:[^\s]|tel:[^\s]|\/(?![/\\]))[^\s\\]*$/i.test(value)
        ? null
        : `${field.label} must start with https://, /, mailto: or tel:.`;
    default:
      return null;
  }
}

export interface EntryInput {
  data: EntryData;
  published: boolean;
  position: number | null;
}

/** Returns cleaned input, or messages keyed by field name. Unknown fields are dropped. */
export function parseEntry(
  collection: Collection,
  body: unknown
): { ok: true; value: EntryInput } | { ok: false; errors: Record<string, string> } {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const raw = (input.data && typeof input.data === "object" ? input.data : {}) as Record<
    string,
    unknown
  >;
  const errors: Record<string, string> = {};
  const data: EntryData = {};

  for (const field of collection.fields) {
    const given = raw[field.name];
    let text = (
      Array.isArray(given)
        ? given.filter((v) => typeof v === "string").join("\n\n")
        : typeof given === "string"
          ? given
          : ""
    )
      .replace(/\r\n?/g, "\n")
      .trim();
    // Posts written before categories were editable store the name, which becomes the slug.
    if (field.optionsFrom) text = slugify(text);
    const error = checkField(field, text);
    if (error) errors[field.name] = error;
    if (!text) continue;
    data[field.name] =
      field.type === "paragraphs"
        ? text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
        : text;
  }

  let position: number | null = null;
  if (input.position !== null && input.position !== undefined && input.position !== "") {
    position = Number(input.position);
    if (!Number.isInteger(position) || Math.abs(position) > 1_000_000) {
      errors.position = "Order must be a whole number.";
    }
  }

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { data, position, published: input.published === true } };
}
