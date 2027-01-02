# Development and releases

## Setup

Use the pnpm version in `package.json` and run `pnpm install --frozen-lockfile`.
The `devEngines.runtime` entry pins Node.js 26.8.1, which pnpm installs and uses
for project commands and Git hooks, even when a terminal or editor inherits an
older Node version. Check the project runtime with `pnpm exec node --version`.
The `/demo` dashboard works without environment configuration. `pnpm dev` starts
the hosted development server.

Agent skills are committed in `.agents/skills` for Codex and `.claude/skills`
for Claude, so they work without any global setup. Prisma's come from the
installed packages, for the agents named in `prisma.config.ts`. The rest come
from GitHub and are pinned in `skills-lock.json`; add one with
`pnpm dlx skills add <repository> --skill <name> --agent claude-code --agent codex`.
`pnpm deps:update` raises the package versions with npm-check-updates, installs
them, and then updates the skills. `pnpm skills:update` does only the last step.
Neither touches the global skills in your home folder. Commit any changes they
make. If the skills cannot be updated, such as when you are offline, it prints a
warning and keeps the current ones.

The extension supports Chrome 144+ and Firefox 139+. The application uses native
Temporal throughout its date and time logic, and the extension build leaves the
polyfill out. The website loads `@js-temporal/polyfill` only where Temporal is
missing: its Node.js server checks at startup, and `useTemporal` checks in the
browser, because Safari has Temporal only from 27.3. On the website, call
`useTemporal` inside a `Suspense` boundary before rendering anything that uses
dates in the browser. Direct Node commands outside pnpm also require Node 26+.
The manifests enforce the minimum browser versions.

TypeScript 7 provides the native `tsc` compiler used by `pnpm typecheck` and
`pnpm tsc --noEmit`. Next.js builds use the same compiler through
`experimental.useTypeScriptCli`; no TypeScript 6 compatibility alias is needed.

Copy `.env.example` to `.env.local` when enabling optional services. Never
commit actual environment files. Public variables are embedded during builds, so
rebuild the extension after changing provider configuration.

| Variable                              | Used by                                                  |
| ------------------------------------- | -------------------------------------------------------- |
| `DATABASE_URL`                        | Hosted bug-report storage, rate limiting, and Prisma CLI |
| `NEXT_PUBLIC_MICROSOFT_CLIENT_ID`     | Microsoft calendar sign-in                               |
| `NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID` | Google Calendar sign-in in the Chrome extension          |

For Prisma CLI commands, export `DATABASE_URL` in your shell or put it in
`.env`; Prisma's dotenv configuration reads `.env`, while Next.js also loads
`.env.local`. A local PostgreSQL database is needed to submit bug reports, but
compiling the website does not require a live database connection.

After editing `prisma/schema.prisma`, run these in order and commit everything
they write under `prisma`:

```bash
pnpm db:generate                 # Update the contract the client and types use
pnpm db:plan --name add_field    # Write the migration
pnpm db:migrate                  # Apply migrations to the configured database
```

Add new enum values at the end of the enum, because Prisma compares their order
with the database. A database that existed before Prisma 8 needs
`pnpm exec prisma db sign` once before its first `pnpm db:migrate`. It checks
that the tables match and records that, without changing them.

