# GupShup

GupShup is an open, friendly social space for people of every background. You can share posts and memes, celebrate each other's cultures and keep the banter kind.

There are no private DMs. Every post and comment is public, which keeps conversations in the open, and moderators review anything people report.

> **v2** is a full rewrite of the original 2022 university project (Flask, SQLite, jQuery, Bootstrap). It uses a modern TypeScript stack and adds the features the original was missing.

## Features

- **Accounts:** register, sign in and sign out. Passwords are hashed with argon2id, and sessions are stored in the database behind httpOnly cookies.
- **Account recovery:** email verification and password reset. Both use single-use, expiring links, and the database stores only a hash of each token.
- **Posts:** up to 500 characters, with a live character counter and an optional image (JPEG, PNG, GIF or WebP, up to 4 MB) with alt text.
- **Feed:** "Everyone" and "Following" tabs, with cursor-based infinite scroll.
- **Comments:** up to 300 characters on any post.
- **Likes:** on posts and comments. The heart updates instantly, and the database guarantees one like per user.
- **Editing:** authors can edit or delete their own posts and comments. Edited items are labelled.
- **Profiles:** avatar, display name, bio, post list, and follower and following counts.
- **Follows** and **notifications** for likes, comments and new followers, with an unread badge in the nav.
- **Moderation:** anyone can report a post, comment or user. Admins work through a queue where they can dismiss a report, remove the content or ban the user. Banned users are signed out everywhere.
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
| Tests / CI | Vitest + GitHub Actions |

### Architecture

```
src/
  app/          routes: pages, the /api/feed route handler, the uploads route
  actions/      server actions (all mutations); each one checks auth itself
  components/   UI; client components are marked "use client"
  lib/          server-side data access (db, auth, sessions, queries, rate limiting, storage, mail)
  proxy.ts      CSP nonce + security headers
prisma/         schema, migrations, seed script
tests/          unit tests
```

All reads go through `lib/queries.ts`, and every mutation is a server action that checks the session again before writing. `lib/auth.ts` is the only code that reads the session cookie.

## Getting started

Requirements: Node 22+ and Docker (for the local Postgres database).

```bash
npm install
cp .env.example .env
npm run db:up        # start Postgres on localhost:5433
npm run db:migrate   # apply migrations
npm run db:seed      # demo users and posts
npm run dev
```

Open http://localhost:3000. The seed creates these demo accounts, all with the password `gupshup123`:

| Username | Role |
| --- | --- |
| `admin` | Admin (can open `/admin`) |
| `ayesha`, `kwame`, `mei`, `diego` | Regular users |

In development, verification and password-reset emails are printed to the server console.

To make any account an admin:

```bash
npm run make-admin -- <username>
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types + `tsc` |
| `npm test` | Unit tests (Vitest) |
| `npm run db:migrate` | Create/apply migrations in development |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:studio` | Browse the database in Prisma Studio |

### Environment variables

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
5. Deploy, register your account, then make it an admin by running `npm run make-admin -- <username>` locally with `DATABASE_URL` pointing at production.

To self-host instead, use any Node host with Postgres. Without `BLOB_READ_WRITE_TOKEN`, uploads are written to `./uploads`, so that folder needs to be on a persistent disk.

## History

The original GupShup (2022) was a Flask app with five models: Users, Posts, Comments, Plikes and Clikes. It used Flask-Login sessions, WTForms with CSRF tokens, jQuery character counters and AJAX likes, and was deployed on PythonAnywhere. v2 keeps the same goals and core features, and fixes the original's weak points: duplicate likes were possible, there were no tests, everything was logged to a file, and SQLite was used in production.
