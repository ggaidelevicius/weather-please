import type { SceneStage } from '../scene-kit/scene'

import { drawBush } from '../scene-kit/bush'
import {
	bakeRimLitLayer,
	createLayer,
	createStars,
	createVerticalGradient,
	fillCircle,
	fillRidge,
	getHillNoise,
	lerp,
	mixColors,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

/** A light that is switched on after the town has been painted. */
export type TownLight = {
	kind: 'lamp' | 'window'
	radius: number
	x: number
	y: number
}

type House = {
	isFar: boolean
	width: number
	x: number
	/** Where it stands. */
	y: number
}

type Painter = {
	context: CanvasRenderingContext2D
	sizes: Sizes
}

/** `unit` follows the stage height; `detail` also shrinks on narrow stages. */
type Sizes = { detail: number; shore: number; unit: number }

type Storey = {
	/** The bottom of the storey. */
	base: number
	height: number
	isFar: boolean
	isGround: boolean
	width: number
	x: number
}

type TownLayout = {
	bridge: number
	/** Alternately near and far, starting with a near one. */
	homes: readonly (readonly [x: number, width: number])[]
	willows: readonly (readonly [x: number, height: number])[]
}

const COMPACT_DETAIL = 0.72

const TOWN: TownLayout = {
	bridge: 0.405,
	homes: [
		[0.055, 118],
		[0.15, 84],
		[0.665, 86],
		[0.745, 122],
		[0.845, 96],
		[0.95, 116],
	],
	willows: [
		[0.215, 88],
		[0.605, 74],
		[0.9, 70],
	],
}
const COMPACT_TOWN: TownLayout = {
	bridge: 0.45,
	homes: [
		[0.1, 110],
		[0.78, 96],
		[0.97, 104],
	],
	willows: [
		[0.24, 66],
		[0.66, 60],
	],
}

const WINDOW_DIM = { bottom: toRgb('#5e2c22'), top: toRgb('#8a4a2c') }
const WINDOW_BRIGHT = { bottom: toRgb('#b06c3c'), top: toRgb('#e0a05c') }
const STRAND_DARK = toRgb('#100d16')
const STRAND_PALE = toRgb('#40353f')

/** Paints the sky and the sleeping town, and lists the lights to switch on. */
export function* createFarBank({
	random,
	shore,
	stage,
}: {
	random: () => number
	shore: number
	stage: SceneStage
}): Generator<
	undefined,
	{ canvas: HTMLCanvasElement; lights: TownLight[] },
	undefined
> {
	const { height, isCompact, pixelRatio, unit, width } = stage
	const { canvas, context } = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	context.scale(pixelRatio, pixelRatio)
	const detail = unit * (isCompact ? COMPACT_DETAIL : 1)
	const sizes: Sizes = { detail, shore, unit }
	const painter: Painter = { context, sizes }
	const town = isCompact ? COMPACT_TOWN : TOWN
	const lights: TownLight[] = []

	paintSky({ ...painter, stage })
	yield

	yield* paintTrees({ ...painter, random, stage })
	paintHaze({ ...painter, stage })
	yield

	bakeRimLitLayer({
		color: 'rgba(168,160,196,.34)',
		context,
		offsetX: 0,
		offsetY: 1.2,
		paint: (layer) => {
			for (const [index, [x, homeWidth]] of town.homes.entries()) {
				if (index % 2 === 0) continue
				paintHouse({
					context: layer,
					house: {
						isFar: true,
						width: homeWidth * detail * 0.9,
						x: x * width,
						y: shore - 15 * detail,
					},
					lights,
					random,
					sizes,
				})
			}
		},
		stage,
	})
	yield

	bakeRimLitLayer({
		color: 'rgba(168,160,196,.36)',
		context,
		offsetX: 0,
		offsetY: 1.2,
		paint: (layer) => {
			for (const [index, [x, homeWidth]] of town.homes.entries()) {
				if (index % 2 === 1) continue
				paintHouse({
					context: layer,
					house: {
						isFar: false,
						width: homeWidth * detail,
						x: x * width,
						y: shore - 7 * unit,
					},
					lights,
					random,
					sizes,
				})
			}
		},
		stage,
	})
	yield

	for (const [x, treeHeight] of town.willows) {
		paintWillow({
			base: shore - 6 * unit,
			context,
			height: treeHeight * detail,
			random,
			x: x * width,
		})
		yield
	}

	bakeRimLitLayer({
		color: 'rgba(206,176,176,.42)',
		context,
		offsetX: 0,
		offsetY: 1.2,
		paint: (layer) =>
			paintMoonBridge({ context: layer, sizes, x: width * town.bridge }),
		stage,
	})
	yield

	paintQuay({ ...painter, random, width })
	return { canvas, lights }
}

function paintBays({
	context,
	lights,
	random,
	sizes: { detail, unit },
	storey: { base, height, isFar, isGround, width, x },
}: Painter & {
	lights: TownLight[]
	random: () => number
	storey: Storey
}) {
	const count = Math.max(2, Math.round(width / (20 * detail)))
	const bayWidth = (width * 0.9) / count
	const top = base - height * 0.8
	const windowHeight = height * (isGround ? 0.66 : 0.52)
	for (let bay = 0; bay < count; bay += 1) {
		const left = x - width * 0.45 + bay * bayWidth
		const isLit = random() > 0.58
		if (isLit) {
			const warmth = random() * 0.7
			context.fillStyle = createVerticalGradient({
				bottom: top + windowHeight,
				context,
				stops: [
					[0, toCss(mixColors(WINDOW_DIM.top, WINDOW_BRIGHT.top, warmth))],
					[
						1,
						toCss(mixColors(WINDOW_DIM.bottom, WINDOW_BRIGHT.bottom, warmth)),
					],
				],
				top,
			})
			lights.push({
				kind: 'window',
				radius: bayWidth * 1.5,
				x: left + bayWidth / 2,
				y: top + windowHeight / 2,
			})
		} else {
			context.fillStyle = 'rgba(8,6,12,.55)'
		}
		context.fillRect(left + bayWidth * 0.13, top, bayWidth * 0.74, windowHeight)

		// Lattice over the window, then the post beside it.
		context.strokeStyle = 'rgba(22,10,14,.85)'
		context.lineWidth = 0.75
		context.beginPath()
		for (let bar = 1; bar < 5; bar += 1) {
			const barX = left + bayWidth * (0.13 + 0.148 * bar)
			context.moveTo(barX, top)
			context.lineTo(barX, top + windowHeight)
		}
		for (const down of [0.22, 0.6]) {
			context.moveTo(left + bayWidth * 0.13, top + windowHeight * down)
			context.lineTo(left + bayWidth * 0.87, top + windowHeight * down)
		}
		context.stroke()
		context.fillStyle = isFar ? '#4b2425' : '#5a2622'
		context.fillRect(left - 0.8 * unit, base - height, 1.7 * detail, height)
	}
}

/** Mist between the trees and the houses, and the dark foot of the bank. */
function paintHaze({
	context,
	sizes: { shore, unit },
	stage: { width },
}: Painter & { stage: SceneStage }) {
	context.fillStyle = createVerticalGradient({
		bottom: shore,
		context,
		stops: [
			[0, 'rgba(70,34,42,0)'],
			[1, 'rgba(96,48,48,.26)'],
		],
		top: shore - 90 * unit,
	})
	context.fillRect(0, shore - 90 * unit, width, 90 * unit)
	context.fillStyle = createVerticalGradient({
		bottom: shore,
		context,
		stops: [
			[0, 'rgba(15,11,18,0)'],
			[0.5, '#130e16'],
		],
		top: shore - 20 * unit,
	})
	context.fillRect(0, shore - 20 * unit, width, 20 * unit)
}

function paintHouse({
	context,
	house: { isFar, width, x, y },
	lights,
	random,
	sizes,
}: Painter & {
	house: House
	lights: TownLight[]
	random: () => number
}) {
	const { detail } = sizes
	const storeyCount = random() > 0.45 ? 2 : 1
	const height = 25 * detail * (isFar ? 0.86 : 1)
	let base = y
	for (let index = 0; index < storeyCount; index += 1) {
		const isGround = index === 0
		const isTop = index === storeyCount - 1
		const storeyWidth = width * (isGround ? 1 : 0.8)
		const storey = { base, height, isFar, isGround, width: storeyWidth, x }

		context.fillStyle = createVerticalGradient({
			bottom: base,
			context,
			stops: [
				[0, isFar ? '#241823' : '#1b1219'],
				[1, isFar ? '#3f252b' : '#38201f'],
			],
			top: base - height,
		})
		context.fillRect(
			x - storeyWidth * 0.45,
			base - height,
			storeyWidth * 0.9,
			height + 2,
		)
		paintBays({ context, lights, random, sizes, storey })
		if (isGround && !isFar) {
			paintRail({ context, sizes, storey })
			for (const side of [-0.32, 0.32]) {
				lights.push({
					kind: 'lamp',
					radius: 5.4 * detail,
					x: x + side * storeyWidth,
					y: base - height + 5 * detail,
				})
			}
		}

		base -= height
		paintRoof({
			color: isFar ? '#211a29' : '#17121b',
			context,
			height: (isTop ? 15 : 9) * detail,
			sizes,
			width: storeyWidth,
			x,
			y: base + 3 * detail,
		})
		if (!isTop) base -= 5 * detail
	}
}

/** With its reflection, the arch closes into a circle. */
function paintMoonBridge({
	context,
	sizes: { detail, shore },
	x,
}: Painter & { x: number }) {
	const radius = 41 * detail
	const span = 118 * detail
	// `along` runs from -1 to 1 across the bridge.
	const getDeckY = (along: number) =>
		Math.min(
			shore -
				(radius + 9 * detail) * Math.cos(along * 1.12) ** 1.15 -
				3 * detail,
			shore - 6 * detail,
		)

	context.fillStyle = createVerticalGradient({
		bottom: shore,
		context,
		stops: [
			[0, '#4a3a40'],
			[1, '#1d161d'],
		],
		top: shore - radius - 14 * detail,
	})
	context.beginPath()
	context.moveTo(x - span, shore + 1)
	for (let along = -1; along <= 1.001; along += 0.04) {
		context.lineTo(x + along * span, getDeckY(along))
	}
	context.lineTo(x + span, shore + 1)
	context.lineTo(x + radius, shore + 1)
	context.arc(x, shore + 1, radius, 0, Math.PI, true)
	context.closePath()
	context.fill()

	// Joints between the stones of the arch.
	context.strokeStyle = 'rgba(12,8,14,.4)'
	context.lineWidth = 0.7
	const outerRadius = radius + 7 * detail
	for (let angle = 0; angle <= Math.PI; angle += 0.115) {
		context.beginPath()
		context.moveTo(
			x + Math.cos(angle) * radius,
			shore - Math.sin(angle) * radius,
		)
		context.lineTo(
			x + Math.cos(angle) * outerRadius,
			shore - Math.sin(angle) * outerRadius,
		)
		context.stroke()
	}

	// The posts, and the rail along them.
	context.fillStyle = '#54434a'
	for (let along = -0.96; along <= 0.961; along += 0.096) {
		context.fillRect(
			x + along * span - 0.8 * detail,
			getDeckY(along) - 7.5 * detail,
			1.7 * detail,
			8 * detail,
		)
	}
	context.strokeStyle = '#54434a'
	context.lineWidth = 1.5 * detail
	context.beginPath()
	for (let along = -0.96; along <= 0.961; along += 0.04) {
		context.lineTo(x + along * span, getDeckY(along) - 6.6 * detail)
	}
	context.stroke()
}

/** The stone edge of the canal, with joints between its blocks. */
function paintQuay({
	context,
	random,
	sizes: { shore, unit },
	width,
}: Painter & { random: () => number; width: number }) {
	context.fillStyle = createVerticalGradient({
		bottom: shore,
		context,
		stops: [
			[0, '#4a3434'],
			[1, '#17121a'],
		],
		top: shore - 8 * unit,
	})
	context.fillRect(0, shore - 7.5 * unit, width, 9 * unit)
	context.fillStyle = 'rgba(8,6,12,.5)'
	for (let x = 0; x < width; x += (9 + random() * 12) * unit) {
		context.fillRect(x, shore - 7 * unit, 0.9, 7 * unit)
	}
}

/** A rail along the front, above the water. */
function paintRail({
	context,
	sizes: { detail, unit },
	storey: { base, height, width, x },
}: Painter & { storey: Storey }) {
	const top = base - height * 0.2
	const right = x + width * 0.47
	context.fillStyle = '#4a211f'
	context.fillRect(x - width * 0.47, top, width * 0.94, 1.3 * unit)
	for (let post = x - width * 0.47; post < right; post += 4 * detail) {
		context.fillRect(post, top, 0.8, height * 0.2)
	}
}

/** Swept eaves, with rows of tiles following the curve. */
function paintRoof({
	color,
	context,
	height,
	sizes: { detail, unit },
	width,
	x,
	y,
}: Painter & {
	color: string
	height: number
	width: number
	x: number
	/** The bottom of the eaves. */
	y: number
}) {
	const eaves = width * 0.5 + 9 * detail
	const top = y - height
	context.fillStyle = createVerticalGradient({
		bottom: y,
		context,
		stops: [
			[0, toCss(mixColors(toRgb(color), [52, 50, 72], 0.5))],
			[1, color],
		],
		top,
	})
	context.beginPath()
	context.moveTo(x - width * 0.36, top)
	context.lineTo(x + width * 0.36, top)
	context.quadraticCurveTo(
		x + width * 0.44,
		y - height * 0.28,
		x + eaves,
		y - 5 * detail,
	)
	context.quadraticCurveTo(x + width * 0.46, y + unit, x + width * 0.36, y)
	context.lineTo(x - width * 0.36, y)
	context.quadraticCurveTo(
		x - width * 0.46,
		y + unit,
		x - eaves,
		y - 5 * detail,
	)
	context.quadraticCurveTo(
		x - width * 0.44,
		y - height * 0.28,
		x - width * 0.36,
		top,
	)
	context.fill()

	context.strokeStyle = 'rgba(8,6,12,.42)'
	context.lineWidth = 0.8
	const tileStep = (3.4 * detail) / (width * 0.5)
	for (let across = -1; across <= 1.001; across += tileStep) {
		context.beginPath()
		context.moveTo(x + across * width * 0.36, top)
		context.quadraticCurveTo(
			x + across * width * 0.42,
			y - height * 0.3,
			x + across * width * 0.47,
			y - 1.4 * unit,
		)
		context.stroke()
	}
	context.fillStyle = toCss(mixColors(toRgb(color), [70, 60, 78], 0.5))
	context.fillRect(
		x - width * 0.38,
		top - 2 * detail,
		width * 0.76,
		2.6 * detail,
	)
}

function paintSky({
	context,
	sizes: { detail, shore, unit },
	stage,
}: Painter & { stage: SceneStage }) {
	const { height, width } = stage
	context.fillStyle = createVerticalGradient({
		bottom: shore,
		context,
		stops: [
			[0, '#090b14'],
			[0.5, '#121322'],
			[0.8, '#2a1a2a'],
			[1, '#4d2830'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)
	for (const star of createStars({ count: 90, depth: 0.5, seed: 6 })) {
		context.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(star.phase))
		context.fillStyle = star.color
		fillCircle(context, star.x * width, star.y * height, star.radius * 0.8)
	}
	context.globalAlpha = 1
	fillRidge({
		context,
		fill: createVerticalGradient({
			bottom: shore,
			context,
			stops: [
				[0, '#1c1826'],
				[1, '#3a222c'],
			],
			top: shore - 120 * unit,
		}),
		getY: (x) => shore - 74 * detail - getHillNoise(x, 0.7, 9) * 34 * detail,
		stage,
	})
}

/** Trees behind the houses, so most of the far bank stays dark. */
function* paintTrees({
	context,
	random,
	sizes: { detail, shore, unit },
	stage: { width },
}: Painter & {
	random: () => number
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	for (let x = -20; x < width + 20; x += (16 + random() * 26) * detail) {
		// Taller towards the sides, which frames the bridge.
		const sideRise = Math.abs(x / width - 0.42) * 2
		const height = (30 + random() * 26 + sideRise * 34) * detail
		drawBush({
			context,
			dark: '#0e0b14',
			density: 3.6,
			hasTrunk: false,
			height,
			leafSize: 1.15,
			light: [0, -1],
			lit: '#2e2029',
			mid: '#18121c',
			random,
			width: height * 1.25,
			x,
			y: shore - 4 * unit,
		})
		yield
	}
}

/** A few boughs arch outwards, and the strands hang from them. */
function paintWillow({
	base,
	context,
	height,
	random,
	x,
}: {
	base: number
	context: CanvasRenderingContext2D
	height: number
	random: () => number
	x: number
}) {
	const crownX = x + height * 0.05
	const crownY = base - height * 0.46
	context.lineCap = 'round'
	context.strokeStyle = '#0b0910'
	context.lineWidth = height * 0.05
	context.beginPath()
	context.moveTo(x, base)
	context.quadraticCurveTo(
		x - height * 0.05,
		base - height * 0.25,
		crownX,
		crownY,
	)
	context.stroke()

	for (let bough = 0; bough < 13; bough += 1) {
		const spread = (bough / 12) * 2 - 1 + (random() - 0.5) * 0.12
		const tipX = x + spread * height * (0.5 + random() * 0.14)
		const tipY =
			base - height * (0.93 - spread * spread * 0.36 - random() * 0.14)
		const bendX = lerp(crownX, tipX, 0.42)
		const bendY = Math.min(crownY, tipY) - height * (0.1 + random() * 0.06)
		context.strokeStyle = '#0d0b12'
		context.lineWidth = height * 0.016
		context.beginPath()
		context.moveTo(crownX, crownY)
		context.quadraticCurveTo(bendX, bendY, tipX, tipY)
		context.stroke()

		context.lineWidth = 0.65
		for (let strand = 0; strand < 30; strand += 1) {
			const along = 0.3 + random() * 0.72
			const rest = 1 - along
			const startX =
				rest * rest * crownX + 2 * rest * along * bendX + along * along * tipX
			const startY =
				rest * rest * crownY + 2 * rest * along * bendY + along * along * tipY
			const length = Math.min(
				height * (0.2 + random() * 0.42),
				base - startY - height * (0.05 + random() * 0.12),
			)
			context.strokeStyle = toCss(
				mixColors(STRAND_DARK, STRAND_PALE, random() ** 2.4),
				0.85,
			)
			context.beginPath()
			context.moveTo(startX, startY)
			context.quadraticCurveTo(
				startX + spread * height * 0.03,
				startY + length * 0.4,
				startX + spread * height * 0.035 + (random() - 0.5) * 2,
				startY + length,
			)
			context.stroke()
		}
	}
}
