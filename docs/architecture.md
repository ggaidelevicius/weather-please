# Architecture

The repository shares one React/TypeScript codebase between a browser extension
and a hosted website. The Pages Router owns the weather dashboard.
`src/pages/demo.tsx` composes the dashboard directly; reusable navigation hooks
and UI pieces live in `features/dashboard`.

The App Router owns the landing and privacy pages, their Markdown routes, the
sitemap, and `/bug` with its server action. The root layout shares navigation,
the footer, global styles, and analytics across the website, including the bug
form. The form keeps a failed submission editable and confirms a successful
submission. Marketing copy renders on the server, with client boundaries around
interactive demonstrations and their English translation providers. The hero
shows the app's own Clock layout with a live forecast over a piece of daily art,
which runs live once the example tab opens and pauses out of view. The glass
measures any background inside an element marked `data-glass-background`, as it
does the dashboard's. The header shares that glass through
`shared/ui/glass-surface.ts`, but with a fixed tint, because it measures
nothing. Phones hide the hero, show the video's thumbnail in its place, and
never load the art. Nothing loads from YouTube until someone opens the video.
The other sections show pictures of the app, and `PictureLight` spreads a faint
light from each one onto the page.

The website uses Cache Components to retain the hero forecast's conditional
refresh policy: one hour for live weather and five minutes for sample data.
Cache Components and partial prefetching are disabled for extension exports.

Public pages negotiate HTML and Markdown through the proxy. Responses use
`Cache-Control: private, no-store` and CDN-specific `no-store` headers to
prevent representation mixups. Next.js owns the HTML/RSC `Vary` header and can
replace the proxy's `Accept` variation; Markdown responses retain
`Vary: Accept`. The public Markdown browser tests check final response types,
cache prevention, and the framework's RSC variations without modifying Next.js.

Infrastructure used only by the server lives in `src/server`; shared browser
utilities and UI live in `src/shared`. Feature folders contain APIs, models,
hooks, and UI. Configuration schemas, defaults, and types belong to
`features/settings/model`, independent of hooks. Keep domain calculations out of
UI modules where possible and colocate tests with the behavior they cover.

## Dates and time

The extension requires native Temporal, in Chrome 144+ or Firefox 139+. The
website loads a polyfill for browsers and servers without it.
`shared/lib/time.ts` centralizes the current clock and system timezone. Domain
code uses `Temporal.PlainDate` for calendar dates, `Temporal.Instant` for exact
times, and `Temporal.ZonedDateTime` for local calendar arithmetic and
formatting. Calendar days advance with `add({ days: 1 })`, independently of
whether a daylight-saving day contains 23, 24, or 25 hours.

Persisted timestamps and API payloads remain numbers or ISO strings, and
existing weather cache records migrate on read. Temporal values are
reconstructed and validated at boundaries. The test setup connects Temporal's
clock to Vitest's fake clock. Date conversion remains only where an external API
requires it, such as `astronomy-engine`; Prisma returns Date values from stored
timestamps. Temporal handles named timezones, while `@photostructure/tz-lookup`
still maps coordinates to a timezone and `astronomy-engine` still calculates sky
positions.

## Weather and persistence

Weather API responses are validated before mapping into domain data. Forecast
and air-quality requests start together, with a bounded wait for enrichment.
Live and offline views select the hourly reading whose timestamp covers the
current instant. Missing visibility and AQI readings stay unknown in alerts and
charts. Weather rendering works when localStorage writes fail. The versioned
cache stores identity, timestamps, and data together and migrates older records
on read. Map frames can be reused for the same location, timezone, and refresh
window when the UV source changes.

The settings migration pipeline upgrades old configuration shapes, repairs
invalid fields individually, and validates the completed configuration. Tabs
merge edited fields under a Web Lock and adopt saved changes from storage
events. An unfinished coordinate edit stays in its tab while the dashboard uses
the last valid configuration.

