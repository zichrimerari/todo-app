# Tidy

[Open Tidy](https://tidy-rose.vercel.app) · [Source code](https://github.com/zichrimerari/todo-app)

## Demo login for judges

[Sign in to the shared demo account](https://tidy-rose.vercel.app/login) with these credentials.

| Field | Enter |
| --- | --- |
| Email | `judge+clerk_test@example.com` |
| Password | `Example01` |

> [!IMPORTANT]
> **If prompted for a verification code, enter `424242`.**
> This is a Clerk test account. No email will arrive. Enter the six digits directly on the verification screen.

Everyone using this account can see and change its lists. Use sample data only, or [create your own account](https://tidy-rose.vercel.app/signup) to test registration.

## About Tidy

Tidy is a personal to-do app for phones and desktops. Sign up with an email and password, choose **New list**, and add a task. Check a task to strike it through or uncheck it to reopen it. Each list shows how many tasks are still open.

You can rename lists, edit or delete tasks, and delete a list after confirming. Deleting a list also removes its tasks. Your lists are stored on the server, so signing in on another device brings back the same data.

## How it works

- **Frontend** — Next.js, React and TypeScript. Clerk manages passwords and sessions. Signed-out visitors go to the login page.
- **Backend** — FastAPI checks the signature, issuer, expiry and origin of each Clerk session token. Database queries use the signed-in user's ID to enforce ownership, including when a request supplies a list or task ID.
- **Hosting and storage** — Vercel serves the web app and Python API over HTTPS. SQLAlchemy uses PostgreSQL on Vercel and SQLite locally. The first authenticated request creates the tables.

## Run locally

Install Node.js 22 with npm and [uv](https://docs.astral.sh/uv/). The project pins Python 3.12. Create a [Clerk development application](https://dashboard.clerk.com/) with email and password authentication enabled.

```sh
git clone https://github.com/zichrimerari/todo-app.git
cd todo-app
npm ci
uv sync --locked
cp -n .env.example .env
```

In the root `.env`, set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from the same Clerk instance. Keep `APP_ORIGIN=http://localhost:3000` and `DATABASE_URL=sqlite:///tasks.sqlite3`. Keep the secret key and database credentials out of Git.

Start FastAPI in one terminal from the repository root.

```sh
uv run uvicorn src.backend.main:app --reload
```

Start Next.js in a second terminal from the same directory.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). Next.js forwards `/api` requests to FastAPI on port 8000. Restart both processes after changing environment variables.

## Deployment and known limitations

Import the repository root into Vercel using the Next.js preset. Set both Clerk keys and a TLS-enabled PostgreSQL `DATABASE_URL` (for example, a pooled Neon connection string). Set `APP_ORIGIN` to the exact HTTPS origin without a trailing slash, or leave it unset to use Vercel's production URL. Redeploy after changing variables.

The public demo uses Clerk development mode. [Clerk requires a domain you control for production](https://clerk.com/docs/guides/development/deployment/vercel). Use test data only. Preview URLs need their own allowed origin. Local SQLite data does not transfer to the hosted database.

## Reviewing the app

To check persistence, create a list with two tasks, complete one and refresh. The list should show one open task. Sign in from a second browser to check the same list, then switch to a different account to verify isolation.
