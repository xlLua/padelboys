# Padelboys

Retro pixel-art PWA for 6 friends to plan padel nights, shuffle fair team rotations, and log set scores. ELO ranking, rivalries, best duos, streaks.

- **Spec**: [docs/spec.md](docs/spec.md) — user stories, domain model, all decisions
- **Design contract**: [docs/design-mock.html](docs/design-mock.html) — open in a browser; every screen, flow, copy and animation is defined there

## Stack

Vite + React static PWA · Supabase (Postgres + RLS, Realtime, Edge Functions for web push) · deployed via git-based host with preview URLs.

## Development

```
npm install
npm run dev      # local dev server
npm run build    # production build to dist/
npm run preview  # serve the production build locally
```

On-phone check without deploying: `npm run dev -- --host` and open `http://<mac-ip>:5173` on the iPhone (same wifi network). PWA install/push need HTTPS — use a preview deploy URL for that.

## Status

App shell (splash, header/ticker, 5-tab nav, empty views, PWA manifest + icons) is in place. Players sign in with Google; the first login picks a username and creates the player, and the first account is the admin (see [Accounts](#accounts-google-sign-in)). Feature tickets (#4–#9) build the remaining screens on top of it.

## Accounts (Google sign-in)

Every player is a Supabase Auth user. The roster is whoever has signed up, and the **first account created becomes the admin**. The database rejects anything not signed in, so Google has to be set up before anyone can use the app:

1. **Google Cloud** (console.cloud.google.com): APIs & Services → OAuth consent screen (External, add your app name and email) → Credentials → Create credentials → OAuth client ID → *Web application*.
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   - Copy the client ID and client secret.
2. **Supabase** → Authentication → Sign In / Providers → Google: enable it and paste the client ID and secret.
3. **Supabase** → Authentication → URL Configuration:
   - Site URL: your production URL, e.g. `https://<your-app>.vercel.app`
   - Redirect URLs: add the production URL, `http://localhost:5173` for local dev, and your Vercel preview pattern (e.g. `https://*-<your-vercel-team>.vercel.app/**`) if you test on previews.
4. Apply the migrations (`npx supabase db push`). The accounts migration removes the placeholder players that the first migration seeds.
5. Sign in first yourself, so that you become the admin.

On iPhone, sign in from the installed home-screen app itself, and check the whole flow on a real phone after deploying. iOS sometimes handles OAuth redirects in home-screen apps differently from Safari.
