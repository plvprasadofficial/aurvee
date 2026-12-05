# Frontend

This folder contains the complete React/Vite website. For MySQL, API setup, roles, deployment, and the full start-to-finish instructions, use the [root project guide](../README.md).

## Run locally

From this folder:

```bash
npm install
npm run dev
```

Vite serves the website at `http://localhost:3000` by default. Start the Go API and MySQL first; otherwise the site will show a content-server connection message.

## API address

The default API URL is `http://localhost:8080`. To change it:

```bash
cp .env.example .env
```

Set `VITE_API_URL` in `.env`, then restart Vite. Do not commit `.env` files.

## Build

```bash
npm run build
npm run preview
```

Production files are generated in `dist/`.

## Main source folders

- `src/pages/` — route-level pages.
- `src/components/` — shared layout, sections, cards, and controls.
- `src/auth/` — API client, session, and server-loaded content state.
- `src/data/` — empty export modules retained for compatibility; content is loaded from the API.
- `src/styles/` — global reset, tokens, typography, and animation styles.
- `public/assets/` — static brand logos, hero poster, and video assets.
