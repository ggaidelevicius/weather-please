import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
export const ROOT = join(here, '../..')
// Captured frames and other intermediate files. Ignored by git.
export const WORK = join(ROOT, '.promo')
export const FONT = join(
	ROOT,
	'node_modules/next/dist/next-devtools/server/font',
)
// Next.js brings this along to resize the website's pictures.
const require = createRequire(import.meta.url)
export const sharp = createRequire(require.resolve('next/package.json'))(
	'sharp',
)
const clock = readFileSync(`${here}/clock.js`, 'utf8')
// Settings without the current version are treated as an old install's, which
// moves the tiles layout to the clock.
const configVersion = readFileSync(
	join(ROOT, 'src/features/settings/migrations/config-migrations.ts'),
	'utf8',
).match(/CURRENT_CONFIG_VERSION = '(.+?)'/)[1]
/** Turns tile glow off for every event. */
export const NO_TILE_GLOW = Object.fromEntries(
	readFileSync(
		join(ROOT, 'src/features/settings/model/boolean-settings.ts'),
		'utf8',
	)
		.match(/\w+TileGlow(?=')/g)
		.map((key) => [key, false]),
)
// Leaves only the background. Views set their own visibility, so this also has to
// reach inside them.
export const SCENE_ONLY =
	'main,main *,main~*,[role=alert]{visibility:hidden!important}'
export const SPOOF = {
	'128 Collins St, Melbourne': '14 Park Street',
	'Coffee with Alex': 'Coffee with Alex',
	'Dentist appointment': 'Dentist',
	'Design review': 'Design review',
	'Dinner with the team after a quarter of shipping things': 'Dinner with Mia',
	'E701/Chaney Room with an unreasonably verbose location name': 'Studio 4',
	'Flight to Sydney': 'Flight home',
	'Gym session': 'Yoga',
	'Microsoft Teams Meeting': 'Microsoft Teams',
	'One-on-one with Sam': 'Lunch with Sam',
	'Patricia Coffee Brewers': 'Corner Café',
	'Quarterly planning offsite with a deliberately long title': 'Planning day',
	'Team standup': 'Team catch-up',
	'Tipo 00': 'Corner Bistro',
}
// Two events today and two tomorrow. The rest of the sample would fill the column.
const SHOWN = [
	'spoof-standup',
	'spoof-dentist',
	'spoof-coffee',
	'spoof-one-on-one',
]
const DAYS = [
	[1, 21, 13, 6, 12, 5],
	[0, 23, 14, 7, 10, 0],
	[2, 20, 12, 5, 16, 15],
	[61, 17, 11, 2, 24, 80],
	[80, 16, 10, 3, 22, 65],
	[3, 18, 11, 4, 14, 20],
	[1, 21, 12, 6, 11, 5],
	[0, 24, 14, 7, 9, 0],
	[0, 24, 14, 7, 9, 0],
]
// Opens the app from the running dev server on a fake clock with sample weather,
// so every frame is drawn on demand and every run looks the same.
export async function openApp({
	at,
	browser,
	city = 'London',
	config = {},
	country = 'England',
	cuts = [],
	days = DAYS,
	dpr = 2,
	h = 720,
	hourly = {},
	lat = '51.5',
	lon = '-0.12',
	spoof = SPOOF,
	tz = 'Europe/London',
	w = 1280,
	warm = 5000,
}) {
	const own = !browser
	browser ??= await launch()
	const context = await browser.newContext({
		deviceScaleFactor: dpr,
		locale: 'en',
		timezoneId: tz,
		viewport: { height: h, width: w },
	})
	const startAt =
		Temporal.PlainDateTime.from(at).toZonedDateTime(tz).epochMilliseconds
	await context.addInitScript(`window.__startAt=${startAt};${clock}`)
	await context.addInitScript(
		({ config }) => {
			localStorage.setItem('config', JSON.stringify(config))
			localStorage.setItem('weather-please:layout-promo-dismissed', 'true')
			// Otherwise a faint panel plays over the first few seconds.
			localStorage.setItem(
				'weather-please:last-panel-warm-up',
				`${Temporal.Now.plainDateISO()} ${navigator.userAgent}`,
			)
		},
		{
			config: {
				configVersion,
				dashboardLayout: 'soft-edge',
				daysToRetrieve: '5',
				displayedReviewPrompt: true,
				lat,
				lon,
				seasonalBackground: 'automatic',
				showAlerts: false,
				showCalendarEvents: true,
				spoofCalendarEvents: true,
				...config,
			},
		},
	)
	await context.route(
		(u) => u.protocol === 'https:',
		async (r) => {
			const host = new URL(r.request().url()).hostname
			if (host.startsWith('nominatim'))
				return r.fulfill({
					json: {
						features: [{ properties: { geocoding: { city, country } } }],
					},
				})
			if (!host.includes('open-meteo')) return r.abort()
			const start =
				Temporal.PlainDateTime.from(at).toZonedDateTime(tz).startOfDay()
					.epochMilliseconds / 1000
			const n = 216
			const H = (f) => Array.from({ length: n }, (_, i) => f(i % 24, i))
			const D = (k) => days.map((d) => d[k])
			const day = (i) =>
				Math.max(0, Math.sin(((i - 6) / 13) * Math.PI)) *
				(i >= 6 && i <= 19 ? 1 : 0)
			await r.fulfill({
				json: {
					daily: {
						daylight_duration: D(1).map(() => 47000),
						precipitation_probability_max: D(5),
						sunrise: days.map((_, i) => start + i * 86400 + 22500),
						sunset: days.map((_, i) => start + i * 86400 + 69500),
						sunshine_duration: D(1).map(() => 34000),
						temperature_2m_max: D(1),
						temperature_2m_min: D(2),
						time: days.map((_, i) => start + i * 86400),
						uv_index_max: D(3),
						weathercode: D(0),
						windspeed_10m_max: D(4),
					},
					hourly: {
						apparent_temperature: H(
							(i) => 12 + 8 * Math.sin(((i - 9) / 24) * 2 * Math.PI),
						),
						dew_point_2m: H(() => 9),
						pm2_5: H((i) => 5 + Math.sin(i / 4)),
						precipitation: H((i) => hourly.rain?.[i] ?? 0),
						precipitation_probability: H(
							(i) => 8 + 40 * Math.max(0, Math.sin(((i - 14) / 12) * Math.PI)),
						),
						relative_humidity_2m: H((i) => 60 - 10 * day(i)),
						shortwave_radiation_instant: H((i) => 700 * day(i)),
						temperature_2m: H(
							(i) =>
								17 +
								4.4 * Math.sin(((i - 9) / 24) * 2 * Math.PI) +
								0.5 * Math.sin(i * 0.9),
						),
						time: H((_, i) => start + i * 3600),
						us_aqi: H((i) => 24 + 9 * Math.sin(i / 5)),
						uv_index: H((i) => (hourly.uv ?? 6) * day(i)),
						visibility: H(() => 20000),
						weathercode: H((i) => (i > 18 ? 2 : 1)),
						winddirection_10m: H((i) => 210 + i * 3),
						windgusts_10m: H((i) => 20 + 8 * day(i)),
						windspeed_10m: H((i) => 11 + 6 * day(i) + 1.5 * Math.sin(i)),
					},
					latitude: +lat,
					longitude: +lon,
				},
			})
		},
	)
	// Shortens the list of sample events and swaps their names, and leaves out any
	// code listed in cuts.
	if (spoof)
		await context.route(/\/_next\/static\/.*\.js/, async (r) => {
			const res = await r.fetch()
			let body = await res.text()
			if (body.includes('spoof-standup')) {
				for (const [a, b] of Object.entries(spoof)) body = body.split(a).join(b)
				body = body.replace(
					/events: (\(0, \S*\["mergeCalendarEvents"\]\))\(\[/,
					`events: ((lists) => $1(lists.map((list) => list.filter(({ id }) => ${JSON.stringify(SHOWN)}.includes(id)))))([`,
				)
			}
			for (const code of cuts) body = body.replaceAll(code, '')
			await r.fulfill({ body, response: res })
		})
	const page = await context.newPage()
	page.errors = []
	page.on('pageerror', (e) => page.errors.push(e.message))
	await page.goto(`${process.env.APP ?? 'http://localhost:3000'}/demo`)
	await page.addStyleTag({
		content: 'nextjs-portal,[data-nextjs-toast]{display:none!important}',
	})
	for (let i = 0; i < 40; i++) {
		await page.evaluate(async () => {
			await window.__run(100)
			await window.__sleep(25)
		})
		if (await page.evaluate(() => !!document.querySelector('main ul, main p')))
			break
	}
	await page.evaluate((ms) => window.__run(ms), warm)
	page.shoot = (path, { quality = 93, type = 'jpeg' } = {}) =>
		page.screenshot({ path, type, ...(type === 'jpeg' ? { quality } : {}) })
	page.tick = (ms) => page.evaluate((v) => window.__tick(v), ms)
	page.run = (ms) => page.evaluate((v) => window.__run(v), ms)
	page.done = async () => {
		await context.close()
		if (own) await browser.close()
	}
	return page
}
export const launch = () =>
	chromium.launch({
		args: [
			'--use-angle=metal',
			'--enable-gpu',
			'--disable-frame-rate-limit',
			'--disable-gpu-vsync',
		],
		channel: 'chrome',
		headless: true,
	})
