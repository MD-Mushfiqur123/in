# flow.

A calm, local-first productivity app built for ADHD brains — **100% free, forever.**

**Live:** https://md-mushfiqur123.github.io/in/

## Why flow is free

No account, no signup, no paywall, no ads, no tracking. Every feature belongs to everyone. Your data lives **only on your device** — nothing is ever sent to a server. Works offline once loaded.

## Features

- **Focus mode** — timer with a growing tree, zen mode, ambient soundscapes, break reminders, and time-blindness bells
- **Forest** — every 30 focused minutes plants a tree on your own isometric island; species unlock at milestones, with day/night cycles and focus analytics (day / week / month / year)
- **Today & Schedule** — capture in one line, day timeline with drag-and-drop hours, smart planner, brain-dump inbox with triage
- **Pip** — a penguin companion with XP, levels, badges, weekly challenges, quest chains, and an outfit shop
- **Habits & anchors** — streaks, freeze tokens, calendar view, weekly habit stats
- **Insights** — energy curve, heatmap, momentum chart, weekday wins, and a weekly review
- **Health** — sleep, mood, and hydration tracking
- **Share cards** — streak and monthly-recap images made for showing off (the honest way)
- **Encrypted backups** — export your data as a password-locked AES-256 file; import restores everything
- **Bangla & English**, light/dark themes, reduced-motion support

## Privacy

Everything is stored locally in your browser (IndexedDB). There is no backend, no account system, and no analytics. The optional Pip AI assistant uses **your own** Mistral API key, stored only on your device.

## Tech

React 19 · TypeScript · Vite · Tailwind CSS 4 · framer-motion · IndexedDB. No server required — the whole app builds to a single static page.

## Run it

```bash
cd interactive-adhd-analytics-dashboard
npm install
npm run dev
```

Deploy: push to `main` and GitHub Pages serves it; the built app is a single `dist/index.html`.
