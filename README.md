# Tidy

A responsive to-do app built with Next.js, TypeScript, Clerk and FastAPI. Create, rename and delete lists, edit tasks, and tick them off or reopen them. Each list displays its open count. Deleting a list requires confirmation and removes its tasks.

Clerk handles passwords and sessions. FastAPI verifies the signed session token against Clerk’s public keys, checks the issuer and app origin, and restricts database queries to the signed-in user. SQLAlchemy creates the tables on first authenticated use.

## Project layout

- `src/frontend/` contains the workspace UI and styles.
- `src/backend/` contains FastAPI routes, Clerk token verification and database setup.
- `app/` and `proxy.ts` are the Next.js entry points. Signed-out visitors go to `/login`.
- `api/index.py` exposes the FastAPI app to Vercel. Every list and item request requires a valid Clerk session token.

## Local setup

Use Node.js 22, npm and uv. From the repository root run

```sh
npm ci
uv sync --locked
cp -n .env.example .env
```

Use a [Clerk application](https://dashboard.clerk.com/) with email and password enabled. Disable social sign-in and other optional methods. In the root `.env`, set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` using the same Clerk development instance. Only the publishable key belongs in client code. Keep the default origin and SQLite URL.

In separate terminals from the repository root run

```sh
uv run uvicorn src.backend.main:app --reload
```

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). Next.js forwards API requests to port 8000. SQLite stores data in `tasks.sqlite3`. Restart both processes after changing configuration.

## Hosting

Prepared for Vercel Hobby (personal, noncommercial use) with Neon Free PostgreSQL. No deployment is live yet.

1. Create a Neon database and copy the pooled PostgreSQL connection string, including the SSL settings.
2. Import this repository into Vercel as Next.js using the repository root. The Python function lives in `api/index.py` and `vercel.json` routes API requests to it.
3. Set `DATABASE_URL` to the Neon connection string and configure both Clerk keys in the project environment settings. Keep the database URL private. Set `APP_ORIGIN` to the exact public HTTPS origin without a trailing slash, or leave it unset to use Vercel’s production URL.
4. Configure Clerk for that origin, deploy and check sign-up, refresh, logout and login in another browser. Confirm that a second account sees none of the first account’s lists.

## Limitations

Configure both Clerk keys before starting Next.js. Live authentication, Vercel routing and PostgreSQL still need verification. Only the configured origin is accepted, so preview URLs require their own configuration. Free tiers have usage limits and the first request after inactivity may be slower.

For judging, create a dedicated account on the live site, add a list with both completed and open tasks, and share its credentials privately.
