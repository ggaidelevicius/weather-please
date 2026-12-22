import {
	clamp,
	MIDNIGHT_HOUR,
	smoothstep as smooth,
} from './new-year-bay-clock'
import {
	drawNewYearBayFirework,
	NEW_YEAR_BAY_FIREWORK_GLOWS,
	type NewYearBayFirework,
} from './new-year-bay-fireworks'

export type NewYearBayFrame = {
	fireworks: NewYearBayFirework[]
	hasSun: boolean
	hour: number
	isLive: boolean
	progress: number
	/** Drives waves, twinkling, and drift. */
	seconds: number
}

export type NewYearBayScene = {
	canRiseAboveTiles: boolean
	draw: (frame: NewYearBayFrame) => void
	height: number
}

type Boat = {
	arrives: number
	depth: number
	direction: -1 | 1
	isCompact?: boolean
	leaves: number
	size: number
	x: number
}

type Color = readonly [number, number, number]

type Lamp = {
	color: string
	offHour: number
	onHour: number
	opacity: number
	radius: number
	x: number
	y: number
}

type Point = readonly [x: number, y: number]

type Ridge = { amplitude: number; base: number; points: Point[] }

type Tones = readonly [Color, Color, Color, Color]

const TAU = Math.PI * 2
const COMPACT_WIDTH = 640
const REFERENCE_WIDTH = 1280
const REFERENCE_HEIGHT = 764
const SUN_X = 0.66
const LANDSCAPE_SEED = 77
const DETAIL_SEED = 19

const NIGHT = toColor('#0f1015')
const WATER = toColor('#0e1017')
const BULB_OFF = toColor('#33343c')
const BULB_ON = toColor('#ffe9c4')

// Top of the sky to the horizon, from night to full sunrise.
const SKY_STOPS = [0, 0.5, 0.8, 0.97]
const SKY: readonly { progress: number; tones: Tones }[] = [
	{
		progress: 0,
		tones: [
			toColor('#14151a'),
			toColor('#171a25'),
			toColor('#1c2033'),
			toColor('#2a2e4a'),
		],
	},
	{
		progress: 0.35,
		tones: [
			toColor('#161822'),
			toColor('#20243a'),
			toColor('#453a58'),
			toColor('#925465'),
		],
	},
	{
		progress: 0.7,
		tones: [
			toColor('#1a1f30'),
			toColor('#343a58'),
			toColor('#80566f'),
			toColor('#e88c60'),
		],
	},
	{
		progress: 1,
		tones: [
			toColor('#222b43'),
			toColor('#46516f'),
			toColor('#a07d86'),
			toColor('#f3bd86'),
		],
	},
]

