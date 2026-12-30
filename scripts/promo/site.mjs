import { existsSync, mkdirSync } from 'node:fs'

// Makes the homepage's pictures from the real app: node scripts/promo/site.mjs
// Run "film.mjs wall 22.1" first, for the wall of backgrounds, and
// "images.mjs" for the video's thumbnail. Names after the
// command redo only those pictures.
import { launch, NO_TILE_GLOW, openApp, ROOT, sharp, WORK } from './app.mjs'
const only = process.argv.slice(2)
const FOLDER = `${ROOT}/src/features/landing/images`
const SCENE_ONLY = 'main,main~*{visibility:hidden!important}'
const NO_ICONS = String.raw`.group\/seasonal{display:none!important}`
// The blur behind the events has a fixed width, so it would fill half of a window
// this small. This gives it the share it takes up on a large screen.
const NARROW_EVENTS_BLUR =
	':is([class*="edge-start:280px"],[class*="edge-start:calc(280px"]){--edge-size:260px!important;--edge-start:240px!important}'
const openArt = (id, date) => ({
	at: `${date}T08:50`,
	config: {
		dailyArtSelection: [id],
		seasonalBackground: 'daily-art',
		shouldPreferSeasonalBackgrounds: false,
	},
	warm: 6000,
})
const LAYOUT_ART = openArt('aperture', '2027-01-16')
const PICTURES = {
	// Earth Day, seen from Perth.
	'alerts-background': {
		h: 800,
		o: {
			at: '2027-04-22T08:50',
			lat: '-31.95',
			lon: '115.86',
			tz: 'Australia/Perth',
			warm: 1500,
		},
	},
	calendar: {
		css: NO_ICONS + NARROW_EVENTS_BLUR,
		h: 800,
		o: {
			...openArt('cut-paper', '2027-04-20'),
			config: {
				...openArt('cut-paper').config,
				dashboardLayout: 'clock',
				showCalendarEvents: true,
			},
		},
	},
	'detail-background': { h: 800, o: openArt('nebula', '2027-05-11') },
	// The first moment of the background that runs live there, at the size that
	// the website shows. The other styles are there to give the day its ribbon.
	'hero-ink': {
		h: 506,
		o: {
			...openArt('ink-in-water', '2026-12-30'),
			config: {
				...openArt('ink-in-water').config,
				dailyArtSelection: [
					'agate',
					'aperture',
					'aurora',
					'contours',
					'ink-in-water',
					'nebula',
				],
			},
			warm: 1500,
		},
		w: 992,
	},
	// Sits behind the layouts below, which all share it.
	'layout-background': { h: 800, o: LAYOUT_ART },
	...Object.fromEntries(
		['caption', 'clock', 'dock', 'soft-edge', 'tiles'].map((id) => [
			`layout-${id}`,
			{
				css: NO_ICONS + NARROW_EVENTS_BLUR,
				h: 800,
				o: {
					...LAYOUT_ART,
					config: {
						...LAYOUT_ART.config,
						dashboardLayout: id,
						daysToRetrieve: id === 'tiles' ? '3' : '5',
						showCalendarEvents: id === 'soft-edge',
						...NO_TILE_GLOW,
					},
				},
			},
		]),
	),
	...Object.fromEntries(
		[
			['agate', '2027-05-04'],
			['aperture', '2027-05-03'],
			['aurora', '2027-05-06'],
			['contours', '2027-05-14'],
			['currents', '2027-05-10'],
			['cut-paper', '2027-05-08'],
			['ink-in-water', '2027-05-25'],
			['nebula', '2027-05-11'],
			['silk', '2027-05-05'],
		].map(([id, date]) => [
			`art-${id}`,
			{ dpr: 0.5, h: 800, o: openArt(id, date) },
		]),
	),
}
const save = ({ input, name, width }) =>
	sharp(input)
		.resize({ width })
		.webp({ effort: 6, quality: 90, smartSubsample: true })
		.toFile(`${FOLDER}/${name}.webp`)
mkdirSync(FOLDER, { recursive: true })
mkdirSync(`${WORK}/site`, { recursive: true })
const queue = Object.entries(PICTURES).filter(
	([name]) => !only.length || only.some((start) => name.startsWith(start)),
)
const browser = await launch()
await Promise.all(
	Array.from({ length: 4 }, async () => {
		while (queue.length) {
			const [name, { css = SCENE_ONLY, dpr = 1.5, h, o, w = 1280 }] =
				queue.shift()
			// Drawn at twice the final size, so the edges come out smooth.
			const page = await openApp({ browser, dpr: dpr * 2, h, w, ...o })
			await page.addStyleTag({ content: css })
			await page.tick(16)
			const picture = `${WORK}/site/${name}.png`
			await page.shoot(picture, { type: 'png' })
			await save({ input: picture, name, width: w * dpr })
			if (page.errors[0]) console.log(name, page.errors[0])
			await page.done()
		}
	}),
)
const wall = `${WORK}/store/wall.jpg`
if (existsSync(wall) && (!only.length || only.includes('occasions')))
	await save({ input: wall, name: 'occasions', width: 2560 })
const thumbnail = `${ROOT}/assets/youtube/thumbnail.png`
if (existsSync(thumbnail) && (!only.length || only.includes('video')))
	await save({ input: thumbnail, name: 'video', width: 1280 })
await browser.close()
console.log('done')
