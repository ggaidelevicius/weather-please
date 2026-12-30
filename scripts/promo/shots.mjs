import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

// Films the app for the video: node scripts/promo/shots.mjs [shot ...]
import { launch, NO_TILE_GLOW, openApp, WORK } from './app.mjs'
import { ART_WEEK, CUE, FLIGHT, LENGTH, WALL } from './cues.js'
import { swoop } from './ease.js'
const only = process.argv.slice(2)
const RAIN = [
	[63, 14, 9, 1, 34, 95],
	[80, 15, 9, 2, 26, 70],
	[3, 16, 10, 3, 18, 25],
	[2, 18, 10, 4, 14, 10],
	[1, 19, 11, 5, 12, 5],
]
// Event icons are too small to read in a video, so it leaves them out.
const NO_ICONS = String.raw`.group\/seasonal{display:none!important}`
const SCENE_ONLY = 'main,main~*,[role=alert]{visibility:hidden!important}'
const click = (page, name) =>
	page
		.getByRole('button', { name })
		.first()
		.evaluate((element) => {
			element.click()
			element.blur()
		})
// The app opens an alert in a blink. On film it opens slowly enough to watch.
const openAlert = (page, t) => {
	const since = t - CUE.alertOpens
	return page
		.locator('[data-weather-alerts] button')
		.first()
		.evaluate(
			(button, { fade, open }) => {
				const [, text, , measure] = button.children
				const width = Math.ceil(measure.getBoundingClientRect().width) + 86
				const set = (element, name, value) =>
					element.style.setProperty(name, value, 'important')
				set(button, 'width', `${44 + (width - 44) * open}px`)
				set(text, 'opacity', fade)
				set(text, 'transform', `translateX(${(open - 1) * 14}px)`)
			},
			{ fade: swoop((since - 0.05) / 0.8), open: swoop(since / 1.15) },
		)
}
const LAYOUTS = ['tiles', 'dock', 'clock', 'caption', 'soft-edge']
const layoutShots = LAYOUTS.map((id, i) => [
	id,
	{
		from: CUE.layouts[0] - 0.4,
		o: {
			at: '2027-09-23T08:50',
			config: {
				dashboardLayout: id,
				daysToRetrieve: id === 'tiles' ? '3' : '5',
				showCalendarEvents: id === 'soft-edge',
				...NO_TILE_GLOW,
			},
			warm: 9000,
		},
		t: [CUE.layouts[i] - 0.4, (CUE.layouts[i + 1] ?? CUE.scenes[0]) + 0.4],
	},
])
const openScene = (id) => {
	// The lit-up year would sit behind the text.
	if (id === 'fireworks')
		return {
			at: '2026-12-31T23:59:45',
			cuts: ['drawSign(frame);', 'drawSign(frame)'],
			warm: 24000,
		}
	if (id === 'new-years-eve') return { at: '2026-12-31T20:40', warm: 9000 }
	return {
		at: '2027-05-07T08:50',
		config: {
			hemisphereOverride: id.endsWith('-south') ? 'southern' : 'northern',
			seasonalEventOverride: id.replace('-south', ''),
		},
		warm: id === 'valentines-day' ? 12000 : 9000,
	}
}
const FAR = [CUE.pull - 0.4, CUE.alert + 0.4]
// The camera's stops are filmed large for the close-up, then small for the wall.
const stops = FLIGHT.map(([id], i) => [
	id,
	[CUE.scenes[i] - 0.6, (CUE.scenes[i + 1] ?? CUE.pull + 0.9) + 0.7],
])
const starts = Object.fromEntries(
	stops.map(([id, t]) => [id, Math.min(t[0], FAR[0])]),
)
const sceneShots = [
	...stops.map(([id, t]) => [
		`near-${id}`,
		{ from: starts[id], o: openScene(id), sceneOnly: true, t },
	]),
	...[...new Set(WALL.flat())].map((id) => [
		`far-${id}`,
		{
			dpr: 1,
			fps: 30,
			from: starts[id] ?? FAR[0],
			o: openScene(id),
			sceneOnly: true,
			t: FAR,
		},
	]),
]
const openArt = ([id, date]) => ({
	at: `${date}T08:50`,
	config: {
		dailyArtSelection: [id],
		seasonalBackground: 'daily-art',
		shouldPreferSeasonalBackgrounds: false,
	},
	warm: 6000,
})
const artShots = ART_WEEK.map((art, i) => [
	`art-week-${i}`,
	{
		o: openArt(art),
		sceneOnly: true,
		t: [CUE.art[i] - 0.1, (CUE.art[i + 1] ?? CUE.end) + 0.5],
	},
])
// name: t is [start, end] on the video's own clock, and o opens the app
const SHOTS = {
	alert: {
		act: { [CUE.alertOpens]: (page) => click(page, /precip/) },
		each: openAlert,
		o: {
			at: '2027-06-21T08:50',
			city: 'Melbourne',
			config: {
				hemisphereOverride: 'southern',
				showAlerts: true,
				useCompactAlerts: true,
			},
			country: 'Victoria',
			days: RAIN,
			hourly: { rain: Array(24).fill(1.4) },
			lat: '-37.8',
			lon: '144.9',
			tz: 'Australia/Melbourne',
			warm: 9000,
		},
		t: [CUE.alert - 0.6, CUE.art[0] + 0.5],
	},
	bay: {
		o: { at: '2027-01-01T08:50', warm: 9000 },
		t: [CUE.day - 0.4, CUE.layouts[0] + 0.5],
	},
	bayclean: {
		o: { at: '2027-01-01T08:50', warm: 9000 },
		sceneOnly: true,
		t: [CUE.day - 0.4, CUE.dayText[1]],
	},
	earth: {
		o: { at: '2027-04-22T08:50', warm: 9000 },
		sceneOnly: true,
		t: [CUE.earth - 0.5, CUE.day + 0.5],
	},
	end: {
		o: { at: '2027-04-22T08:50', warm: 21000 },
		sceneOnly: true,
		t: [CUE.end - 0.5, LENGTH],
	},
	...Object.fromEntries(artShots),
	...Object.fromEntries(layoutShots),
	...Object.fromEntries(sceneShots),
}
const browser = await launch()
const cost = ({ dpr = 3, fps = 60, t }) => (t[1] - t[0]) * fps * dpr
const queue = Object.entries(SHOTS)
	.filter(([name]) => !only.length || only.some((x) => name.startsWith(x)))
	.sort((a, b) => cost(b[1]) - cost(a[1]))
	.map(([name, shot]) => ({ name, shot }))
