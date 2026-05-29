# Mukku — Women Safety SOS

A personal safety website usable **anywhere in the world**. No build step, no
backend — just static HTML, CSS, and JavaScript. Your data never leaves your
device.

## Features

- **Press-and-hold SOS** — captures your live location and opens a send sheet
  with a Google Maps link. Falls back gracefully if location is unavailable.
- **Alert your contacts** — per-contact WhatsApp links + a combined SMS link,
  plus copy-to-clipboard. Alerts are sent from your own phone.
- **Emergency contacts** — add/remove; stored only in your browser
  (`localStorage`), never on a server.
- **Worldwide helplines** — auto-detects your country offline (timezone →
  locale) with a 50-country selector. One-tap dial for emergency / police /
  ambulance / women helpline numbers, with universal 112 / 911 fallback.
- **Share location** quick action and safety tips.
- Mobile-first, responsive, accessible, and `prefers-reduced-motion` aware.

## Run locally

It's a static site — open `index.html` in a browser, or serve it:

```bash
# any static server works, e.g.
python -m http.server 8000
# then visit http://localhost:8000
```

> **Note:** Geolocation, clipboard, and the Web Share API require a *secure
> context*. They work on `localhost` and over **HTTPS**, but may silently
> no-op if the site is served over plain `http://` from a remote host.

## Deploy

Static — deploys anywhere (Vercel, Netlify, GitHub Pages). On Vercel, import
the repo and deploy with no build command and the root as the output directory.

## Files

| File | Purpose |
|------|---------|
| `index.html`  | Markup |
| `styles.css`  | Styles (mobile-first, responsive) |
| `app.js`      | SOS, contacts, geolocation, country logic |
| `countries.js`| 50-country helpline dataset + timezone map |

## Disclaimer

This is a self-help tool, **not** a substitute for emergency services. In a
real emergency, call your local emergency number immediately. Helpline numbers
are a best-effort public list — verify them for your region before relying on
them.
