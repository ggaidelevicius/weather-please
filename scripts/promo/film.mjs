import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname } from 'node:path'

// Renders the video from the captured frames:
//   node scripts/promo/film.mjs video assets/youtube/promo.mp4
//   node scripts/promo/film.mjs video assets/youtube/promo.mp4 20 24    (redo only those seconds)
//   node scripts/promo/film.mjs still 1.2 3.4    (a contact sheet of those times)
//   node scripts/promo/film.mjs wall 22.1          (the wall of scenes, with no text)
import { FONT, launch, WORK } from './app.mjs'
import { LENGTH } from './cues.js'
const [mode, ...args] = process.argv.slice(2)
const server = createServer((q, r) => {
	try {
		const u = decodeURIComponent(q.url.split('?')[0])
		const f = u.startsWith('/frames/')
			? WORK + u
			: u.endsWith('.woff2')
				? FONT + u
				: new URL('.' + u, import.meta.url).pathname
		r.setHeader(
			'content-type',
			f.endsWith('html')
				? 'text/html'
				: f.endsWith('js')
					? 'text/javascript'
					: f.endsWith('jpg')
						? 'image/jpeg'
						: 'font/woff2',
		)
		r.end(readFileSync(f))
	} catch {
		r.statusCode = 404
		r.end()
	}
}).listen(0)
await new Promise((r) => server.once('listening', r))
const shots = Object.fromEntries(
	readdirSync(`${WORK}/frames`).map((name) => [
		name,
		JSON.parse(readFileSync(`${WORK}/frames/${name}/shot.json`, 'utf8')),
	]),
)
const b = await launch()
const open = async () => {
	const x = await b.newContext({ viewport: { height: 1080, width: 1920 } })
	const p = await x.newPage()
	p.on('console', (m) => m.type() === 'error' && console.log(m.text()))
	p.on('pageerror', (e) => console.log('ERR', e.message))
	await p.addInitScript((c) => {
		window.__shots = c
	}, shots)
	await p.goto(`http://localhost:${server.address().port}/film.html`)
	await p.evaluate(() => document.fonts.load('600 96px Geist'))
	p.cdp = await x.newCDPSession(p)
	return p
}
const grab = async (p, t, o) => {
	await p.evaluate(async (t) => {
		await window.seek(t)
		await new Promise((r) =>
			requestAnimationFrame(() => requestAnimationFrame(r)),
		)
	}, t)
	return Buffer.from(
		(
			await p.cdp.send('Page.captureScreenshot', {
				clip: {
					height: 1080,
					scale: mode === 'still' ? 1 : +(process.env.DPR ?? 2),
					width: 1920,
					x: 0,
					y: 0,
				},
				format: 'jpeg',
				optimizeForSpeed: true,
				quality: 99,
				...o,
			})
		).data,
		'base64',
	)
}
if (mode === 'wall') {
	const p = await open()
	await grab(p, +args[0])
	const picture = await p.evaluate(() =>
		document.getElementById('wall').toDataURL('image/jpeg', 0.97),
	)
	mkdirSync(`${WORK}/store`, { recursive: true })
	writeFileSync(
		`${WORK}/store/wall.jpg`,
		Buffer.from(picture.split(',')[1], 'base64'),
	)
} else if (mode === 'still') {
	const p = await open()
	const im = []
	for (const t of args) im.push([t, (await grab(p, +t)).toString('base64')])
	const cols = 3,
		g = await b.newPage({
			viewport: { height: Math.ceil(im.length / cols) * 360, width: 1920 },
		})
	await g.setContent(
		'<body style="margin:0;display:grid;grid-template-columns:repeat(3,640px)">' +
			im
				.map(
					([t, d]) =>
						`<div style="position:relative;height:360px"><img width=640 height=360 src="data:image/jpeg;base64,${d}"><b style="position:absolute;left:4px;top:2px;color:#0f0;font:11px sans-serif">${t}</b></div>`,
				)
				.join(''),
	)
	await g.screenshot({ path: `${WORK}/${process.env.SHEET ?? 'still'}.png` })
} else {
	mkdirSync(dirname(args[0]), { recursive: true })
	const s0 = Date.now(),
		seg = 60,
		W = Math.ceil((LENGTH * 60) / seg)
	// Five workers share the video one second at a time. The joins are lossless.
	const queue = Array.from({ length: W }, (_, k) => k).filter(
		(k) => k >= +(args[1] ?? 0) && k < +(args[2] ?? W),
	)
	const render = async (p, k) => {
		const f = spawn(
			'ffmpeg',
			[
				'-hide_banner',
				'-loglevel',
				'error',
				'-y',
				'-f',
				'image2pipe',
				'-framerate',
				'60',
				'-c:v',
				'mjpeg',
				'-i',
				'-',
				'-c:v',
				'libx264',
				'-preset',
				process.env.PRESET ?? 'medium',
				'-crf',
				process.env.CRF ?? '10',
				'-vf',
				'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
				'-colorspace',
				'bt709',
				'-color_primaries',
				'bt709',
				'-color_trc',
				'bt709',
				'-g',
				'30',
				'-threads',
				'3',
				`${WORK}/seg${k}.mp4`,
			],
			{ stdio: ['pipe', 'inherit', 'inherit'] },
		)
		for (let i = k * seg; i < (k + 1) * seg; i++) {
			const d = await grab(p, i / 60)
			if (!f.stdin.write(d)) await new Promise((r) => f.stdin.once('drain', r))
		}
		f.stdin.end()
		await new Promise((r) => f.once('close', r))
	}
	await Promise.all(
		Array.from({ length: 5 }, async () => {
			const p = await open()
			while (queue.length) await render(p, queue.shift())
		}),
	)
	console.log('frames', ((Date.now() - s0) / 1000).toFixed(0) + 's')
	writeFileSync(
		`${WORK}/list.txt`,
		Array.from({ length: W }, (_, k) => `file seg${k}.mp4`).join('\n'),
	)
	const j = spawn(
		'ffmpeg',
		[
			'-hide_banner',
			'-loglevel',
			'error',
			'-y',
			'-f',
			'concat',
			'-i',
			`${WORK}/list.txt`,
			'-i',
			`${WORK}/music.wav`,
			'-map',
			'0:v',
			'-map',
			'1:a',
			'-c:v',
			'copy',
			'-c:a',
			'aac',
			'-b:a',
			'320k',
			'-movflags',
			'+faststart',
			'-t',
			String(LENGTH),
			args[0],
		],
		{ stdio: 'inherit' },
	)
	await new Promise((r) => j.once('close', r))
	console.log('done', ((Date.now() - s0) / 1000).toFixed(0) + 's')
}
process.exit(0)
