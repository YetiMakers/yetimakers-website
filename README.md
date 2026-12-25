# YetiMakers

One application with three parts:

| Part | Address | What it is |
| --- | --- | --- |
| Website | `/` | The 3D company site, a page per product, enquiry form, privacy page, light and dark mode, search (Ctrl K) |
| Admin | `/admin` | Enquiries, projects, website text, team, page views, quick search (Ctrl K), light and dark mode |
| Backend | `/api` | Node and Express with a SQLite database in `data/` |

## Start it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run build
npm start
```

Open http://localhost:4000, then http://localhost:4000/admin. The first time, the admin asks you to create the owner account.

## Everyday work

- **Add a project:** Admin, Projects, Add a project. Add a screenshot and tick *Show this project on the website*. Tick *Feature it* to give it its own 3D stop.
- **Change words, phone or email:** Admin, Website.
- **Connect an app** so its enquiries and status arrive in the admin: [docs/connect-an-app.md](docs/connect-an-app.md).
- **Change the logo:** replace `web/public/logo.svg` and `favicon.svg`, then `npm run build`. The 3D yeti is made separately, by `tools/build-yeti.py` from `tools/logo.png`.
- **Back up:** `npm run backup` saves the database and pictures to `data/backups/`.
- **Locked out:** `npm run reset-password -- you@example.com`

## For developers

`npm run dev` restarts the server on changes and `npm run dev:web` rebuilds the browser code. `npm test` runs the backend tests (build first).

The website is React with Motion (the current name of Framer Motion), Tailwind for the 21st.dev components, Lenis for
scrolling and Three.js for the mountain. The server renders every page to HTML first (`dist-server/`), so search engines and
people without JavaScript get all the words. The 3D only starts on devices with a graphics chip; others see the painted picture.

```
server/    index.js (routes), pages.js (website HTML), admin-api.js, app-api.js, db.js, seed.js (first-run content)
web/src/   site/ (website in React, scene.js is the 3D), components/ (from 21st.dev, see its README), admin/ (React)
```

## Put it online

It needs a server that keeps a disk, because the database is a file: a small VPS, or a host with volumes. GitHub Pages cannot run it.

```bash
docker build -t yetimakers .
docker run -d --restart unless-stopped -p 127.0.0.1:4000:4000 -v yetimakers-data:/data \
  -e SITE_URL=https://www.your-domain.com -e SETUP_TOKEN=a-long-random-text -e TRUST_PROXY=1 yetimakers
```

Put nginx or Caddy with HTTPS in front. In production the admin sign-in only works over HTTPS.
