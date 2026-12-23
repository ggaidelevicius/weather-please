import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import { drawBush } from '../scene-kit/bush'
import {
	bakeLayer,
	type Color,
	createGlow,
	createHaze,
	createLayer,
	createRandom,
	createStars,
	createVerticalGradient,
	drawGlow,
	drawStars,
	lerp,
	mixColors,
	smoothstep,
	TAU,
	toCss,
	toHex,
	toRgb,
} from '../scene-kit/drawing'

type Building = {
	color: Color
	context: CanvasRenderingContext2D
	/** From 0 in the distance to 1 up close. */
	depth: number
	left: number
	random: () => number
	/** Index of its row, counted from the back. */
	row: number
	/** Stage units per unit of drawing at this depth. */
	scale: number
	top: number
	width: number
}

type City = {
	canvas: HTMLCanvasElement
	lampSpots: LampSpot[]
	wires: Wire[]
}

/** A clay lamp on the near wall. */
type Diya = { lightsAt: number; phase: number; x: number }

/** A small lamp on a distant roof or windowsill. */
type Lamp = LampSpot & { lightsAt: number; phase: number }

type LampSpot = { row: number; size: number; x: number; y: number }

type Point = { x: number; y: number }

type RoofRow = {
	/** Where the row stands, as a share of the stage's height. */
	base: number
	depth: number
	/** The most that one roof rises above the lowest. */
	rise: number
}

/** A string of colored bulbs between two roofs. */
type Wire = { depth: number; from: Point; to: Point }

// Back to front.
const ROWS: readonly RoofRow[] = [
	{ base: 0.735, depth: 0.5, rise: 34 },
	{ base: 0.79, depth: 0.72, rise: 48 },
	{ base: 0.862, depth: 1, rise: 66 },
]
const COMPACT_ROWS: readonly RoofRow[] = [
	{ base: 0.895, depth: 0.5, rise: 26 },
	{ base: 0.925, depth: 0.7, rise: 34 },
]

const SHADOW = toRgb('#07060c')
const FAR_WALL = toRgb('#38243a')
const NEAR_WALL = toRgb('#120e1a')
const WIRE_COLORS = ['#ffd08a', '#ff8f7a', '#9fe0c0']

const FLAME_LAYERS = [
	{ color: 'rgba(255,150,60,.85)', size: 1 },
	{ color: '#ffd382', size: 0.78 },
	{ color: '#fff6dc', size: 0.5 },
]

