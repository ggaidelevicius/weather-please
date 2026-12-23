import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeRimLitLayer,
	type ColorStop,
	createGlow,
	createHaze,
	createLayer,
	createRandom,
	createStars,
	createVerticalGradient,
	drawGlow,
	drawStars,
	fillCircle,
	lerp,
	smoothstep,
} from '../scene-kit/drawing'
import { createTenDayMoon } from './eid-al-adha-moon'
import {
	createBalconyLamps,
	type EidLamp,
	type MosquePlan,
	paintArcade,
	paintGroundHaze,
	paintMosque,
} from './eid-town'

type Bulb = { litAt: number; phase: number; x: number; y: number }

type Layout = {
	ground: number
	moon: { radius: number; x: number; y: number }
	mosque: { scale: number; x: number; y: number }
	/** One reference unit for the town, which is smaller on phones. */
	size: number
}

type Point = readonly [x: number, y: number]

const SKY: readonly ColorStop[] = [
	[0, '#0a111c'],
	[0.45, '#13202f'],
	[0.72, '#24384a'],
	[0.88, '#3f5563'],
]
const MOONLIT_EDGE = 'rgba(196,216,236,.5)'
const TOWN_SEED = 83
const BRIGHT_LAMP = '#ffe7b8'
const WARM_LAMP = '#ffc67c'

// The same mosque as at Eid al-Fitr, seen from closer.
const MOSQUE: MosquePlan = {
	arch: {
		footing: 6,
		halfWidth: 3.5,
		shoulder: 19,
		spacing: 10.6,
		spring: 13,
		tip: 22,
	},
	balconies: {
		flare: 7,
		heights: [44, 66, 84],
		lampReach: 2,
		lampRise: 3.6,
		lampSpacing: 3.1,
		lipHeight: 2.8,
		lipRise: 2.6,
	},
	dome: { bottom: 45, radius: 21 },
	drum: { halfWidth: 21, height: 8, top: 46 },
	finial: { ballRadius: 1.5, ballRise: 4, halfWidth: 0.6, height: 9 },
	gallery: { halfWidth: 26, height: 12, top: 40 },
	hall: { halfWidth: 50, hasBattlements: false, height: 80, top: 30 },
	minaret: { distance: 66, halfWidth: 4, height: 130, top: 82 },
	shade: {
		halfWidth: 90,
		stops: [
			[0, '#0e1722'],
			[0.62, '#152231'],
			[1, '#1c2d3f'],
		],
	},
	sideDomes: { bottom: 29, distance: 37, radius: 9.5 },
	spire: {
		bottom: 96,
		halfWidth: 3.8,
		tip: 116,
		waist: 104,
		waistHalfWidth: 1.4,
	},
	turret: { halfWidth: 2.8, height: 14, top: 97 },
}
/** The same town ten days into the month, under a much fuller moon. */
export function* createEidAlAdhaScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const layout = createLayout(stage)
	const stars = createStars({ count: 130, depth: 0.6, seed: 27 })
	const moonGlow = createGlow('#cfe0f2', 0.6)
	const lampGlow = createGlow('#ffb765', 0.9)
	const bulbs = createFestivalBulbs({ layout, stage })
	yield
	const cloud = createHaze()
	yield
	const moon = yield* createTenDayMoon()
	yield
	const { canvas: town, lamps } = yield* createTown({ layout, stage })

	return {
		draw: ({ context, time }) => {
			context.fillStyle = createVerticalGradient({
				bottom: stage.height,
				context,
				stops: SKY,
				top: 0,
			})
			context.fillRect(0, 0, stage.width, stage.height)
			drawStars({ alpha: 0.65, context, stage, stars, time })
			drawMoon({ context, glow: moonGlow, layout, moon })
			drawThinCloud({ cloud, context, layout, stage, time })
			context.drawImage(town, 0, 0, stage.width, stage.height)
			context.globalCompositeOperation = 'lighter'
			drawLamps({ context, glow: lampGlow, lamps, time })
			drawBulbs({ bulbs, context, glow: lampGlow, stage, time })
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = 1
		},
	}
}

/** Strings of lights: one between the minarets, and two over the rooftops. */
function createFestivalBulbs({
	layout,
	stage,
}: {
	layout: Layout
	stage: SceneStage
}): Bulb[] {
	const { ground, mosque } = layout
	const { unit, width } = stage
	const minaretDistance = MOSQUE.minaret.distance * mosque.scale
	const minaretY = mosque.y - 68 * mosque.scale
	const middle: Point = [width * 0.72, ground - 4 * unit]
	return [
		...hangBulbs({
			from: [mosque.x - minaretDistance, minaretY],
			// Arched upwards, over the dome.
			sag: -27 * mosque.scale,
			to: [mosque.x + minaretDistance, minaretY],
			unit,
		}),
		...hangBulbs({
			from: [width * 0.47, ground - 12 * unit],
			sag: 13 * unit,
			to: middle,
			unit,
		}),
		...hangBulbs({
			from: middle,
			sag: 15 * unit,
			to: [width * 0.99, ground - 16 * unit],
			unit,
		}),
	]
}

