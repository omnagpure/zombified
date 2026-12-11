# Deploying Zombified to Cloudflare Workers (free plan)

This guide puts the site online at `https://zombified.<your-subdomain>.workers.dev`.
Everything here is free. You do it from your own computer, in the project folder
(`D:\zobified`).

> **Before you start:** make sure the site works locally (`npm run dev`) and that
> `.env.local` contains your Supabase URL and anon/publishable key. The deploy
> command reads them from there.

---

## 1. Create a free Cloudflare account

1. Go to **https://dash.cloudflare.com/sign-up** and sign up (free, no card needed).
2. Verify your email address.
3. In the dashboard, open **Workers & Pages** once. Cloudflare will ask you to
   pick a **workers.dev subdomain** (e.g. `omnagpure`). Your site will be
   `https://zombified.<that-subdomain>.workers.dev`.

## 2. Log in from your computer (one time)

In a terminal in `D:\zobified`:

```
npx wrangler login
```

A browser window opens → click **Allow**. You can close it afterwards.
Check it worked:

```
npx wrangler whoami
```

## 3. First deploy

```
npm run deploy
```

This builds the Cloudflare version of the site and uploads it (takes 1–3 minutes).
At the end it prints your address, something like:

```
https://zombified.your-subdomain.workers.dev
```

Copy that address; you need it in the next steps.

## 4. Tell the site its own address, and deploy again

Share previews and the sitemap need the real address.

1. In `D:\zobified`, create a file named **`.env.production`** containing
   (with YOUR address, no slash at the end):

   ```
   NEXT_PUBLIC_SITE_URL=https://zombified.your-subdomain.workers.dev
   ```

   This file is only used when building for production; `npm run dev` keeps
   using `http://localhost:3000`. (It is ignored by git, like `.env.local`.)

2. Deploy again:

   ```
   npm run deploy
   ```

## 5. Allow the new address in Supabase

Supabase dashboard → your project → **Authentication → URL Configuration**:

1. **Site URL:** change it to `https://zombified.your-subdomain.workers.dev`
2. **Redirect URLs → Add URL:** `https://zombified.your-subdomain.workers.dev/**`
3. Keep `http://localhost:3000/**` in the list too, so local development still works.
4. Click **Save**.

## 6. Allow the new address in Google Cloud

**https://console.cloud.google.com** → select the **Zombified** project →
**Google Auth Platform**:

1. **Clients** → click **Zombified web**.
2. Under **Authorized JavaScript origins** → **+ Add URI** →
   `https://zombified.your-subdomain.workers.dev`
3. Leave **Authorized redirect URIs** as it is (the Supabase callback URL).
4. Click **Save**. (Changes can take a few minutes to apply.)

## 7. Let everyone sign in (publish the Google app)

While the Google app is in **Testing** mode, only your test users can sign in.

1. **Google Auth Platform → Audience**.
2. Under **Publishing status**, click **Publish app** → **Confirm**.

Zombified only asks Google for name, email and profile picture, which
don't require Google's verification review, so this takes effect straight away.

## 8. Test the live site

Open your `workers.dev` address on your phone and computer:

- [ ] Home page loads, with the feed tabs
- [ ] Sign in with Google works, and you come back signed in
- [ ] Write a story, add a cover, publish it
- [ ] Like it, and check it appears in Popular / New / Top
- [ ] Open it in a private window (signed out): readable, no Edit button
- [ ] Share the link in a chat: a preview card appears
- [ ] `https://…workers.dev/api/keep-alive` shows `{"ok":true,...}`

---

## The daily keep-alive (nothing to do)

Free Supabase projects pause after 7 days without activity. The site includes
a **Cron Trigger** (free) that runs **every day at 06:00 UTC** and makes one
tiny database query through `/api/keep-alive`, so your project never pauses.

- Schedule: `wrangler.jsonc` → `"triggers": { "crons": ["0 6 * * *"] }`
- Code: `custom-worker.ts` (the `scheduled` function)
- To check it ran: Cloudflare dashboard → **Workers & Pages → zombified →
  Logs** (look for `keep-alive: 200`), or **Settings → Triggers** to see the
  schedule.

## Updating the site later

Whenever you change code: test with `npm run dev`, then run

```
npm run deploy
```

New database changes (files in `supabase/migrations/`) must still be run in
the Supabase **SQL Editor**, as before.

## Free plan limits to know about

| Limit (Cloudflare Workers Free) | Zombified |
|---|---|
| 100,000 requests per day | Plenty for a new site |
| 3 MB worker size (compressed) | About 2.4 MB |
| 10 ms CPU time per request | Pages mostly wait on the database, which doesn't count, but rendering a page does. See below. |
| 5 Cron Triggers | We use 1 |

**If pages ever show "Error 1102: Worker exceeded resource limits"**, the
free plan's CPU limit was hit. Cloudflare's paid plan (Workers Paid, $5/month)
raises it to 30 seconds. Don't switch without deciding to spend money; it's
the one thing on this list that isn't free.

Supabase Free: 500 MB database, 1 GB file storage (covers are max 2 MB each),
50,000 monthly active users. Again, plenty to start.

## Automatic deploys from GitHub (set up)

Live address: **https://zombified.zstories.workers.dev**

Cloudflare watches the `main` branch of github.com/omnagpure/zombified.
Every push builds and deploys the site by itself (free), usually within
2–4 minutes. You can still run `npm run deploy` by hand if you want.

Your routine: change code → test with `npm run dev` → commit → push.
Watch builds in Cloudflare → **Workers & Pages → zombified → Deployments**.

Settings used (Cloudflare → zombified → **Settings → Build**):

| Setting | Value |
|---|---|
| Branch | `main` |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Root directory | (empty) |
| Non-production branch builds | off |

**Build variables** (needed while building, because Cloudflare's build
machine doesn't have your `.env.local` / `.env.production` files):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | same as in `.env.local` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same as in `.env.local` (public key only, never the service_role key) |
| `NEXT_PUBLIC_SITE_URL` | `https://zombified.zstories.workers.dev` |
| `NODE_VERSION` | `22` |

If you ever change the site address, update `NEXT_PUBLIC_SITE_URL` here,
in `.env.production`, in Supabase (URL Configuration) and in Google Cloud
(Authorized JavaScript origins).
