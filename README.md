# YallaHesa Admin

Vite and React dashboard for YallaHesa administrators. It manages teacher reviews, education catalogs, books, subscriptions, payments, and support workflows.

## Develop

```bash
npm ci
npm run dev
```

The local Vite server runs on port 5174. Set `VITE_API_URL` in an untracked `.env` file when using a local API. The production build uses same-origin requests; `vercel.json` forwards API, notification, and upload paths to the production backend.

## Verify

```bash
npm test
npm run build
```

The production build is written to `dist`. The Vercel project uses the `main` branch of this repository, the Vite framework preset, and the repository root as its project directory.

Do not commit credentials or production environment files. Admin access is managed by the backend.