function createLayout({ height, isCompact, unit, width }: SceneStage): Layout {
	const size = unit * (isCompact ? 0.62 : 1)
	const ground = height * (isCompact ? 0.965 : 0.9)
	return {
		ground,
		moon: {
			radius: (isCompact ? 25 : 43) * unit,
			x: width * (isCompact ? 0.7 : 0.735),
			y: height * (isCompact ? 0.077 : 0.185),
		},
		mosque: {
			scale: 1.62 * size,
			x: width * (isCompact ? 0.3 : 0.255),
			y: ground - 4 * unit,
		},
		size,
	}
}

function* createTown({
	layout,
	stage,
}: {
	layout: Layout
	stage: SceneStage
}): Generator<
	undefined,
	{ canvas: HTMLCanvasElement; lamps: EidLamp[] },
	undefined
> {
	const { ground, mosque, size } = layout
	const random = createRandom(TOWN_SEED)
	const lamps: EidLamp[] = []
	const { canvas, context } = createLayer({
		height: stage.height * stage.pixelRatio,
		width: stage.width * stage.pixelRatio,
	})
	context.scale(stage.pixelRatio, stage.pixelRatio)

	bakeRimLitLayer({
		color: 'rgba(150,176,206,.32)',
		context,
		offsetX: 0,
		offsetY: 1.1,
		paint: (layer) => {
			const farLamps = paintRooftops({
				bottomColor: '#1b2837',
				context: layer,
				ground: ground - 26 * size,
				isNear: false,
				layout,
				litShare: 0.24,
				random,
				stage,
				topColor: '#26374a',
			})
			// Lamps are drawn last, so some would shine through the mosque.
			lamps.push(
				...farLamps.filter((lamp) => Math.abs(lamp.x - mosque.x) > 125 * size),
			)
		},
		stage,
	})
	paintGroundHaze({
		bottom: ground,
		color: '110,142,164',
		context,
		height: 90 * stage.unit,
		width: stage.width,
	})
	yield
	lamps.push(...paintLitMosque({ context, layout, stage }))
	yield
	bakeRimLitLayer({
		color: MOONLIT_EDGE,
		context,
		offsetX: 0,
		offsetY: 1.3,
		paint: (layer) => {
			lamps.push(
				...paintRooftops({
					bottomColor: '#090d14',
					context: layer,
					ground: ground + 24 * size,
					isNear: true,
					layout,
					litShare: 0.32,
					random,
					stage,
					topColor: '#15202d',
				}),
			)
		},
		stage,
	})
	return { canvas, lamps }
}

function drawBulbs({
	bulbs,
	context,
	glow,
	stage,
	time,
}: {
	bulbs: readonly Bulb[]
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	stage: SceneStage
	time: number
}) {
	const { unit } = stage
	for (const { litAt, phase, x, y } of bulbs) {
		const brightness =
			smoothstep((time - litAt) / 0.5) *
			(0.75 + 0.25 * Math.sin(time * 1.2 + phase))
		drawGlow(context, glow, {
			alpha: 0.55 * brightness,
			radius: 5 * unit,
			x,
			y,
		})
		context.globalAlpha = brightness
		context.fillStyle = '#ffedc4'
		fillCircle(context, x, y, 0.85 * unit)
	}
}

function drawLamps({
	context,
	glow,
	lamps,
	time,
}: {
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	lamps: readonly EidLamp[]
	time: number
}) {
	for (const { color, isArch, litAt, size, x, y } of lamps) {
		const brightness = smoothstep((time - litAt) / 0.8)
		if (!brightness) continue
		if (isArch) {
			drawGlow(context, glow, {
				alpha: 0.24 * brightness,
				radius: 14 * size,
				x,
				y,
			})
			continue
		}
		drawGlow(context, glow, {
			alpha: 0.4 * brightness,
			radius: 10 * size,
			x,
			y,
		})
		context.globalAlpha = brightness * 0.95
		context.fillStyle = color
		context.fillRect(x - 1.5 * size, y - 2.3 * size, 3 * size, 4.6 * size)
	}
}

function drawMoon({
	context,
	glow,
	layout,
	moon,
}: {
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	layout: Layout
	moon: HTMLCanvasElement
}) {
	const { radius, x, y } = layout.moon
	context.globalCompositeOperation = 'lighter'
	drawGlow(context, glow, { alpha: 0.26, radius: radius * 7, x, y })
	drawGlow(context, glow, { alpha: 0.3, radius: radius * 2.6, x, y })
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
	context.drawImage(moon, x - radius, y - radius, radius * 2, radius * 2)
}

/** A thin cloud, crossing the moon slowly. */
function drawThinCloud({
	cloud,
	context,
	layout,
	stage,
	time,
}: {
	cloud: HTMLCanvasElement
	context: CanvasRenderingContext2D
	layout: Layout
	stage: SceneStage
	time: number
}) {
	const { unit } = stage
	context.globalAlpha = 0.17
	for (let index = 0; index < 3; index += 1) {
		const width = (420 + index * 120) * unit
		const drift = Math.sin(time * 0.03 + index * 1.9) * 170 * unit
		context.drawImage(
			cloud,
			layout.moon.x - width * 0.6 + drift,
			layout.moon.y + (index - 0.6) * 17 * unit - 30 * unit,
			width,
			72 * unit,
		)
	}
	context.globalAlpha = 1
}