For Google Calendar, create a **Chrome Extension** OAuth client in Google Cloud
with the extension ID shown in `chrome://extensions`. The published Weather
Please ID is `pgpheojdhgdjjahjpacijmgenmegnchn`. An unpacked build can have a
different ID. Register a separate development client for that ID or follow
[Chrome's instructions for keeping a consistent extension ID](https://developer.chrome.com/docs/extensions/reference/manifest/key).
Set `NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID`, rebuild, and reload the extension.
The build puts the client ID and scopes in the Chrome manifest. Without this
variable, the unpacked extension omits Google sign-in. Chrome manages access
tokens through `chrome.identity.getAuthToken`. Never configure a client secret
in a browser build. The hosted demo omits Google sign-in.

The Microsoft OAuth redirect must match the provider registration. On the
website it is the origin plus `/demo`. Extensions use the redirect returned by
the browser identity API and require the `identity` permission. Microsoft
refresh tokens issued to redirect URIs registered as `spa` have a fixed 24-hour
lifetime; rotating a refresh token does not extend that original deadline. Once
it expires, the account needs a new authorization flow. Microsoft account and
organization policies can also require sign-in sooner. See
[Microsoft's refresh-token lifetime documentation](https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens#token-lifetime).

Dashboard tabs coordinate forecast, air-quality, map forecast, calendar, device
location, and location-label requests through `shared-resource.ts`. A Web Lock
gives one tab ownership of each resource while other tabs wait and then reuse
its validated cache entry. Weather keys include the location and relevant
settings. Calendar requests use account-specific locks and share event details
through BroadcastChannel. New tabs can request a snapshot from an open tab.
Without one, a tab shows the events saved in localStorage, which never count as
fresh, until its own request finishes. Opening a tab, or returning to one or to
its window, accepts calendar events up to 30 seconds old. A tab that stays
visible refreshes them after five minutes, and hidden tabs never do. Dashboard
startup removes saved events that do not belong to a connected account. Account
credentials and preferences use a separate short lock when updating the stored
account list.

Switching tabs lets the current owner finish its in-flight requests and share
the result. Waiting tabs recheck the cache and visibility after acquiring a
lock, so hidden tabs release it without starting network requests. Closing or
freezing a page cancels its requests and releases ownership; stalled requests
time out. Waiting visible tabs can then take over, and resumed tabs reuse any
ongoing refresh or check the cache before starting another. Shared cache
generations reject late results after invalidation, and concurrent manual
refreshes share the same request. Website tabs and extension tabs coordinate
within their own origins. Unavailable browser storage falls back to memory and
broadcast results; without Web Locks, request deduplication is limited to the
current tab.

## Verification

```bash
pnpm typecheck
pnpm test
pnpm exec oxlint .
pnpm exec oxfmt . --check
pnpm build:web
pnpm build:extension
pnpm exec playwright install chromium
pnpm test:browser
```

Browser tests run against the production website on port 3100 and the unpacked
Manifest V3 extension. They stub external weather/location services and exercise
onboarding, persistent settings, navigation, and CSP-compatible startup. The
port must be free. `PLAYWRIGHT_BROWSERS_PATH` can point to a writable browser
cache.

The shared-fetch and native Temporal browser tests run in isolated routed pages
without starting an application server. Temporal checks cover daylight-saving
transitions and cache compatibility in Chromium.

```bash
pnpm exec playwright install chromium
pnpm exec playwright test --config=playwright.shared.config.ts
```

`pnpm lint` applies Oxlint fixes, and `pnpm format` applies Oxfmt formatting,
including Tailwind class sorting. The direct `pnpm exec` commands above check
lint rules and formatting without changing files.

The pre-commit hook runs lint-staged serially so Oxlint fixes run before Oxfmt.
These mutations are limited to staged files and are automatically staged for the
commit. Unstaged portions of partially staged files are preserved, and a failed
task rolls back its changes. The hook then runs type-checking, a full read-only
Oxlint check, and tests.

## Packaging

`pnpm build` and `pnpm build:extension` produce `extension/`. Load that
directory as an unpacked extension to try the build locally. `pnpm build:web`
produces the website build used by `pnpm start` and Vercel. On Vercel,
`vercel.json` applies any new migrations first, and a failed migration stops the
deployment.

Extension builds run in `.extension-build/`, a staging folder that contains only
the `/demo` route and its shared page setup, so website pages and their bundles
are excluded. The build does not rename source directories or rewrite analytics
imports. Website builds include analytics; extension builds exclude it. Website
builds use Turbopack, while extension builds keep webpack for the Manifest V3
packaging.

```bash
pnpm source:archive   # Produces extension/src.zip without changing versions
pnpm source:verify    # Extracts, installs, and builds an independent source copy
pnpm build:firefox    # Builds the extension and packages the Firefox ZIPs
pnpm release patch    # Builds, increments versions, and packages every ZIP
```

The release script first checks that `NEXT_PUBLIC_MICROSOFT_CLIENT_ID` is set to
a valid ID, and stops before building or changing the version if it is not. Add
any other variable that the packaged extension needs to `releaseEnvSchema` in
`scripts/lib/build-env.mjs`.

It then creates `extension/weather-please-<version>.zip` for the Chrome Web
Store. It replaces the local Google OAuth settings in the ZIP with the public
Chrome client registered for the published extension ID and checks that ID
before writing the ZIP. The unpacked extension keeps its development
configuration.

It also creates `extension/weather-please-<version>-firefox.zip` for Mozilla's
add-on store, and `extension/weather-please-<version>-firefox-source.zip`, which
Mozilla asks for because the code is bundled. The Firefox ZIP is the same build
with a manifest that adds the add-on ID and leaves out Chrome's settings.
`pnpm build:firefox` makes both ZIPs for the current version. Like every
extension build, it replaces the whole `extension/` folder.

Source packaging uses an explicit list of build inputs. Local environment files,
credentials, symlinks, and generated outputs are excluded. The archive includes
scripts, translations, schema/migrations, and the lockfile. Do not replace this
policy with a recursive copy of the workspace root.

A push to `main` whose latest commit message contains `(release)` creates its
version tag and GitHub release. Upload the Chrome ZIP to the Chrome Web Store
and the two Firefox ZIPs to Mozilla separately.

### Rebuilding the Firefox version from source

These steps are for Mozilla's reviewers. They need Node.js 26
(<https://nodejs.org>) and the pnpm version in `package.json`
(<https://pnpm.io>). Run them from the root of the source ZIP:

```bash
pnpm install --frozen-lockfile
NEXT_PUBLIC_MICROSOFT_CLIENT_ID=b7b65b7f-4154-44b2-b05d-a4816e17649d pnpm build:firefox
```

The result is `extension/weather-please-<version>-firefox.zip`. The client ID is
the public identifier for optional Microsoft calendar sign-in, not a secret. A
fixed build ID and staging folder keep the output the same between machines.
Only the project folder's path has an effect: it can change the short variable
names, and so the file name, of webpack's small loader script (`webpack-*.js`).

## Promo material

`scripts/promo` makes the store images, the homepage's pictures in
`src/features/landing/images`, the daily art pictures for settings in
`src/features/daily-art/images`, and the video by filming the real app with
sample weather and calendar events. It needs `pnpm dev` running on port 3000,
Google Chrome, and `ffmpeg`. Don't edit the app while it films, because the dev
server reloads the page.

```bash
node scripts/promo/shots.mjs                   # App footage for the video
node scripts/promo/music.mjs "path/to/song"    # Soundtrack, cut to length
node scripts/promo/film.mjs video assets/youtube/promo.mp4
node scripts/promo/film.mjs wall 22.1          # Wall of scenes for the images
node scripts/promo/images.mjs                  # Store images in every language
node scripts/promo/site.mjs                    # Pictures for the homepage
node scripts/promo/previews.mjs                # Daily art for settings
```

Run them in that order. `previews.mjs` stands alone: run it after changing a
daily art style or its colours. `shots.mjs` also takes the names of the shots to
film again, and `film.mjs still 3 12.5` makes a contact sheet of those moments.
`images.mjs capture all 4-scenes,440w-280h` redoes only those store images. The
song is not in the repository. `music.mjs` also needs Xcode's Swift and the
Klevgrand Revolv plugin, which makes the reversed reverb that opens the video.

The store description for each language is `description.txt`, beside its images
in `assets/<language>`. Image text lives in `copy.mjs`, timing in `cues.js`, the
video's text and camera moves in `film.html`, and the wall of scenes in
`wall.js`. For `film.mjs`, a lower `CRF` gives higher quality and larger files
(default 10). Git ignores the working files in `.promo/` and the rendered
videos.
