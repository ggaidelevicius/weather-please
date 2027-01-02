import { mkdirSync, readFileSync } from 'node:fs'

// Makes the store images in every language: node scripts/promo/images.mjs
// Run "film.mjs wall 22.1" first, for the wall of scenes.
// "compose" as the first argument reuses the last captures. "all" and then names,
// such as "images.mjs capture all 4-scenes,440w-280h", redo only those images.
import {
	FONT,
	launch,
	openApp,
	ROOT,
	SCENE_ONLY,
	sharp,
	SPOOF,
	WORK,
} from './app.mjs'
import { COPY } from './copy.mjs'
const isEveryLanguage = !process.argv[3] || process.argv[3] === 'all',
	langs = isEveryLanguage ? Object.keys(COPY) : process.argv[3].split(','),
	only = process.argv[4]?.split(','),
	step = process.argv[2]
const isWanted = (name) => !only || only.includes(name)
const b = await launch()
const s0 = Date.now()
const pool = async (n, q, f) => {
	q = [...q]
	await Promise.all(
		Array.from({ length: n }, async () => {
			while (q.length) {
				const j = q.shift()
				try {
					await f(j).catch(() => f(j))
				} catch (e) {
					console.log(
						'FAIL',
						JSON.stringify(j).slice(0, 60),
						e.message.slice(0, 200),
					)
				}
			}
		}),
	)
}
mkdirSync(`${WORK}/store`, { recursive: true })
if (step !== 'compose') {
	const jobs = langs.flatMap((l) =>
		[
			['eve', '1-new-tab'],
			['bay', '2-calendar'],
			['autumn', '3-layouts'],
		]
			.filter(([, name]) => isWanted(name))
			.map(([k]) => [l, k]),
	)
	if (isEveryLanguage) {
		if (isWanted('440w-280h') || isWanted('1400w-560h'))
			jobs.push(['x', 'earth-day'])
		if (isWanted('thumbnail') && !isWanted('2-calendar'))
			jobs.push(['en', 'bay'])
	}
	await pool(5, jobs, async ([l, k]) => {
		const c = COPY[l]
		const keys = [
			'Team standup',
			'Dentist appointment',
			'Quarterly planning offsite with a deliberately long title',
			'Coffee with Alex',
			'Flight to Sydney',
			'One-on-one with Sam',
			'Gym session',
			'Design review',
			'Dinner with the team after a quarter of shipping things',
		]
		const spoof = c
			? { ...SPOOF, ...Object.fromEntries(keys.map((x, i) => [x, c.e[i]])) }
			: SPOOF
		const o = {
			browser: b,
			spoof,
			...(c ? { city: c.c[0], country: c.c[1] } : {}),
			config: { lang: c ? l : 'en' },
		}
		const p = await openApp(
			k === 'eve'
				? {
						...o,
						at: '2026-12-31T13:50',
						// The bay at dusk, without its lit-up year.
						cuts: ['drawSign(frame);', 'drawSign(frame)'],
						dpr: 3,
						warm: 9000,
					}
				: k === 'bay'
					? { ...o, at: '2027-01-01T08:50', dpr: 3, warm: 9000 }
					: k === 'autumn'
						? { ...o, at: '2027-09-23T08:50', dpr: 2, h: 800, warm: 9000 }
						: {
								...o,
								at: '2027-05-07T08:50',
								config: {
									hemisphereOverride: 'northern',
									seasonalEventOverride: k,
								},
								dpr: 1.5,
								warm: 9400,
							},
		)
		await p.addStyleTag({
			content: String.raw`.group\/seasonal{display:none!important}`,
		})
		if (!c)
			await p.addStyleTag({
				content: SCENE_ONLY,
			})
		await p.tick(16)
		await p.shoot(`${WORK}/store/${l}-${k}.jpg`, { quality: 97 })
		if (p.errors[0]) console.log(l, k, p.errors[0])
		await p.done()
	})
	console.log(
		'captured',
		jobs.length,
		((Date.now() - s0) / 1000).toFixed(0) + 's',
	)
}
const F = (f) => `data:font/woff2;base64,${readFileSync(f).toString('base64')}`,
	I = (n) =>
		`data:image/jpeg;base64,${readFileSync(`${WORK}/store/${n}.jpg`).toString('base64')}`