function hangBulbs({
	from,
	sag,
	to,
	unit,
}: {
	from: Point
	sag: number
	to: Point
	unit: number
}): Bulb[] {
	const length = Math.hypot(to[0] - from[0], to[1] - from[1])
	const count = Math.round(length / (9 * unit))
	return Array.from({ length: count + 1 }, (_, index) => {
		const along = index / count
		return {
			litAt: 1.5 + along * 2,
			phase: index * 2.1,
			x: lerp(from[0], to[0], along),
			y: lerp(from[1], to[1], along) + Math.sin(along * Math.PI) * sag,
		}
	})
}

/** The mosque, lit from inside for the evening prayer. */
function paintLitMosque({
	context,
	layout,
	stage,
}: {
	context: CanvasRenderingContext2D
	layout: Layout
	stage: SceneStage
}): EidLamp[] {
	const { mosque, size } = layout
	const { scale, x, y } = mosque
	bakeRimLitLayer({
		color: MOONLIT_EDGE,
		context,
		offsetX: -1.1,
		offsetY: 1.2,
		paint: (layer) => {
			paintMosque({ context: layer, plan: MOSQUE, scale, x, y })
		},
		stage,
	})
	const arches = paintArcade({
		context,
		fill: createVerticalGradient({
			bottom: y,
			context,
			stops: [
				[0, '#b8743c'],
				[1, '#e9b872'],
			],
			top: y - 22 * scale,
		}),
		plan: MOSQUE,
		scale,
		x,
		y,
	})
	// Windows under the dome.
	context.fillStyle = '#f0b468'
	for (let index = -3; index <= 3; index += 1) {
		context.fillRect(
			x + index * 6 * scale - 0.9 * scale,
			y - 44.5 * scale,
			1.8 * scale,
			4.2 * scale,
		)
	}
	return [
		...arches.map((archX) => ({
			color: WARM_LAMP,
			isArch: true,
			litAt: 0,
			size: 2.6 * size,
			x: archX,
			y: y - 10 * scale,
		})),
		...createBalconyLamps({
			color: WARM_LAMP,
			getLitAt: (height) => 0.4 + height * 0.012,
			plan: MOSQUE,
			scale,
			size: 0.5 * size,
			x,
			y,
		}),
	]
}

/** Flat roofs with domes and stairheads. Returns the lamps in the windows. */
function paintRooftops({
	bottomColor,
	context,
	ground,
	isNear,
	layout,
	litShare,
	random,
	stage,
	topColor,
}: {
	bottomColor: string
	context: CanvasRenderingContext2D
	ground: number
	/** The near row stays low and bare in front of the mosque. */
	isNear: boolean
	layout: Layout
	/** The share of windows with a lamp in them. */
	litShare: number
	random: () => number
	stage: SceneStage
	topColor: string
}): EidLamp[] {
	const lamps: EidLamp[] = []
	const distanceScale = isNear ? 1 : 0.62
	const scale = distanceScale * layout.size
	let x = -30
	while (x < stage.width + 20) {
		const width = (46 + random() * 74) * scale
		const isBelowMosque =
			isNear && Math.abs(x + width / 2 - layout.mosque.x) < 150 * layout.size
		const height =
			(isBelowMosque ? 4 + random() * 5 : 12 + random() * 34) * scale
		const y = ground - height
		context.fillStyle = createVerticalGradient({
			bottom: ground + 40 * stage.unit,
			context,
			stops: [
				[0, topColor],
				[1, bottomColor],
			],
			top: y,
		})
		context.fillRect(x, y, width + 1, stage.height - y)
		context.fillRect(x - 1, y - 3 * scale, width + 3, 4 * scale)

		const feature = isBelowMosque ? 0 : random()
		if (feature > 0.72) {
			context.beginPath()
			context.arc(
				x + width * 0.5,
				y - 2 * distanceScale * stage.unit,
				11 * scale,
				Math.PI,
				0,
			)
			context.fill()
		} else if (feature > 0.42) {
			context.fillRect(
				x + width * 0.16,
				y - 13 * scale,
				width * 0.34,
				14 * scale,
			)
		}

		const windowCount = Math.floor(width / (15 * scale))
		for (let index = 0; index < windowCount; index += 1) {
			if (random() >= litShare) continue
			const windowY = y + (12 + Math.floor(random() * 2) * 13) * scale
			const litAt = 1 + random() * 6
			const color = random() > 0.7 ? BRIGHT_LAMP : WARM_LAMP
			lamps.push({
				color,
				isArch: false,
				litAt,
				size: scale,
				x: x + ((index + 0.5) * width) / windowCount,
				y: windowY,
			})
		}
		x += width
	}
	return lamps
}
