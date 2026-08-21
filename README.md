# Dodge Rush — Production Setup

## Run locally
Open this folder in VS Code and run `index.html` with Live Server.

## Connect Supabase
1. Create a Supabase project.
2. Open **SQL Editor**, paste the entire `schema.sql`, and run it.
3. In Supabase, copy your **Project URL** and **Publishable key** (`sb_publishable_...`).
4. Open `config.js` and paste both values.
5. Save, restart Live Server, and hard-refresh the browser.
6. Play a run and submit a qualifying score. Refresh the page to confirm it persists.

Do not use a Secret key or legacy `service_role` key in `config.js`.

## Leaderboard behavior
- Public users can read scores and submit scores.
- Public users cannot edit or delete scores.
- The database automatically prunes itself to the highest 5 scores.
- Names are limited to 15 characters.

## Deploy
Because this is a static HTML/CSS/JavaScript project, it can be deployed to Netlify, Vercel, GitHub Pages, or your existing web hosting. Upload the files as-is after testing Supabase locally.

## MVP security note
The leaderboard is suitable for a casual browser-game MVP, but game scores are calculated client-side. A determined user can fake a request from browser developer tools. Real anti-cheat would require server-side score validation or a trusted game session backend.