const DIGIT_BULBS = [
	['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
	['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
	['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
	['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
	['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
	['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
	['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
	['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
	['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
	['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
]

// Ordered back to front. Infinity stays moored through New Year's Day.
const BOATS: Boat[] = [
	boat({
		arrives: 17.4,
		depth: 0.2,
		direction: -1,
		leaves: 26.4,
		size: 0.62,
		x: 0.175,
	}),
	boat({
		arrives: 18.2,
		depth: 0.22,
		direction: 1,
		isCompact: true,
		size: 0.62,
		x: 0.75,
	}),
	boat({ arrives: 22.1, depth: 0.26, direction: -1, size: 0.68, x: 0.95 }),
	boat({ arrives: 20.4, depth: 0.3, direction: 1, size: 0.72, x: 0.43 }),
	boat({
		arrives: 20.9,
		depth: 0.55,
		direction: -1,
		leaves: 26.8,
		size: 1.05,
		x: 0.86,
	}),
	boat({
		arrives: 19.2,
		depth: 0.62,
		direction: 1,
		isCompact: true,
		size: 1.15,
		x: 0.09,
	}),
	boat({
		arrives: 21.6,
		depth: 0.72,
		direction: -1,
		leaves: 27,
		size: 1.25,
		x: 0.53,
	}),
]
const COMPACT_BOATS = BOATS.filter((item) => item.isCompact)

export function createNewYearBayScene({
	canvas,
	context,
	dpr,
	viewportHeight,
	viewportWidth,
	year,
}: {
	canvas: HTMLCanvasElement
	context: CanvasRenderingContext2D
	dpr: number
	viewportHeight: number
	viewportWidth: number
	year: number
}): NewYearBayScene {
	const isCompact = viewportWidth < COMPACT_WIDTH
	// Draw in reference units so large screens keep the same composition.
	const zoom = isCompact
		? 1
		: clamp(
				Math.min(
					viewportWidth / REFERENCE_WIDTH,
					viewportHeight / REFERENCE_HEIGHT,
				),
				0.75,
				3,
			)
	const scale = dpr * zoom
	const width = viewportWidth / zoom
	const height = viewportHeight / zoom
	const horizonRow = Math.round(height * (isCompact ? 0.945 : 0.815) * scale)
	const horizon = horizonRow / scale
	const sky = createLayer({ height: horizonRow, width: canvas.width })
	const skyContext = sky.context

	const sunGlow = createGlow('#ffb877', 0.8)
	const sunCore = createGlow('#fff0d2', 2.2)
	const bulbGlow = createGlow('#ffc98a', 0.9)
	const smokeGlow = createGlow('#8d8aa5', 0.7)
	const fireworkGlows = NEW_YEAR_BAY_FIREWORK_GLOWS.map((color) =>
		createGlow(color, 0.8),
	)
	const grain = createGrainPattern(context)
	const { lamps, ridges, shore } = createLandscape({ height, horizon, width })
	const { puffs, stars } = createSkyDetails()
	const sunX = width * SUN_X
	const sunRidge = ridges[0].points[Math.round((sunX + 4) / 4)][1]

	const drawSky = (frame: NewYearBayFrame, tones: Tones) => {
		const { fireworks, hasSun, hour, progress, seconds } = frame
		const gradient = skyContext.createLinearGradient(0, 0, 0, horizon)
		for (const [index, stop] of SKY_STOPS.entries()) {
			gradient.addColorStop(stop, toCss(tones[index]))
		}
		skyContext.globalAlpha = 1
		skyContext.fillStyle = gradient
		skyContext.fillRect(0, 0, width, horizon)

		skyContext.fillStyle = '#dee6ff'
		for (const star of stars) {
			const opacity =
				clamp(1 - progress * 2.7 - star.y * 0.25) *
				(0.45 + 0.25 * Math.sin(seconds * 0.8 + star.phase))
			if (opacity <= 0) continue
			skyContext.globalAlpha = opacity
			fillCircle(skyContext, star.x * width, star.y * horizon, star.radius)
		}

		if (hasSun) {
			const sunY = sunRidge + 6 - (progress - 0.62) * 260
			const disc = clamp((progress - 0.45) / 0.25)
			skyContext.globalCompositeOperation = 'lighter'
			skyContext.globalAlpha = clamp((progress - 0.12) / 0.6) * 0.42
			skyContext.drawImage(
				sunGlow,
				sunX - height * 1.4,
				horizon - height * 0.58,
				height * 2.8,
				height * 1.05,
			)
			skyContext.globalAlpha = disc * 0.6
			skyContext.drawImage(sunGlow, sunX - 150, sunY - 150, 300, 300)
			skyContext.globalAlpha = disc
			skyContext.drawImage(sunCore, sunX - 36, sunY - 36, 72, 72)
			skyContext.globalCompositeOperation = 'source-over'
		}

		// Smoke hangs over the bay once the fireworks start, then thins by dawn.
		const smoke =
			smooth((hour - 24.05) / 0.4) *
			(1 - smooth((hour - 26.2) / 3.2) * 0.7) *
			(1 - smooth((hour - 31) / 2))
		if (smoke > 0) {
			skyContext.globalAlpha = smoke * 0.13
			for (const puff of puffs) {
				const size = 300 * puff.size
				skyContext.drawImage(
					smokeGlow,
					((puff.x + seconds * 0.0022) % 1.2) * width - size,
					horizon * puff.y +
						Math.sin(seconds * 0.1 + puff.phase) * 6 -
						size * 0.22,
					size * 2,
					size * 0.5,
				)
			}
		}

		if (fireworks.length > 0) {
			skyContext.globalCompositeOperation = 'lighter'
			skyContext.lineCap = 'round'
			for (const firework of fireworks) {
				drawNewYearBayFirework({
					context: skyContext,
					firework,
					glows: fireworkGlows,
					horizon,
					width,
				})
			}
			skyContext.globalCompositeOperation = 'source-over'
		}
		skyContext.globalAlpha = 1
	}

	const drawRidge = (
		{ amplitude, base, points }: Ridge,
		nearness: number,
		{ hasSun, progress }: NewYearBayFrame,
		tones: Tones,
	) => {
		const body = mix(getHillColor(tones), NIGHT, 0.36 + nearness * 0.58)
		const mist = mix(
			body,
			tones[3],
			0.34 * (1 - nearness * 0.7) * (0.35 + progress * 0.65),
		)
		const fill = skyContext.createLinearGradient(
			0,
			base - amplitude,
			0,
			base + amplitude * 1.9,
		)
		fill.addColorStop(0, toCss(body))
		fill.addColorStop(1, toCss(mist))
		skyContext.fillStyle = fill
		fillBelow(skyContext, points, horizon + 2)

		const warmth = hasSun ? clamp((progress - 0.12) / 0.6) * progress : 0
		if (warmth <= 0) return
		const rim = skyContext.createRadialGradient(
			sunX,
			base,
			0,
			sunX,
			base,
			width * 0.42,
		)
		rim.addColorStop(
			0,
			`rgba(255,214,160,${0.75 * warmth * (1 - nearness * 0.55)})`,
		)
		rim.addColorStop(1, 'rgba(255,190,140,0)')
		skyContext.strokeStyle = rim
		skyContext.lineWidth = 1.2
		skyContext.beginPath()
		for (const [x, y] of points) skyContext.lineTo(x, y)
		skyContext.stroke()
	}

	const drawShore = ({ hour }: NewYearBayFrame, tones: Tones) => {
		skyContext.fillStyle = toCss(mix(getHillColor(tones), NIGHT, 0.84))
		fillBelow(skyContext, shore, horizon + 2)

		const secondsToMidnight = (MIDNIGHT_HOUR - hour) * 3600
		const hush =
			secondsToMidnight > 0
				? 1 - 0.55 * smooth((12 - secondsToMidnight) / 4)
				: 1
		for (const lamp of lamps) {
			const opacity =
				smooth((hour - lamp.onHour) / 0.4) *
				(1 - smooth((hour - lamp.offHour) / 0.4)) *
				hush
			if (opacity <= 0) continue
			skyContext.globalAlpha = lamp.opacity * opacity
			skyContext.fillStyle = lamp.color
			fillCircle(skyContext, lamp.x, lamp.y, lamp.radius)
		}
		skyContext.globalAlpha = 1
	}

	const drawSign = ({ hour, isLive }: NewYearBayFrame) => {
		const unit = isCompact ? 2.6 : 4.5
		const signWidth = 25.1 * unit
		const left = width * (isCompact ? 0.5 : 0.285) - signWidth / 2
		const top = horizon - (isCompact ? 7 : 12) - 7 * unit
		const hasTurned = hour >= MIDNIGHT_HOUR
		const secondsAfterMidnight = isLive
			? (hour - MIDNIGHT_HOUR) * 3600
			: Infinity
		const dusk = smooth((hour - 17.5) / 2.5)
		// The old year goes dark for a held breath before the new one lights.
		const isHushed = !hasTurned && secondsAfterMidnight > -5

		skyContext.strokeStyle = 'rgba(8,9,13,.95)'
		skyContext.lineWidth = 1.3
		skyContext.beginPath()
		for (let post = 0; post <= 8; post += 1) {
			const x = left - unit * 0.6 + ((signWidth + unit * 0.2) * post) / 8
			skyContext.moveTo(x, top + 6.4 * unit)
			skyContext.lineTo(x, horizon)
		}
		skyContext.moveTo(left - unit, top + 6.9 * unit)
		skyContext.lineTo(left + signWidth, top + 6.9 * unit)
		skyContext.stroke()

		let bulbIndex = 0
		const digits = String(hasTurned ? year : year - 1)
		for (const [digitIndex, digit] of [...digits].entries()) {
			for (const [rowIndex, row] of DIGIT_BULBS[Number(digit)].entries()) {
				for (const [columnIndex, bulb] of [...row].entries()) {
					if (bulb === '0') continue
					bulbIndex += 1
					const x = left + (digitIndex * 6.7 + columnIndex) * unit
					const y = top + rowIndex * unit
					const lit = hasTurned
						? smooth((secondsAfterMidnight * 34 - bulbIndex) / 5)
						: isHushed
							? 0
							: 0.3 + 0.7 * dusk
					skyContext.globalCompositeOperation = 'source-over'
					skyContext.globalAlpha = 1
					skyContext.fillStyle = toCss(mix(BULB_OFF, BULB_ON, lit))
					fillCircle(skyContext, x, y, unit * 0.31)
					if (lit < 0.05) continue
					skyContext.globalCompositeOperation = 'lighter'
					skyContext.globalAlpha = lit * (hasTurned ? 0.5 : 0.34 * dusk)
					skyContext.drawImage(
						bulbGlow,
						x - unit * 1.9,
						y - unit * 1.9,
						unit * 3.8,
						unit * 3.8,
					)
				}
			}
		}
		skyContext.globalAlpha = 1
		skyContext.globalCompositeOperation = 'source-over'
	}

	const drawWater = (
		{ hasSun, progress, seconds }: NewYearBayFrame,
		tones: Tones,
	) => {
		context.fillStyle = toCss(mix(tones[1], WATER, 0.55))
		context.fillRect(0, horizon, width, height - horizon)

		// Mirror the sky in whole device pixels so strips never leave seams.
		const rows = canvas.height - horizonRow
		const rowHeight = Math.max(1, Math.round(1.6 * scale))
		const stretch = (horizonRow * 0.34) / Math.max(1, rows)
		context.setTransform(1, 0, 0, 1, 0, 0)
		for (let row = 0; row < rows; row += rowHeight) {
			const depth = row / rows
			const y = row / scale
			const sway =
				(Math.sin(y * 0.31 + seconds * 1.3) +
					0.7 * Math.sin(y * 0.13 - seconds * 0.8)) *
				(0.8 + depth * 7) *
				scale
			context.globalAlpha =
				0.68 *
				(1 - depth * 0.55) *
				(0.9 + 0.1 * Math.sin(y * 0.37 - seconds * 1.4))
			context.drawImage(
				sky.canvas,
				0,
				horizonRow - (row + rowHeight) * stretch,
				canvas.width,
				rowHeight * stretch,
				sway - 10 * scale,
				horizonRow + row,
				canvas.width + 20 * scale,
				rowHeight,
			)
		}
		context.setTransform(scale, 0, 0, scale, 0, 0)

		if (hasSun && progress > 0.5) {
			const waterHeight = height - horizon
			const warmth = context.createRadialGradient(
				sunX,
				horizon + 30,
				0,
				sunX,
				horizon + 30,
				170,
			)
			const center = `rgba(255,172,124,${clamp((progress - 0.5) / 0.2)})`
			warmth.addColorStop(0, center)
			warmth.addColorStop(0.35, center)
			warmth.addColorStop(1, 'rgba(255,184,122,0)')
			context.save()
			context.beginPath()
			context.rect(0, horizon, width, waterHeight)
			context.clip()
			// Without this the mirrored disc turns grey-green on the blue water.
			context.globalAlpha = 0.4
			context.globalCompositeOperation = 'multiply'
			context.fillStyle = warmth
			context.fillRect(sunX - 170, horizon, 340, waterHeight)
			context.globalCompositeOperation = 'lighter'
			context.globalAlpha = clamp((progress - 0.5) / 0.25) * 0.36
			context.drawImage(
				sunGlow,
				sunX - 80,
				horizon - waterHeight * 0.4,
				160,
				waterHeight * 1.7,
			)
			context.restore()
		}
		context.globalAlpha = 1
	}

	const drawBoat = (
		{ arrives, depth, direction, leaves, size, x: mooring }: Boat,
		index: number,
		{ hour, seconds }: NewYearBayFrame,
		tones: Tones,
	) => {
		const arrival = 1 - (1 - clamp((hour - arrives) / 1.1)) ** 2
		const departure = smooth((hour - leaves) / 1.4)
		if (arrival <= 0 || departure >= 1) return

		const entry = direction > 0 ? -90 : width + 90
		const exit = direction > 0 ? width + 90 : -90
		const arrivedX = entry + (mooring * width - entry) * arrival
		const x = arrivedX + (exit - arrivedX) * departure
		const y =
			horizon +
			4 +
			depth * (height - horizon - 8) +
			Math.sin(seconds * 0.8 + index * 1.7) * 0.9
		const brightness =
			hour > 28
				? 1 - 0.45 * smooth((hour - 28) / 1.5)
				: smooth((hour - 18.6) / 1.6)
		const boatScale = size * (isCompact ? 0.66 : 1)

		context.save()
		context.translate(x, y)
		context.rotate(Math.sin(seconds * 0.7 + index * 2.1) * 0.012)
		context.scale(boatScale * direction, boatScale)
		const hull = toCss(mix(NIGHT, tones[1], 0.16))
		context.fillStyle = hull
		context.strokeStyle = hull
		context.beginPath()
		context.moveTo(-25, -6)
		context.lineTo(31, -7.5)
		context.quadraticCurveTo(25, 2, 17, 3)
		context.lineTo(-20, 3)
		context.closePath()
		context.moveTo(-13, -6)
		context.lineTo(-10, -11)
		context.lineTo(8, -11)
		context.lineTo(13, -6.5)
		context.fill()
		context.lineWidth = 1.3
		context.beginPath()
		context.moveTo(2, -7)
		context.lineTo(2, -62)
		context.moveTo(2, -17)
		context.lineTo(-22, -15)
		context.stroke()
		context.fillStyle = `rgba(255,205,140,${0.25 + brightness * 0.6})`
		for (const window of [-8, -2, 4]) context.fillRect(window, -9.6, 3.4, 1.9)

		// Two strings of lights run from the masthead to the bow and the stern.
		context.globalCompositeOperation = 'lighter'
		context.fillStyle = '#ffe2b0'
		for (const [endX, endY] of [
			[30, -9],
			[-24, -8],
		]) {
			for (let bulb = 0; bulb <= 8; bulb += 1) {
				const along = bulb / 8
				const bulbX = 2 + (endX - 2) * along
				const bulbY = -62 + (endY + 62) * along + Math.sin(along * Math.PI) * 5
				const opacity =
					brightness *
					(0.86 + 0.14 * Math.sin(seconds * 1.7 + bulb * 2 + index))
				context.globalAlpha = opacity
				context.fillRect(bulbX - 0.7, bulbY - 0.7, 1.4, 1.4)
				context.globalAlpha = opacity * 0.36
				context.drawImage(bulbGlow, bulbX - 5, bulbY - 5, 10, 10)
				context.globalAlpha = opacity * 0.13 * (1 - along * 0.3)
				context.fillRect(
					bulbX - 1.2 + Math.sin(seconds * 1.4 + bulb) * 1.6,
					5 - bulbY * 0.24,
					2.4,
					1,
				)
				context.fillRect(
					bulbX - 1.6 - Math.sin(seconds * 1.1 + bulb) * 2,
					9 - bulbY * 0.34,
					3.2,
					1,
				)
			}
		}
		context.restore()
	}

	return {
		canRiseAboveTiles: !isCompact,
		draw: (frame) => {
			const tones = getSkyTones(frame.progress)
			skyContext.setTransform(scale, 0, 0, scale, 0, 0)
			drawSky(frame, tones)
			for (const [index, ridge] of ridges.entries()) {
				drawRidge(ridge, 0.25 + index * 0.25, frame, tones)
			}
			drawShore(frame, tones)
			drawSign(frame)

			context.setTransform(1, 0, 0, 1, 0, 0)
			context.globalAlpha = 1
			context.drawImage(sky.canvas, 0, 0)
			context.setTransform(scale, 0, 0, scale, 0, 0)
			drawWater(frame, tones)
			for (const [index, item] of (isCompact
				? COMPACT_BOATS
				: BOATS
			).entries()) {
				drawBoat(item, index, frame, tones)
			}

			if (grain) {
				context.fillStyle = grain
				context.fillRect(0, 0, width, height)
			}
		},
		height,
	}
}

function boat(options: Omit<Boat, 'leaves'> & { leaves?: number }): Boat {
	return { leaves: Infinity, ...options }
}

function createGlow(color: string, softness: number): HTMLCanvasElement {
	const { canvas, context } = createLayer({ height: 128, width: 128 })
	const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
	const [red, green, blue] = toColor(color)
	for (let step = 0; step <= 8; step += 1) {
		const opacity = (1 - step / 8) ** (2.4 / softness)
		gradient.addColorStop(step / 8, `rgba(${red},${green},${blue},${opacity})`)
	}
	context.fillStyle = gradient
	context.fillRect(0, 0, 128, 128)
	return canvas
}

function createGrainPattern(
	context: CanvasRenderingContext2D,
): CanvasPattern | null {
	const size = 160
	const layer = createLayer({ height: size, width: size })
	const image = layer.context.createImageData(size, size)
	const random = createRandom(4)
	for (let index = 0; index < image.data.length; index += 4) {
		image.data.fill(random() * 255, index, index + 3)
		image.data[index + 3] = 11
	}
	layer.context.putImageData(image, 0, 0)
	return context.createPattern(layer.canvas, 'repeat')
}

function createLandscape({
	height,
	horizon,
	width,
}: {
	height: number
	horizon: number
	width: number
}): { lamps: Lamp[]; ridges: Ridge[]; shore: Point[] } {
	// Seeded, so New Year's Eve and New Year's Day share the same shoreline.
	const random = createRandom(LANDSCAPE_SEED)
	const rise = height / REFERENCE_HEIGHT
	const ridges = [
		{ amplitude: 30, elevation: 66, frequency: 0.9, seed: 1 },
		{ amplitude: 26, elevation: 30, frequency: 1.3, seed: 5 },
	].map(({ amplitude, elevation, frequency, seed }) => {
		const base = horizon - elevation * rise
		const points: Point[] = []
		for (let x = -4; x <= width + 8; x += 4) {
			const wave = getRidgeWave({ frequency, seed, x })
			points.push([x, Math.min(horizon - 4, base - wave * amplitude * rise)])
		}
		return { amplitude: amplitude * rise, base, points }
	})

	const shore: Point[] = []
	for (let x = -10; x <= width + 10; x += 6) {
		const along = x / 150
		const bank = 8 * Math.sin(along * 0.8 + 1) + 5 * Math.sin(along * 2.1) + 3
		shore.push([x, horizon - 5 - Math.max(0, bank) - random() * 1.4])
	}

	const lamps = Array.from({ length: Math.round(width / 13) }, () => {
		const isAllNight = random() > 0.86
		return {
			color: random() > 0.84 ? '#bcd6ff' : '#ffc98c',
			offHour: isAllNight ? Infinity : 25.2 + random() * 3,
			onHour: 17.5 + random() * 5,
			opacity: 0.4 + random() * 0.6,
			radius: 0.8 + random() * 0.9,
			x: random() * width,
			y: horizon - 2 - random() ** 2 * 12,
		}
	})

	return { lamps, ridges, shore }
}

function createLayer({ height, width }: { height: number; width: number }) {
	const canvas = document.createElement('canvas')
	canvas.width = Math.max(1, Math.round(width))
	canvas.height = Math.max(1, Math.round(height))
	const context = canvas.getContext('2d')
	if (!context) throw new Error('Unable to create New Year bay layer')
	return { canvas, context }
}

function createRandom(seed: number): () => number {
	let state = seed
	return () => {
		state = (state + 0x6d2b79f5) | 0
		let value = Math.imul(state ^ (state >>> 15), 1 | state)
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296
	}
}

function createSkyDetails() {
	const random = createRandom(DETAIL_SEED)
	return {
		puffs: Array.from({ length: 9 }, () => ({
			phase: random() * TAU,
			size: 0.5 + random() * 0.6,
			x: random(),
			y: 0.45 + random() * 0.35,
		})),
		stars: Array.from({ length: 110 }, () => ({
			phase: random() * TAU,
			radius: 0.5 + random() * 0.8,
			x: random(),
			y: random() ** 1.4 * 0.7,
		})),
	}
}

function fillBelow(
	context: CanvasRenderingContext2D,
	points: Point[],
	bottom: number,
) {
	context.beginPath()
	context.moveTo(points[0][0], bottom)
	for (const [x, y] of points) context.lineTo(x, y)
	context.lineTo(points[points.length - 1][0], bottom)
	context.fill()
}

function fillCircle(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
) {
	context.beginPath()
	context.arc(x, y, radius, 0, TAU)
	context.fill()
}

function getHillColor(tones: Tones): Color {
	return mix(tones[3], tones[1], 0.62)
}

function getRidgeWave({
	frequency,
	seed,
	x,
}: {
	frequency: number
	seed: number
	x: number
}): number {
	const along = (x / REFERENCE_WIDTH) * frequency * 5 + seed * 1.7
	return (
		Math.sin(along) * 0.5 +
		Math.sin(along * 2.17 + seed) * 0.27 +
		Math.sin(along * 4.9 + seed * 2) * 0.12 +
		Math.sin(along * 11.3 + seed) * 0.045 +
		Math.sin(along * 27 + seed * 3) * 0.018
	)
}

function getSkyTones(progress: number): Tones {
	const next = Math.max(
		1,
		SKY.findIndex((key) => key.progress >= progress),
	)
	const from = SKY[next - 1]
	const to = SKY[next]
	const amount = clamp(
		(progress - from.progress) / (to.progress - from.progress),
	)
	return [
		mix(from.tones[0], to.tones[0], amount),
		mix(from.tones[1], to.tones[1], amount),
		mix(from.tones[2], to.tones[2], amount),
		mix(from.tones[3], to.tones[3], amount),
	]
}

function mix(from: Color, to: Color, amount: number): Color {
	return [
		from[0] + (to[0] - from[0]) * amount,
		from[1] + (to[1] - from[1]) * amount,
		from[2] + (to[2] - from[2]) * amount,
	]
}

function toColor(hex: string): Color {
	const value = Number.parseInt(hex.slice(1), 16)
	return [value >> 16, (value >> 8) & 255, value & 255]
}

function toCss([red, green, blue]: Color): string {
	return `rgb(${Math.round(red)},${Math.round(green)},${Math.round(blue)})`
}
