import { mkdirSync } from 'node:fs'

// Makes the pictures of each daily art style in settings, as the real app draws
// them: node scripts/promo/previews.mjs
// Names after the command redo only those styles.
import { launch, openApp, ROOT, sharp } from './app.mjs'
const only = process.argv.slice(2)
const FOLDER = `${ROOT}/src/features/daily-art/images`
// Each style on a day that suits it, in colours unlike its neighbours.
const DAYS = {
	agate: '2027-05-04',
	aperture: '2027-05-03',
	aurora: '2027-05-06',
	contours: '2027-05-14',
	currents: '2027-04-04',
	'cut-paper': '2027-05-08',
	'ink-in-water': '2027-05-25',
	nebula: '2027-05-11',
	silk: '2027-05-05',
}
// The ends and the middle of the colour mood slider.
const MOODS = { dark: 0, middle: 50, vivid: 100 }
// While daily art is off, settings draws the next few days instead.
const TODAY = '[role=dialog] canvas'
mkdirSync(FOLDER, { recursive: true })
const queue = Object.entries(DAYS)
	.filter(([id]) => !only.length || only.includes(id))
	.flatMap(([id, date]) =>
		Object.entries(MOODS).map(([mood, vividness]) => ({
			date,
			id,
			mood,
			vividness,
		})),
	)
const pictures = []
const browser = await launch()
await Promise.all(
	Array.from({ length: 4 }, async () => {
		while (queue.length) {
			const { date, id, mood, vividness } = queue.shift()
			const page = await openApp({
				at: `${date}T08:50`,
				browser,
				config: { dailyArtSelection: [id], dailyArtVividness: vividness },
				warm: 1000,
			})
			for (const name of ['Settings', 'Appearance']) {
				await page.evaluate(
					(text) =>
						[...document.querySelectorAll('button')]
							.find((button) => button.textContent.trim().startsWith(text))
							.click(),
					name,
				)
				await page.run(500)
			}
			let picture = null
			for (let i = 0; i < 80 && !picture; i++) {
				await page.run(100)
				await new Promise((resolve) => setTimeout(resolve, 50))
				picture = await page.evaluate((selector) => {
					const canvas = document.querySelector(selector)
					const alpha = canvas?.getContext('2d').getImageData(0, 0, 1, 1)
						.data[3]
					return alpha ? canvas.toDataURL('image/png') : null
				}, TODAY)
			}
			if (!picture) throw new Error(`No picture of ${id}`)
			pictures.push({ name: `${id}-${mood}`, picture })
			if (page.errors[0]) console.log(id, mood, page.errors[0])
			await page.done()
		}
	}),
)
await browser.close()
// Saved together at the end, because the dev server reloads the app each time.
await Promise.all(
	pictures.map(({ name, picture }) =>
		sharp(Buffer.from(picture.split(',')[1], 'base64'))
			.webp({ effort: 6, quality: 88, smartSubsample: true })
			.toFile(`${FOLDER}/${name}.webp`),
	),
)
console.log('done')