/** Diwali: lamps are lit across the rooftops on the darkest night of the month. */
export function* createDiwaliScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, unit, width } = stage
	const random = createRandom(51)
	const stars = createStars({ count: 210, depth: 0.6, seed: 41 })
	const warmGlow = createGlow('#ffb765', 0.9)
	const flameGlow = createGlow('#ffd9a0', 1.6)
	const haze = createHaze()
	yield

	const { canvas: city, lampSpots, wires } = yield* paintCity({ haze, stage })
	const lamps = lampSpots.map((spot): Lamp => {
		// The nearest roofs light first, and the light spreads from the middle.
		const lightsAt =
			spot.row * -1.6 +
			3.4 +
			random() * 3.4 +
			Math.abs(spot.x / width - 0.42) * 3.4
		return { ...spot, lightsAt, phase: random() * TAU }
	})
	yield

	const wallY = height * (isCompact ? 0.985 : 0.955)
	const wall = bakeLayer({
		paint: (context) => paintNearWall({ context, stage, wallY }),
		stage,
	})
	const diyas = createDiyas({ random, stage })

	const drawWires = (context: CanvasRenderingContext2D, time: number) => {
		const brightness = smoothstep((time - 6) / 2)
		for (const { depth, from, to } of wires) {
			for (let bulb = 0; bulb <= 9; bulb += 1) {
				const along = bulb / 9
				const x = lerp(from.x, to.x, along)
				const y =
					lerp(from.y, to.y, along) -
					7 * depth * unit +
					Math.sin(along * Math.PI) * 9 * depth * unit
				context.globalAlpha =
					brightness * (0.6 + 0.4 * Math.sin(time * 1.6 + bulb * 1.9 + x))
				context.fillStyle = WIRE_COLORS[bulb % WIRE_COLORS.length]
				context.fillRect(x - 0.8, y - 0.8, 1.7, 1.7)
			}
		}
	}

	const drawLamps = (context: CanvasRenderingContext2D, time: number) => {
		for (const { lightsAt, phase, size, x, y } of lamps) {
			const brightness = smoothstep((time - lightsAt) / 0.35)
			if (brightness <= 0) continue
			const flicker =
				0.86 +
				0.14 * Math.sin(time * 6.3 + phase) * Math.sin(time * 2.7 + phase * 3)
			const scale = size * unit
			drawGlow(context, warmGlow, {
				alpha: 0.62 * brightness * flicker,
				radius: 10.5 * scale,
				x,
				y,
			})
			context.globalAlpha = brightness
			context.fillStyle = '#ffe6b4'
			context.fillRect(
				x - 0.9 * scale,
				y - 2.6 * scale * flicker,
				1.8 * scale,
				2.8 * scale * flicker,
			)
		}
	}

	const drawDiya = (
		context: CanvasRenderingContext2D,
		{ lightsAt, phase, x }: Diya,
		time: number,
	) => {
		const brightness = smoothstep((time - lightsAt) / 0.5)
		const flicker =
			0.92 + 0.08 * Math.sin(time * 6 + phase) * Math.sin(time * 2.3 + phase)
		const y = wallY - 1
		const scale = unit * 1.05
		const wick = { x: x + 13 * scale, y: y - 11 * scale }

		context.globalCompositeOperation = 'lighter'
		drawGlow(context, warmGlow, {
			alpha: 0.4 * brightness * flicker,
			radius: 96 * scale,
			x,
			y: y - 20 * scale,
		})
		// Light on the top of the wall.
		context.globalAlpha = 0.28 * brightness * flicker
		context.drawImage(
			warmGlow,
			x - 60 * scale,
			y - 5 * scale,
			120 * scale,
			24 * scale,
		)
		context.globalCompositeOperation = 'source-over'
		context.globalAlpha = 1
		drawClayBowl({ brightness, context, scale, x, y })

		if (brightness <= 0) return
		context.globalAlpha = brightness
		drawFlame({
			...wick,
			context,
			height: 21 * scale * brightness,
			phase,
			time,
		})
		context.globalCompositeOperation = 'lighter'
		drawGlow(context, flameGlow, {
			alpha: 0.6 * brightness * flicker,
			radius: 17 * scale,
			x: wick.x,
			y: y - 19 * scale,
		})
		context.globalCompositeOperation = 'source-over'
	}

	return {
		draw: ({ context, time }) => {
			context.drawImage(city, 0, 0, width, height)
			const cityLight = smoothstep((time - 1) / 9)
			// The stars fade a little as the city brightens.
			drawStars({
				alpha: 0.85 - 0.3 * cityLight,
				context,
				stage,
				stars,
				time,
			})

			context.globalCompositeOperation = 'lighter'
			context.globalAlpha = cityLight * 0.34
			context.drawImage(
				warmGlow,
				-width * 0.1,
				height * 0.52,
				width * 1.2,
				height * 0.62,
			)
			drawWires(context, time)
			drawLamps(context, time)
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = 1

			context.drawImage(wall, 0, 0, width, height)
			for (const diya of diyas) drawDiya(context, diya, time)
			context.globalAlpha = 1
		},
	}
}

function createDiyas({
	random,
	stage: { isCompact, width },
}: {
	random: () => number
	stage: SceneStage
}): Diya[] {
	const count = isCompact ? 5 : Math.round(width / 118)
	return Array.from({ length: count }, (_, index) => {
		const x = ((index + 0.5 + (random() - 0.5) * 0.16) / count) * width
		return { lightsAt: index * 0.42 + 0.3, phase: random() * TAU, x }
	})
}

