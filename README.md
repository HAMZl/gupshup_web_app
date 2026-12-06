# GupShup

GupShup is an open, friendly social space for people of every background. You can share posts and memes, celebrate each other's cultures and keep the banter kind.

There are no private DMs. Every post and comment is public, which keeps conversations in the open, and moderators review anything people report.

> **v2** is a full rewrite of the original 2022 university project (Flask, SQLite, jQuery, Bootstrap). It uses a modern TypeScript stack and adds the features the original was missing.

## Features

- **Accounts:** register, sign in and sign out. Passwords are hashed with argon2id, and sessions are stored in the database behind httpOnly cookies.
- **Verified accounts:** new members confirm their email before they can post, comment, like or follow. Until then they can browse and report content, and are prompted to verify, with a resend button.
- **Account recovery:** password reset by email. Verification and reset links are single-use and expire, and the database stores only a hash of each token.
- **Posts:** up to 500 characters, with a live character counter and an optional image (JPEG, PNG, GIF or WebP, up to 4 MB) with alt text.
- **Feed:** "Everyone" and "Following" tabs, with cursor-based infinite scroll.
- **Comments:** up to 300 characters on any post.
- **Likes:** on posts and comments. The heart updates instantly, and the database guarantees one like per user.
- **Editing:** authors can edit or delete their own posts and comments. Edited items are labelled.
- **Profiles:** avatar, display name, bio, post list, and follower and following counts.
- **Follows** and **notifications** for likes, comments and new followers, with an unread badge in the nav.
- **Moderation:** anyone can report a post, comment or user. Moderators and admins work through a queue on the moderation page, with an open-reports badge in the nav. From there they can dismiss a report, remove the content or ban the user. Every ban needs a reason, which the banned user sees when they try to sign in. Banned users are signed out everywhere and can be unbanned.
- **Roles:** members, moderators and admins. Moderators can ban members, and admins can also ban moderators. Admins appoint and remove moderators from the moderation page. Nobody can ban an admin, and admins can't change their own role.
- **Image viewer:** tap any post image to see it full size, with its alt text and a link to the original.
- **Rate limiting:** applies to sign-in, registration, password reset, posting, commenting and reporting. Limits are stored in Postgres, so they hold across server instances.
- **Security:** per-request CSP nonces, security headers, server actions protected against cross-site request forgery (CSRF), zod validation on every input, and uploads checked by their file contents rather than their extension.
- **Accessibility:** semantic landmarks, labelled controls, a skip link, keyboard-friendly menus and dialogs, live regions for counters, WCAG AA contrast and support for reduced motion.
- **Dark mode:** follows the system setting by default, with a manual toggle that persists.
- **Responsive layout:** a bottom tab bar on mobile.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL + [Prisma 7](https://www.prisma.io) |
| Auth | Custom database sessions + argon2id ([@node-rs/argon2](https://github.com/napi-rs/node-rs)) |
| Validation | zod |
| Uploads | Local disk in development, [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) in production |
| Email | [Resend](https://resend.com) (logged to the console in development) |
| Tests / CI | Vitest, Playwright, GitHub Actions |

### Architecture

```
src/
  app/          routes: pages, the /api/feed route handler, the uploads route
  actions/      server actions (all mutations); each one checks auth itself
  components/   UI; client components are marked "use client"
  lib/          server-side data access (db, auth, sessions, queries, rate limiting, storage, mail)
  proxy.ts      CSP nonce + security headers
prisma/         schema, migrations, seed script
tests/          unit tests (Vitest)
e2e/            end-to-end tests (Playwright)
```

All reads go through `lib/queries.ts`, and every mutation is a server action that checks the session again before writing. `lib/auth.ts` is the only code that reads the session cookie.

## Running locally

### 1. Install the prerequisites

- **Node.js 22 or newer.** Check with `node -v`. You can install it from [nodejs.org](https://nodejs.org) or with `nvm install 22`.
- **Docker Desktop.** It runs the local Postgres database. Install it from [docker.com](https://www.docker.com/products/docker-desktop/), then open it so the Docker engine is running. Check with `docker info`.
- **Git.**

### 2. Get the code and install dependencies

```bash
git clone git@github.com:HAMZl/gupshup_web_app.git
cd gupshup_web_app
npm install          # also generates the Prisma client
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

The defaults work as they are for local development. `DATABASE_URL` already points at the Docker database, and email and uploads fall back to local versions.

### 4. Start the database

```bash
npm run db:up        # Postgres 17 in Docker on localhost:5433
```

### 5. Create the tables and load demo data

```bash
npm run db:migrate   # apply all migrations
npm run db:seed      # demo users and posts
```

### 6. Start the app

```bash
npm run dev
```

Open http://localhost:3000 and sign in with any of the demo accounts, all using the password `gupshup123`:

| Username | Role |
| --- | --- |
| `admin` | Admin: moderation page, manages the team |
| `kwame` | Moderator: reviews reports, removes content, bans members |
| `ayesha`, `mei`, `diego` | Regular members |

Some notes for local development:

- Verification and password-reset emails are printed to the terminal that runs `npm run dev`. Copy the link from there.
- Uploaded images are saved to `./uploads`, which git ignores.
- Demo accounts are already verified. New accounts must open the verification link (printed in the terminal) before they can post.
- To change a role from the terminal: `npm run set-role -- <username> [admin|moderator|user]`. After that, admins can manage roles from the moderation page.

### Running a production build locally

```bash
npm run build
npm start            # http://localhost:3000
```

### Stopping and resetting

```bash
docker compose stop          # stop the database (data is kept)
docker compose down -v       # remove the database and all its data
npx prisma migrate reset     # wipe and re-create the tables, then re-seed
```

## Testing

### Unit tests

```bash
npm test             # Vitest: validation, password hashing, tokens, image checks, formatting
```

### End-to-end tests

The [Playwright](https://playwright.dev) suite in `e2e/` builds the app, starts it on port 3100 and tests every major flow in a real browser. It covers sign-up, sign-in, password change and reset, email verification and the verified-only actions, posts, image uploads and the image viewer, likes, comments, editing, follows, notifications, reporting, moderation roles, banning with reasons, team management, dark mode, security headers and the mobile layout.

One-time setup:

```bash
npx playwright install chromium
```

Then, with the database running and seeded (steps 4 and 5 above):

```bash
npm run test:e2e     # headless run
npm run test:e2e:ui  # interactive UI mode, good for debugging
npx playwright show-report   # open the HTML report from the last run
```

Each test creates its own users, so you can run the suite repeatedly against the same database. In test mode, emails are written to `e2e/.outbox.jsonl` so the tests can follow reset and verification links.

CI runs lint, typecheck, unit tests, migrations, the build and the end-to-end suite on every pull request.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types + `tsc` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright) |
| `npm run db:migrate` | Create/apply migrations in development |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run set-role -- <user> <role>` | Make a user an admin, moderator or regular member |

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string |
| `APP_URL` | Yes in production | Public URL, used in email links |
| `RESEND_API_KEY`, `EMAIL_FROM` | Production | Send real emails |
| `BLOB_READ_WRITE_TOKEN` | Production on Vercel | Image uploads |

## Deploying (Vercel + Neon)

1. Create a Postgres database on [Neon](https://neon.tech) (or Supabase) and copy its connection string.
2. Import the repo into [Vercel](https://vercel.com). Add a **Blob** store under the project's Storage tab. This sets `BLOB_READ_WRITE_TOKEN` for you.
3. Set `DATABASE_URL`, `APP_URL` (for example `https://gupshup.vercel.app`), `RESEND_API_KEY` and `EMAIL_FROM` in the project's environment variables.
4. Set the build command to `npx prisma migrate deploy && npm run build`, so migrations run on every deploy.
5. Deploy, register your account, then make it an admin by running `npm run set-role -- <username> admin` locally with `DATABASE_URL` pointing at production.

To self-host instead, use any Node host with Postgres. Without `BLOB_READ_WRITE_TOKEN`, uploads are written to `./uploads`, so that folder needs to be on a persistent disk.

## History

The original GupShup (2022) was a Flask app with five models: Users, Posts, Comments, Plikes and Clikes. It used Flask-Login sessions, WTForms with CSRF tokens, jQuery character counters and AJAX likes, and was deployed on PythonAnywhere. v2 keeps the same goals and core features, and fixes the original's weak points: duplicate likes were possible, there were no tests, everything was logged to a file, and SQLite was used in production.