Calendar loads use a request generation and cancellation signal. Completed loads
must belong to the current lifecycle and preserve account edits made during the
request. Each account's latest events are saved in localStorage, so a new tab
shows them immediately while it fetches again. Open tabs share fresh results
through BroadcastChannel. Disconnecting or losing a session deletes its saved
events. Every request covers today and the next six days, always as whole days,
and the dashboard then shows as many of them as the person chose in Settings.
Declined invitations and Google working locations are left out before events are
saved. The Chrome extension asks Chrome Identity for a token for the connected
account on each fetch. After a 401, it removes the rejected token from Chrome's
cache and retries once without prompting. Google's account details and events
persist, but its tokens do not. Connections from the previous OAuth client
require a one-time reconnection. Migration removes the old Google credentials
and marks those accounts for a dashboard notice. Dismissal syncs across tabs,
leaves reconnection available in Settings, and does not affect calendar access.
A successful Google connection clears the notice. Ordinary session expiry does
not trigger it. Firefox has no equivalent of Chrome Identity, so there the
notice and Settings say that Google Calendar only works in Chrome, and neither
offers to connect. Microsoft continues to use authorization codes with PKCE and
refresh tokens. Deduplication uses the iCalendar UID and start time to retain
individual occurrences of recurring events.

## Presentation and effects

Weather detail views, reusable charts, and map canvases have separate UI
modules. Chart geometry and map projection/interpolation live in the weather
model and can be tested without mounting the dashboard. Settings float over the
dashboard without dimming it, so each change shows as it is made. The first page
lists every section with its current values. Each section is a separate
component under `features/settings/ui/sections`, and `shared/ui/glass-panel.tsx`
animates the panel's height to fit whichever page is showing, in whole screen
pixels, because rounded corners between two pixels are much slower to draw. The
first time that Chrome draws something in a new way, it can stop for a fifth of
a second, so `shared/ui/panel-warm-up.tsx` plays the slide to Appearance once a
day while the dashboard rests, too faintly to see. It never draws the first page
early, because that looks up the name of the location. The panel and onboarding
are made of the same glass as the clock and dock, `shared/ui/glass.tsx`. An
opacity fade on a parent stops the glass's blur, so panels and layouts never
fade as a whole: the blur grows and shrinks, and each part around it fades
itself.

Event details have no panel. `shared/ui/seasonal-event-modal.tsx` shows an
event's `details` one thought at a time over the background, and everything that
has `data-recedes` fades away while it is open. Each element fades itself, for
the same reason as the glass.

The glass is only as dark as its small text needs. `use-glass-look.ts` shrinks
the background canvases behind a panel to a few hundred pixels five times a
second, except while a panel changes page, because reading them waits for the
graphics card. `glass-look.ts` finds the lightest part once blurred. Over a
light background the text brightens first, and the glass darkens only when that
is not enough. Both changes are eased. Only canvases directly inside `body` are
measured, so a background has to be mounted there to count.

The forecast has five layouts: tiles, dock, clock, caption, and soft edge. Tiles
render in the forecast view. The others live in `features/weather/ui/layouts`
and render in an overlay outside that view, because its opacity hint would stop
their panels blurring the seasonal background. Detail views stack above that
overlay, so its glass never covers them. Event badges load after the forecast,
so they are positioned without taking part in layout.

A layout appears as soon as its settings have loaded, or on a new install, once
the setup panel has finished leaving. The clock and dock are there sooner: their
`Glass` takes over the panel's through `originRef`, and reshapes from it while
the panel's words clear. `createPendingDays` gives it days without weather, and
`Awaited` shows dashes the size of typical values until the real ones fade in.
The days keep their elements, so the layout never restarts its entrance. Saved
events also show without waiting for the weather. `isLoadingFirstEvents` is true
only while a signed-in account has no saved events and its first request is
running. The dashboard then shows two empty events in the calendar's place, as
long as calendar events are turned on. An account with no events has an empty
list saved, so later tabs leave that space alone.

Everything in a corner sits 24 px from the edges in every layout: alerts, the
location, the settings button, notices, and the calendar. On phones, the dock
and clock may come closer to the sides so that their days fit.

Calendar events are listed directly on the background, over a margin whose blur
builds up through stacked, separately masked layers. Soft edge lists them in its
own column. The other layouts show `UpcomingEvents` on the right, or across the
top on narrow screens, and only while there are events left or still loading.
The forecast stays centred until it would reach them. The view navigation puts a
rounded patch of the same blur behind its dots while they show.

Seasonal definitions contain dates, descriptions, and tile accents. They import
animation implementations dynamically only when an event runs. Date selection
does not load every animation implementation.