function drawClayBowl({
	brightness,
	context,
	scale,
	x,
	y,
}: {
	brightness: number
	context: CanvasRenderingContext2D
	scale: number
	x: number
	y: number
}) {
	context.fillStyle = createVerticalGradient({
		bottom: y + 3 * scale,
		context,
		stops: [
			[0, '#c46a3c'],
			[0.35, '#8a3f28'],
			[1, '#3a1a18'],
		],
		top: y - 11 * scale,
	})
	context.beginPath()
	context.moveTo(x - 20 * scale, y - 11 * scale)
	context.quadraticCurveTo(x - 15 * scale, y + 3 * scale, x, y + 3 * scale)
	context.quadraticCurveTo(
		x + 15 * scale,
		y + 3 * scale,
		x + 24 * scale,
		y - 12 * scale,
	)
	context.quadraticCurveTo(x, y - 6 * scale, x - 20 * scale, y - 11 * scale)
	context.fill()

	// The oil glows once the wick is lit.
	context.fillStyle = toCss(
		mixColors(toRgb('#5a2a20'), toRgb('#ffcf86'), brightness * 0.85),
	)
	context.beginPath()
	context.ellipse(
		x + scale,
		y - 10.6 * scale,
		20 * scale,
		3 * scale,
		-0.02,
		0,
		TAU,
	)
	context.fill()
}

function drawFlame({
	context,
	height,
	phase,
	time,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	height: number
	phase: number
	time: number
	x: number
	y: number
}) {
	const flicker =
		1 +
		0.06 * Math.sin(time * 9 + phase) +
		0.05 * Math.sin(time * 14.3 + phase * 2)
	const sway = Math.sin(time * 2.1 + phase) * height * 0.05
	const width = height * 0.24
	context.save()
	context.translate(x, y)
	for (const { color, size } of FLAME_LAYERS) {
		const tipY = -height * flicker * size
		const shoulderX = width * size * 0.7
		const shoulderY = -height * 0.55 * size
		context.fillStyle = color
		context.beginPath()
		context.moveTo(sway, tipY)
		context.bezierCurveTo(
			shoulderX + sway * 0.6,
			shoulderY,
			width * size,
			-height * 0.12,
			0,
			0,
		)
		context.bezierCurveTo(
			-width * size,
			-height * 0.12,
			-shoulderX + sway * 0.6,
			shoulderY,
			sway,
			tipY,
		)
		context.fill()
	}
	context.restore()
}

function* paintCity({
	haze,
	stage,
}: {
	haze: HTMLCanvasElement
	stage: SceneStage
}): Generator<undefined, City, undefined> {
	const { height, isCompact, pixelRatio, unit, width } = stage
	const rows = isCompact ? COMPACT_ROWS : ROWS
	const random = createRandom(71)
	const { canvas, context } = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	context.scale(pixelRatio, pixelRatio)
	const lampSpots: LampSpot[] = []
	const wires: Wire[] = []

	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#090a13'],
			[0.45, '#111021'],
			[0.7, '#2b1a30'],
			[0.84, '#5c3036'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)

	for (const [row, { base, depth, rise }] of rows.entries()) {
		const color = mixColors(
			FAR_WALL,
			NEAR_WALL,
			(row + (isCompact ? 0.6 : 0)) / rows.length + 0.1,
		)
		const scale = depth * unit
		let left = -30 - random() * 40
		let wireStart: null | Point = null
		while (left < width + 40) {
			const buildingWidth = (54 + random() * 92) * scale
			const buildingHeight = (14 + random() * rise) * scale + 12 * unit
			const top = height * base - buildingHeight
			const building: Building = {
				color,
				context,
				depth,
				left,
				random,
				row,
				scale,
				top,
				width: buildingWidth,
			}
			paintFacade({ base, building, stage })
			lampSpots.push(
				...paintRooftop(building),
				...placeParapetLamps(building),
				...paintWindows(building),
			)
			if (wireStart && random() > 0.62) {
				const to = { x: left + buildingWidth * 0.7, y: top - 3 }
				wires.push({ depth, from: wireStart, to })
			}
			wireStart = { x: left + buildingWidth * 0.3, y: top - 3 }
			const alley = random() > 0.8 ? 7 * scale : 0
			left += buildingWidth + alley
			yield
		}

		context.globalAlpha = 0.16
		context.drawImage(
			haze,
			-width * 0.1,
			height * base - 70 * unit,
			width * 1.2,
			120 * unit,
		)
		context.globalAlpha = 1

		const nextRow = rows.at(row + 1)
		if (nextRow) {
			yield* paintCourtyardTrees({ color, context, nextRow, random, stage })
		}
	}
	return { canvas, lampSpots, wires }
}

