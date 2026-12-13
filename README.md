# Tidy

A responsive to-do app built with Next.js, TypeScript, Clerk and FastAPI. Create, rename and delete lists, edit tasks, and tick them off or reopen them. Each list displays its open count. Deleting a list requires confirmation and removes its tasks.

Clerk handles passwords and sessions. FastAPI verifies the signed session token against Clerk’s public keys, checks the issuer and app origin, and restricts database queries to the signed-in user. SQLAlchemy creates the tables on first authenticated use.

## Local setup

Use Node.js 22, npm and uv. From the repository root run

```sh
npm ci
uv sync --locked
cp .env.example .env
```

Create a [Clerk application](https://dashboard.clerk.com/) with email and password enabled. Disable social sign-in and other optional methods. Paste its publishable key into `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` in `.env`. No Clerk secret key is needed. Keep the default origin and SQLite URL.

In separate terminals from the repository root run

```sh
uv run uvicorn api.index:app --reload
```

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). Next.js forwards API requests to port 8000. SQLite stores data in `tasks.sqlite3`. Restart both processes after changing configuration.

## Hosting

Prepared for Vercel Hobby (personal, noncommercial use) with Neon Free PostgreSQL. No deployment is live yet.

1. Create a Neon database and copy the pooled PostgreSQL connection string, including the SSL settings.
2. Import this repository into Vercel as Next.js using the repository root. The Python function lives in `api/index.py` and `vercel.json` routes API requests to it.
3. Set `DATABASE_URL` to the Neon connection string and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` to the Clerk publishable key. Keep the database URL private. Set `APP_ORIGIN` to the exact public HTTPS origin without a trailing slash, or leave it unset to use Vercel’s production URL.
4. Configure Clerk for that origin, deploy and check sign-up, refresh, logout and login in another browser. Confirm that a second account sees none of the first account’s lists.

## Limitations

Without Clerk configuration the app shows a setup message. Live authentication, Vercel routing and PostgreSQL still need verification. Only the configured origin is accepted, so preview URLs require their own configuration. Free tiers have usage limits and the first request after inactivity may be slower.

For judging, create a dedicated account on the live site, add a list with both completed and open tasks, and share its credentials privately.
