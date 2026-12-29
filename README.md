# 51 Rainbow website

Next.js on Cloudflare Workers, through [OpenNext](https://opennext.js.org/cloudflare). A push to `master` deploys the live site.

## Editing content

Blogs, events, products, Rainbow Club and the gallery are edited in the dashboard. Changes are live as soon as they are saved.

The same build runs as two Workers that share one database and one file store:

| Worker | Config | Serves |
|---|---|---|
| `project-51-rainbow` | `wrangler.jsonc` | The website. `/admin` is blocked here. |
| `rainbow-admin` | `wrangler.admin.jsonc` | Only the dashboard, at `/admin`. |

`worker/index.js` decides what each one serves. When the domain is connected, add it to both Workers and update `SITE_URL` in `wrangler.admin.jsonc`.

- Uploaded files stay in the media library until someone deletes them there. A file that is in use cannot be deleted.
- Text is stored in Cloudflare D1 (`DB`). Uploaded images and PDFs are stored in Cloudflare R2 (`MEDIA`) and served from `/media/`.
- If the database cannot be reached, the site shows the content it launched with (`src/lib/content/seed.ts`).
- Everything else, including merchandise, the home page and product categories, is still edited in code.

## Run it on your computer

```bash
npm ci
npm run db:migrate:local
npm run admin:password:local -- you@example.com
npm run dev
```

Use `npm run preview` to test the real Workers build.

## First-time Cloudflare setup

Turn on R2 in the dashboard of the Cloudflare account that hosts the site, then log in to that account:

```bash
npx wrangler login
npx wrangler whoami
npx wrangler d1 create rainbow-content
npx wrangler r2 bucket create rainbow-media
```

Put the account id and database id in both Wrangler configs. Then create the tables, import the launch content and set the admin password:

```bash
npm run db:migrate
npm run admin:password -- you@example.com
```

Do this before pushing: a deploy fails if the database or bucket does not exist.

## Later changes

- **Forgotten password:** run `npm run admin:password -- you@example.com` again. It also logs that admin out everywhere.
- **Database changes:** add a new numbered file in `migrations/` and run `npm run db:migrate` before deploying. Never edit a migration that has been applied.
- **Backup:** `npx wrangler d1 export DB --remote --output backup.sql`. Keep the file private, because it contains the admin password hash.
