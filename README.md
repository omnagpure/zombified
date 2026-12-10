# Zombified

A community website for writing and sharing zombie stories.
Built with Next.js, Tailwind CSS and Supabase, and hosted on Cloudflare Workers (all free tiers).

## Requirements

- Node.js **22.19 or newer** (the Cloudflare tools need it). Check with `node -v`.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and anon key
npm run dev                  # open http://localhost:3000
```

## Scripts

| Command           | What it does                                                   |
| ----------------- | -------------------------------------------------------------- |
| `npm run dev`     | Local development server with hot reload                       |
| `npm run build`   | Production build (checks for errors)                           |
| `npm run lint`    | Checks code style and common mistakes                          |
| `npm run preview` | Builds for Cloudflare and runs it locally in the Workers runtime |
| `npm run deploy`  | Builds and deploys to Cloudflare Workers                       |

## Project layout

```
src/
  app/                 pages (Next.js App Router)
  components/          reusable UI pieces (Header, ...)
  lib/supabase/        Supabase helpers: client.ts (browser), server.ts (server), proxy.ts (session refresh)
  proxy.ts             runs before each request to keep users signed in
supabase/migrations/   database schema as SQL files (from Phase 3 on)
wrangler.jsonc         Cloudflare Workers settings
open-next.config.ts    Cloudflare adapter settings
```
