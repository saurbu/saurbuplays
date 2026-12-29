# SaurbuPlays — full-stack edition

React + Vite frontend, Supabase PostgreSQL database, Supabase Auth admin sign-in, and database-backed visit/link-tap analytics. Designed for Cloudflare Pages.

## 1. Create the Supabase project

1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste the full contents of `supabase/schema.sql`, and run it.
3. Open **Project Settings → API** (or the Connect dialog) and copy the Project URL and publishable/anon key.
4. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## 2. Create your admin login

1. In Supabase, open **Authentication → Users → Add user** and create your admin email/password.
2. Copy the new user's UUID.
3. In SQL Editor, run the following with your actual UUID:

```sql
insert into public.admin_users (user_id) values ('PASTE-AUTH-USER-UUID-HERE');
```

Only users listed in `admin_users` can add content. The public can read published links and call the restricted analytics functions, but cannot insert, update, or delete links.

## 3. Run locally

```bash
npm install
npm run dev
```

## 4. Deploy to Cloudflare Pages

1. Push this project to GitHub.
2. In Cloudflare, open **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Build command: `npm run build`.
4. Build output directory: `dist`.
5. Add production environment variables under **Settings → Environment variables**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
6. Redeploy after adding the variables.

Cloudflare Pages assigns a `*.pages.dev` address. If `saurbuplays.pages.dev` is available, set the project name to `saurbuplays`.

## Analytics behavior

- A visit is counted once per browser tab session (sessionStorage guard).
- A tap is counted when a visitor clicks a game or group link.
- Totals are stored in `public.site_stats`; individual link tap counts are stored on game/group rows.
- The top navigation displays total visits and total link taps.

## Notes

- Never put a Supabase service-role key in frontend environment variables. Use only the publishable/anon key.
- Credentials are not included. Configure your Supabase project and admin user as above.
- Previous localStorage demo entries are not automatically imported. Add links through the protected admin page after setup.
