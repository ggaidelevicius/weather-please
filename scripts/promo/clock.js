// Replaces every clock in the page with one that only moves when told to.
;(() => {
	const start = window.__startAt
	let now = 0
	const realRaf = window.requestAnimationFrame.bind(window)
	const realSetTimeout = window.setTimeout.bind(window)
	const RealDate = Date
	const origin = start
	let id = 1
	let rafs = new Map()
	const timers = new Map()
	performance.now = () => now
	let seed = 7
	Math.random = () => {
		seed = (seed + 0x6d2b79f5) | 0
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
	class FakeDate extends RealDate {
		constructor(...a) {
			super(...(a.length ? a : [origin + now]))
		}
		static now() {
			return origin + now
		}
	}
	window.Date = FakeDate
	Temporal.Now.instant = () =>
		Temporal.Instant.fromEpochMilliseconds(Math.floor(origin + now))
	Temporal.Now.zonedDateTimeISO = (tz) =>
		Temporal.Now.instant().toZonedDateTimeISO(tz ?? Temporal.Now.timeZoneId())
	Temporal.Now.plainDateISO = (tz) =>
		Temporal.Now.zonedDateTimeISO(tz).toPlainDate()
	window.requestAnimationFrame = (f) => {
		id += 1
		rafs.set(id, f)
		return id
	}
	window.cancelAnimationFrame = (i) => rafs.delete(i)
	const add = (f, ms, every, args) => {
		id += 1
		timers.set(id, { args, at: now + Math.max(0, +ms || 0), every, f })
		return id
	}
	window.setTimeout = (f, ms, ...args) => add(f, ms, 0, args)
	window.setInterval = (f, ms, ...args) =>
		add(f, ms, Math.max(1, +ms || 1), args)
	window.clearTimeout = window.clearInterval = (i) => timers.delete(i)
	const anims = new WeakMap()
	const syncAnimations = () => {
		for (const a of document.getAnimations()) {
			if (a.playState === 'finished' || a.playState === 'idle') continue
			if (!anims.has(a)) {
				a.pause()
				// Real time may have passed since it began, so start it from zero.
				a.currentTime = 0
				anims.set(a, { from: now, t: 0 })
			}
			const s = anims.get(a)
			const t = s.t + (now - s.from) * (a.playbackRate || 1)
			const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity)
			if (t >= end) {
				try {
					a.finish()
				} catch {
					a.currentTime = end
				}
			} else a.currentTime = t
		}
	}
	window.__tick = async (dt, paint = true) => {
		now += dt
		for (const [i, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
			if (t.at > now || !timers.has(i)) continue
			if (t.every) t.at = now + t.every
			else timers.delete(i)
			if (typeof t.f === 'function') t.f(...t.args)
		}
		const list = rafs
		rafs = new Map()
		for (const f of list.values()) f(now)
		await new Promise((r) => {
			const c = new MessageChannel()
			c.port1.onmessage = r
			c.port2.postMessage(0)
		})
		syncAnimations()
		if (paint) await new Promise((r) => realRaf(() => realRaf(r)))
	}
	window.__run = async (ms, dt = 1000 / 60) => {
		for (let i = 0; i < ms / dt; i++) {
			await window.__tick(dt, i % 8 === 0)
		}
	}
	window.__sleep = (ms) => new Promise((r) => realSetTimeout(r, ms))
})()