/** Neem and mango trees in the courtyards, lit a little from below. */
function* paintCourtyardTrees({
	color,
	context,
	nextRow,
	random,
	stage: { height, unit, width },
}: {
	color: Color
	context: CanvasRenderingContext2D
	/** The row of buildings that will stand in front of the trees. */
	nextRow: RoofRow
	random: () => number
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const dark = mixColors(color, SHADOW, 0.45)
	const mid = mixColors(dark, toRgb('#6a4438'), 0.4)
	const count = Math.round((width / unit) * 0.011)
	for (let index = 0; index < count; index += 1) {
		const size = (30 + random() * 30) * nextRow.depth * unit
		const x = random() * width
		const y =
			height * nextRow.base - (30 + random() * 34) * nextRow.depth * unit
		drawBush({
			context,
			dark: toHex(dark),
			density: 3.4,
			hasTrunk: false,
			height: size,
			leafSize: 0.8 * unit ** 0.5,
			light: [0, 0.9],
			lit: '#b87347',
			mid: toHex(mid),
			random,
			width: size * (1.2 + random() * 0.5),
			x,
			y,
		})
		yield
	}
}

function paintDome({ context, depth, left, row, scale, top, width }: Building) {
	const centerX = left + width * 0.5
	const radius = 12 * scale
	const drumTop = top - 9 * scale
	context.fillRect(centerX - radius, drumTop, radius * 2, 10 * scale)
	context.beginPath()
	context.moveTo(centerX - radius, drumTop)
	context.bezierCurveTo(
		centerX - radius * 1.2,
		drumTop - radius * 1.1,
		centerX - radius * 0.25,
		drumTop - radius * 1.3,
		centerX,
		drumTop - radius * 2,
	)
	context.bezierCurveTo(
		centerX + radius * 0.25,
		drumTop - radius * 1.3,
		centerX + radius * 1.2,
		drumTop - radius * 1.1,
		centerX + radius,
		drumTop,
	)
	context.fill()

	const lampSpots: LampSpot[] = []
	for (let across = -1; across <= 1.01; across += 0.4) {
		lampSpots.push({
			row,
			size: depth * 0.75,
			x: centerX + across * radius,
			y: drumTop - 1,
		})
	}
	return lampSpots
}

function paintFacade({
	base,
	building: { color, context, left, top, width },
	stage: { height, unit },
}: {
	base: number
	building: Building
	stage: SceneStage
}) {
	context.fillStyle = createVerticalGradient({
		bottom: height * base + 60 * unit,
		context,
		stops: [
			[0, toCss(mixColors(color, toRgb('#8a4a3c'), 0.16))],
			[0.35, toCss(color)],
			[1, toCss(mixColors(color, SHADOW, 0.6))],
		],
		top,
	})
	context.fillRect(left, top, width + 1, height - top)
}

function paintNearWall({
	context,
	stage: { height, width },
	wallY,
}: {
	context: CanvasRenderingContext2D
	stage: SceneStage
	wallY: number
}) {
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#3a2025'],
			[0.12, '#1d131b'],
			[1, '#0c0a11'],
		],
		top: wallY,
	})
	context.fillRect(0, wallY, width, height - wallY)
	context.fillStyle = 'rgba(255,170,100,.3)'
	context.fillRect(0, wallY, width, 1)
}