const LOGO =
	'<svg viewBox="0 0 560 560"><circle cx="280" cy="280" fill="#e2e4e5" r="280"/><defs><clipPath id="k"><circle cx="280" cy="280" r="250"/></clipPath></defs><g clip-path="url(#k)"><circle cx="280" cy="280" fill="#20242a" r="250"/><path d="M30 251C153.3 176.1 276.7 195 400 282.8C443.3 311.6 486.7 325.8 530 340.3V530H30Z" fill="#d03629"/><path d="M30 286.1C153.3 200.8 276.7 225.3 400 318C443.3 342.7 486.7 357.1 530 370.8V530H30Z" fill="#ee5e55"/></g></svg>'
const css = `@font-face{font-family:Geist;src:url(${F(FONT + '/geist-latin.woff2')});font-weight:100 900;unicode-range:U+0000-00FF,U+2013-2026,U+2212}@font-face{font-family:Geist;src:url(${F(FONT + '/geist-latin-ext.woff2')});font-weight:100 900;unicode-range:U+0100-02BA}
*{margin:0;box-sizing:border-box}body{background:#0b0c0f;color:#fff;overflow:hidden;font-family:Geist,system-ui;-webkit-font-smoothing:antialiased;position:relative}
:lang(ja) *,:lang(ja){font-family:"Hiragino Sans"}:lang(zh),:lang(zh) *{font-family:Geist,"PingFang SC"}:lang(ko),:lang(ko) *{font-family:Geist,"Apple SD Gothic Neo"}:lang(ru),:lang(ru) *,:lang(vi),:lang(vi) *{font-family:"Helvetica Neue"}
h1{position:absolute;font-weight:600;letter-spacing:-.035em;line-height:1.1;text-wrap:balance;text-shadow:0 2px 36px rgb(0 0 0/.4)}:lang(ja) h1,:lang(zh) h1,:lang(ko) h1{letter-spacing:-.01em;line-height:1.25;word-break:keep-all}:lang(hi) h1,:lang(bn) h1{letter-spacing:0;line-height:1.35}:lang(ru) h1,:lang(vi) h1{letter-spacing:-.03em;font-weight:700;line-height:1.16}
img{position:absolute;display:block}.full{inset:0;width:100%;height:100%;object-fit:cover}`
const PAGES = [
	[
		'new-tab',
		(l) =>
			`<img class="full" style="filter:blur(40px) brightness(.62) saturate(1.15);transform:scale(1.15)" src="${I(l + '-eve')}"><h1 data-fit="1120,118,54" style="left:80px;right:80px;top:30px;height:124px;text-align:center;display:flex;align-items:center;justify-content:center"><span>${COPY[l].h[0]}</span></h1><div style="position:absolute;left:96px;top:188px;width:1088px;height:612px;border-radius:18px 18px 0 0;overflow:hidden;box-shadow:0 30px 90px rgb(0 0 0/.55),0 0 0 1px rgb(255 255 255/.12)"><img class="full" src="${I(l + '-eve')}"></div>`,
	],
	[
		'calendar',
		(l) =>
			`<div style="position:absolute;inset:0;overflow:hidden"><img style="left:0;top:-148px;width:2560px;height:1440px" src="${I(l + '-bay')}"></div><h1 data-fit="520,330,64" style="left:690px;width:520px;top:235px;height:330px;display:flex;align-items:center"><span>${COPY[l].h[1]}</span></h1>`,
	],
	[
		'layouts',
		(l) =>
			`<img class="full" src="${I(l + '-autumn')}"><h1 data-fit="800,130,60" style="left:400px;width:820px;top:470px;height:140px;display:flex;align-items:flex-end;justify-content:center;text-align:center"><span>${COPY[l].h[2]}</span></h1><div data-fit="820,34,24" style="position:absolute;left:400px;width:820px;top:634px;height:36px;text-align:center;font-weight:500"><span style="white-space:nowrap">${COPY[l].n.map((n, i) => `<i style="font-style:normal;margin:0 .62em;opacity:${i === 4 ? 1 : 0.5}">${n}</i>`).join('')}</span></div>`,
	],
	[
		'scenes',
		(l) =>
			`<img class="full" style="object-position:42% 50%;filter:brightness(1.3)" src="${I('wall')}"><div style="position:absolute;inset:0;background:linear-gradient(transparent 52%,rgb(0 0 0/.8) 88%)"></div><h1 data-fit="1140,150,72" style="left:64px;right:64px;bottom:48px;height:150px;display:flex;align-items:flex-end"><span>${COPY[l].h[3]}</span></h1>`,
	],
]
const fit = () => {
	for (const e of document.querySelectorAll('[data-fit]')) {
		const [w, h, max] = e.dataset.fit.split(',').map(Number),
			s = e.firstElementChild
		if (s.textContent.includes('|')) s.style.whiteSpace = 'nowrap'
		s.innerHTML = s.innerHTML.replaceAll('|', '<br>')
		let z = max
		e.style.fontSize = z + 'px'
		while (
			(s.offsetWidth > w || s.offsetHeight > h || s.scrollWidth > w) &&
			z > 16
		)
			e.style.fontSize = (z -= 1) + 'px'
		e.dataset.size = z
	}
	return [...document.querySelectorAll('[data-fit]')]
		.map((e) => e.dataset.size)
		.join('/')
}
// The browser leaves jagged edges when it shrinks a large picture in one step, so
// each page is drawn at three times its size and scaled down here instead.
const render = async (w, h, lang, body, path) => {
	const x = await b.newContext({
			deviceScaleFactor: 3,
			viewport: { height: h, width: w },
		}),
		p = await x.newPage()
	await p.setContent(
		`<!DOCTYPE html><html lang="${lang}"><style>${css}body{width:${w}px;height:${h}px}</style><body>${body}</body></html>`,
	)
	await p.evaluate(async () => {
		await document.fonts.ready
		await Promise.all([...document.images].map((i) => i.decode()))
	})
	const z = await p.evaluate(fit)
	await p.evaluate(() => document.fonts.ready)
	await sharp(await p.screenshot())
		.resize(w, h, { kernel: 'lanczos3' })
		.removeAlpha()
		.png({ compressionLevel: 9 })
		.toFile(path)
	await x.close()
	return z
}
const sizes = {}
await pool(
	5,
	langs.flatMap((l) =>
		PAGES.map(([name, html], i) => [l, `${i + 1}-${name}`, html]).filter(
			([, name]) => isWanted(name),
		),
	),
	async ([l, name, html]) => {
		const d = `${ROOT}/assets/${COPY[l].dir ?? l}`
		mkdirSync(d, { recursive: true })
		;(sizes[l] ??= {})[name] = await render(
			1280,
			800,
			l === 'pt' ? 'pt-BR' : l,
			html(l),
			`${d}/${name}.png`,
		)
	},
)
if (isEveryLanguage) {
	mkdirSync(`${ROOT}/assets/youtube`, { recursive: true })
	const mark = (s) =>
		`<div style="display:flex;align-items:center;gap:${s * 0.3}px;font-size:${s}px;font-weight:600;letter-spacing:-.045em;line-height:1"><div style="width:${s}px;height:${s}px">${LOGO}</div><div>Weather <span style="color:#f2675e">Please</span></div></div>`
	const earth = () => I('x-earth-day')
	if (isWanted('440w-280h'))
		await render(
			440,
			280,
			'en',
			`<img style="left:-20px;top:40px;width:480px;height:270px" src="${earth()}"><div style="position:absolute;inset:0;background:linear-gradient(#0f1013 14%,transparent 40%)"></div><div style="position:absolute;inset:0 0 76px;display:grid;place-items:center">${mark(46)}</div>`,
			`${ROOT}/assets/440w-280h.png`,
		)
	if (isWanted('1400w-560h'))
		await render(
			1400,
			560,
			'en',
			`<img style="left:0;top:-140px;width:1400px;height:788px" src="${earth()}"><div style="position:absolute;inset:0 0 150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px">${mark(112)}<div style="font-size:32px;font-weight:500;letter-spacing:-.015em;opacity:.86">Your weather and your day, in every new tab.</div></div>`,
			`${ROOT}/assets/1400w-560h.png`,
		)
	if (isWanted('thumbnail'))
		await render(
			1280,
			720,
			'en',
			`<img class="full" src="${I('en-bay')}"><div style="position:absolute;left:470px;top:130px">${mark(92)}<div style="margin-top:26px;font-size:42px;font-weight:600;letter-spacing:-.03em;opacity:.92">Your new tab, reimagined.</div></div>`,
			`${ROOT}/assets/youtube/thumbnail.png`,
		)
}
console.log(JSON.stringify(sizes))
console.log(((Date.now() - s0) / 1000).toFixed(0) + 's')
process.exit()