Most backgrounds are scenes: generators in `seasonal-events/events` that paint
their parts with the helpers in `seasonal-events/scene-kit` and return a `draw`
function. `launchScene` owns everything they share, which is the canvas, the
clock, pausing, resizing, reduced motion, film grain, and lowering the
resolution on slow devices. Scenes `yield` between heavy pieces so that a new
tab stays responsive, and create WebGL resources after the last `yield`. Their
randomness is seeded, so resizing keeps the same picture.

A new tab shows the same moment of a background as the tab before it.
`scene-kit/shared-clock.ts` starts each scene at the Unix time, counted from
midnight UTC because shaders lose precision with larger numbers, and the scene
fades out and in when the count starts over. From then on, time only passes
while the tab shows. A tab that is opened again carries on from where it paused,
because the browser shows its last picture before the page can draw, so catching
up would look like a flash. Scenes move with this `time`, which can already be
most of a day when a tab opens, so their motion has to loop or stay within
bounds. They use `age`, how long the tab has shown the scene, only for how they
open, such as Christmas lights coming on. Earth Day runs on `age` alone, because
it starts turned towards home, and a scene inside a container starts at zero.
The random New Year fireworks also differ between tabs.

The four seasons share one scene, as do the meteor showers. Each shower has its
own sky: its constellation in the stars' real colours, the Milky Way where it
really runs past, and random stars that always stay fainter than the
constellation. Scenes draw at most about 80 times a second, unless they set
`isFollowingDisplay`. Those draw at every refresh, and `scene-kit/pacer.ts`
lowers their rate while the page misses refreshes, so that interactions stay
smooth.

Daily art, in `features/daily-art`, is a background that belongs to no date.
Each of its styles is a shader that can arrange its picture in several
compositions. A style can also have a `layer`, a texture that is drawn first and
that the shader then reads. Layers hold what is costly to work out for every
pixel: soft shapes at a lower resolution, tables, or the light trails of
Currents. The local date alone decides the picture: it picks one of the styles
ticked in settings, then the composition, the palette, and the numbers that vary
the details, so every tab shows the same one. A style goes through all its
compositions before repeating one. To add a composition, write a branch for the
next `C` in the shader and raise the style's number in `COMPOSITION_COUNTS`. It
runs through `launchScene` as a single scene that follows the display. Its WebGL
canvas is shown as it is, with the film grain added in the shader, because
copying every frame to a second canvas costs too much at 120 frames a second.
Colours come in sets of a deep ground and a contrasting light. Shaders should
not blend the two over large areas, because the midpoint is a muddy grey. Aurora
and Nebula share their stars, and the rules that keep their glow from turning
brown or mossy, in `shaders/night-sky.ts`. The colour mood setting reshapes the
day's palette and the picture's contrast: dark draws the light into the ground's
own hue and settles the picture towards the app's plain charcoal, and vivid
gives the ground a second hue. The middle leaves the palette as written.
Changing it recolours a running picture without restarting it. The style picker
in settings shows ready-made pictures instead of drawing nine styles live, and
fades between dark, middle, and vivid ones to follow the setting.

New installs start with the Clock layout, five days, and daily art, which gives
way to seasonal scenes on their dates. Existing installs move from tiles to
Clock once, through a settings migration, and keep any layout chosen after that.
They keep their background, because `repairConfig` fills missing background
settings with what people had before. Tile glow is set per event, and an older
install's single glow setting carries over to every event. Settings offers it
only with the tiles layout.

Onboarding also opens on the daily art, which needs no location.
`useSeasonalEvents` keeps that art up until it knows whether the day has an
event of its own.

`followClock` tells the background and the clock when to check the time. It
never waits more than five seconds, because timers stand still while a computer
sleeps and a single wait until midnight would run hours late.

New Year's Eve and New Year's Day share one scene, driven by the clock and the
saved location's sunrise and sunset. Its landscape is seeded, so the new canvas
matches the old one when the event changes at midnight.

## Extension build constraint

Manifest V3's default CSP forbids executable inline scripts. Pages Router
exports use external bootstrap scripts and non-executable JSON page data; App
Router exports include executable inline bootstrap/flight scripts. Preserve the
Pages Router build for the extension.

The extension builder copies approved source inputs into a temporary directory,
excludes `src/app` there, and exports with an explicit extension target. It then
packages the exported `/demo` page as `index.html`. The original checkout stays
available to editors and website builds throughout.