function paintRoofRoom({
	context,
	depth,
	left,
	row,
	scale,
	top,
	width,
}: Building): LampSpot[] {
	const roomLeft = left + width * 0.12
	const roomWidth = width * 0.36
	const roomTop = top - 17 * scale
	context.fillRect(roomLeft, roomTop, roomWidth, 17 * scale + 1)

	const lampSpots: LampSpot[] = []
	for (let across = 0; across <= roomWidth; across += 7 * scale) {
		lampSpots.push({
			row,
			size: depth * 0.8,
			x: roomLeft + across,
			y: roomTop - 1,
		})
	}
	return lampSpots
}

/** Some roofs have a room, a water tank, or a small dome. */
function paintRooftop(building: Building): LampSpot[] {
	const { color, context, random } = building
	const kind = random()
	context.fillStyle = toCss(mixColors(color, SHADOW, 0.18))
	if (kind < 0.34) return paintRoofRoom(building)
	if (kind < 0.46) {
		paintWaterTank(building)
		return []
	}
	return kind < 0.58 ? paintDome(building) : []
}

function paintWaterTank({ context, left, scale, top, width }: Building) {
	const tankLeft = left + width * 0.62
	const legTop = top - 6 * scale
	context.fillRect(tankLeft, top - 15 * scale, 13 * scale, 10 * scale)
	context.fillRect(tankLeft + 2, legTop, 1.5, 7 * scale)
	context.fillRect(tankLeft + 10 * scale, legTop, 1.5, 7 * scale)
}

/** Paints arched windows, and returns the lamps on some of the lit sills. */
function paintWindows({
	context,
	depth,
	left,
	random,
	row,
	scale,
	top,
	width,
}: Building): LampSpot[] {
	const lampSpots: LampSpot[] = []
	const windowWidth = 7.5 * scale
	const end = left + width - windowWidth - 4
	for (let x = left + 9 * scale; x < end; x += 17 * scale) {
		if (random() < 0.28) continue
		const y = top + (12 + Math.floor(random() * 2) * 17) * scale
		const isLit = random() > 0.42
		context.fillStyle = isLit ? pickWindowColor(random) : 'rgba(6,5,11,.6)'
		context.beginPath()
		context.moveTo(x, y + 11 * scale)
		context.lineTo(x, y + 3 * scale)
		context.quadraticCurveTo(
			x + windowWidth * 0.1,
			y,
			x + windowWidth / 2,
			y - 1.5 * scale,
		)
		context.quadraticCurveTo(
			x + windowWidth * 0.9,
			y,
			x + windowWidth,
			y + 3 * scale,
		)
		context.lineTo(x + windowWidth, y + 11 * scale)
		context.fill()
		if (isLit && random() > 0.6) {
			lampSpots.push({
				row,
				size: depth * 0.8,
				x: x + windowWidth / 2,
				y: y + 11.5 * scale,
			})
		}
	}
	return lampSpots
}

function pickWindowColor(random: () => number): string {
	const color = mixColors(toRgb('#ffbe6e'), toRgb('#d9693f'), random())
	return toCss(color, 0.72 + random() * 0.2)
}

function placeParapetLamps({
	depth,
	left,
	random,
	row,
	scale,
	top,
	width,
}: Building): LampSpot[] {
	const gap = (8.5 + random() * 3) * scale
	const gapCount = Math.floor((width - 4) / gap)
	return Array.from({ length: gapCount + 1 }, (_, index) => ({
		row,
		size: depth,
		x: left + 3 + (index * (width - 6)) / gapCount,
		y: top - 1,
	}))
}