const began = Date.now()
const film = async ({ name, shot }) => {
	const { act = {}, dpr = 3, each, fps = 60, from, o, sceneOnly, t } = shot
	const folder = `${WORK}/frames/${name}`
	rmSync(folder, { force: true, recursive: true })
	mkdirSync(folder, { recursive: true })
	const page = await openApp({ browser, dpr, ...o })
	await page.addStyleTag({ content: sceneOnly ? SCENE_ONLY : NO_ICONS })
	if (from !== undefined)
		await page.run(Math.round((t[0] - from) * 60) * (1000 / 60))
	const acts = Object.entries(act).map(([time, run]) => [+time, run])
	const total = Math.ceil((t[1] - t[0]) * fps)
	for (let i = 0; i < total; i++) {
		while (acts.length && acts[0][0] <= t[0] + i / fps)
			await acts.shift()[1](page)
		for (let k = 0; k < 60 / fps; k++) await page.tick(1000 / 60)
		await each?.(page, t[0] + i / fps)
		await page.shoot(`${folder}/${String(i).padStart(4, '0')}.jpg`, {
			quality: dpr > 1 ? 96 : 92,
		})
	}
	writeFileSync(
		`${folder}/shot.json`,
		JSON.stringify({ count: total, fps, start: t[0] }),
	)
	console.log(
		name,
		total,
		`${((Date.now() - began) / 1000).toFixed(0)}s`,
		page.errors[0] ?? '',
	)
	await page.done()
}
await Promise.all(
	Array.from({ length: 6 }, async () => {
		while (queue.length) {
			const job = queue.shift()
			try {
				await film(job)
			} catch (error) {
				console.log('retrying', job.name, error.message.slice(0, 200))
				if (job.hasRetried) process.exitCode = 1
				else queue.push({ ...job, hasRetried: true })
			}
		}
	}),
)
process.exit()
