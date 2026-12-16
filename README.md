# Leafnote

A responsive notebook for plain-text notes, built with Vue 3 and JavaScript. The [Vercel deployment](https://leafnote-notes.vercel.app) requires a Vercel account that belongs to the project team. Anyone with the source can run a separate copy locally.

## Run locally

Use Node.js 24 and npm. From the directory containing `package.json`, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). One process runs Express and Vite. For a production build, use `npm run build` followed by `npm start`.

SQLite starts automatically. The default database is `data/notes.sqlite`. Set `DB_PATH`, `HOST`, or `PORT` to change the file, bind address, or port. The local server listens on 127.0.0.1 by default.

### Docker

With Docker Compose installed, run `docker compose up --build` and open [localhost:3000](http://localhost:3000). Run `docker compose down` to stop the app. The named volume retains the database between containers.

## Using the notebook

- Select **New note** to enter a title and content. Choose a category and optionally pin the note.
- Select a card to read or edit the full text. **Save changes** writes the draft. **Cancel** leaves the original untouched.
- Open the three-dot menu and select **Delete**. Confirm the title in the dialog before deleting.
- Press `/` to search titles and content. Pinned notes stay first within each sort order. On narrow screens, swipe the filter row to reach every category.
- Grid and list layouts and light and dark themes are stored as browser preferences.

Each browser profile starts with an empty notebook identified by a random HttpOnly cookie that lasts one year. **Clearing cookies, using another browser or losing the cookie starts a separate notebook.** The app has no account recovery or cross-device sync. Keep the local version on a trusted network.

## REST API

Use JSON for writes and keep the cookie from the first response on subsequent requests. The Vue app calls the setup endpoint before loading notes.

| Method | Path | Success |
| --- | --- | --- |
| POST | `/api/notebook` | 204, open an empty notebook or remove identifiable groups of untouched legacy examples on return |
| GET | `/api/notes` | 200, list all notes in this notebook |
| POST | `/api/notes` | 201, created note and Location header |
| GET | `/api/notes/:id` | 200, one note |
| PUT | `/api/notes/:id` | 200, replaced note |
| DELETE | `/api/notes/:id` | 204, no content |

Example POST or PUT body

```json
{
  "title": "Weekend trip",
  "content": "Pack a notebook and a camera.",
  "category": "Travel",
  "pinned": false
}
```

Title and content are required and must contain non-whitespace text. The limits are 120 and 20,000 characters respectively. Category defaults to Personal and also accepts Work, Ideas or Travel. Pinned defaults to false. Responses include an ID and creation and update times in Unix milliseconds. Invalid fields return 400, missing notes return 404, and unsupported methods return 405.

For the protected Vercel production domain, the browser sends item updates and deletes through `POST /api/notes` with the note `id` in the JSON body (`action: "delete"` for deletion). The API also supports the conventional item `PUT` and `DELETE` routes listed above.

## Architecture and deployment

- Vue single-file components in `src/` use the Composition API. The client uses `fetch` and async/await. The SVG landscape, fonts and icons ship with the build.
- Express 5 serves the API and production assets locally and in Docker. The SQLite adapter uses Node's built-in `node:sqlite`. Node 24 may print an experimental API warning.
- Sites runs a Cloudflare Worker with D1, a hosted SQLite database. The Worker replaces the Express HTTP adapter in this environment. Both entry points call `server/api.js` for validation, parameterized SQL, response statuses and notebook isolation. Local and hosted data are independent.
- Vercel deployment serves the Vue build as static assets and routes the REST API through a Node.js function. The Vercel API uses Neon Postgres configured by the `DATABASE_URL` environment variable. Its table is created automatically on first request. Local development and Docker continue to use SQLite.
- The live Vercel project uses Vercel Authentication with All Deployments protection, so only members of the Vercel team can access the production domain. To create a separate deployment, import this project folder or connect its Git repository, add a Neon database from the Vercel Storage marketplace, and set `DATABASE_URL` for Production and Preview. Vercel builds with `npm run build:vercel` and publishes `dist/client`.
- Edit `server/schema.js` and run `npm run db:generate` for schema changes. Check in the resulting SQL and metadata. Local startup applies pending migrations. Sites applies migrations during deployment.
- `npm run build` generates the Vue client in `dist/client` and the Worker in `dist/server/index.js`. The Sites manifest binds D1 as `DB`. The included project ID belongs to this deployment. Use a new project and database for an independent deployment.

## Verification

```sh
npm test
npm run build
node scripts/check-worker.js
```

The Node test suite uses real HTTP requests and isolated SQLite databases. It checks CRUD, validation, isolation, empty notebooks and persistence after reopening the database. The Worker check runs the built module with a SQLite test adapter and verifies the entry page, its linked assets and the API.

## Development Process

Codex generated and tested the implementation from the assignment. The prompts below are excerpts from that brief. The verification describes work done during this session.

### 1. Note editor

**Prompt** — “Create a note with a title and content.” and “Update an existing note.”

**AI output** — A Vue dialog with a single form for both actions and an asynchronous API client.

**Modification and verification** — The editor works on a copy, and the card updates only after a successful response. A browser test created a multiline note, edited its content, reloaded the page and found the new text through search.

**Why** — An unfinished edit or failed request should leave the saved note intact.

### 2. Deletion

**Prompt** — “Delete a note with a confirmation prompt.”

**AI output** — A delete action in each card’s menu with a native modal dialog.

**Modification and verification** — The dialog names the note and focuses Cancel. In the browser, canceling preserved the test note and confirming removed it. An API test also deleted every example and checked that the next visit remained empty.

**Why** — Naming the target reduces accidental deletion. The test catches startup logic that could bring back deleted examples.

### 3. Responsive design

**Prompt** — “Use Vue.js (JavaScript-based) to create a responsive user interface for managing notes.”

**AI output** — A card grid with category labels, a list layout and an illustrated SVG header.

**Modification and verification** — At 390 pixels wide, the landscape came too close to the title. A narrower fade now leaves more room behind the heading. The form and card layout were also checked at phone width, and the pinned filter was checked in dark mode.

**Why** — The heading and note counts need to stay readable as the illustration crops on small screens.
