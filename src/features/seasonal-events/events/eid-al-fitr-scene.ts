import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	bakeRimLitLayer,
	clamp,
	createGlow,
	createLayer,
	createRandom,
	createStars,
	createVerticalGradient,
	drawGlow,
	drawStars,
	fillCircle,
	mixColors,
	smoothstep,
	toCss,
	toRgb,
} from '../scene-kit/drawing'
import { paintFamily } from './eid-al-fitr-family'
import { paintPalm } from './eid-al-fitr-palm'
import { paintFitrRooftops } from './eid-al-fitr-rooftops'
import {
	createBalconyLamps,
	type EidLamp,
	type MosquePlan,
	paintArcade,
	paintGroundHaze,
	paintMosque,
} from './eid-town'

type Layout = {
	family: { roofY: number; x: number }
	ground: number
	moon: { radius: number; x: number; y: number }
	mosque: { scale: number; x: number; y: number }
	palms: readonly Palm[]
	/** One reference unit for the town, which is smaller on phones. */
	size: number
}

/** `x` is a fraction of the stage. `drop` is how far below the ground it starts. */
type Palm = { drop: number; height: number; x: number }

// From just after sunset to dusk.
const SKY = [
	{ early: toRgb('#182238'), late: toRgb('#0a0e1b'), offset: 0 },
	{ early: toRgb('#2c3850'), late: toRgb('#141d34'), offset: 0.4 },
	{ early: toRgb('#625a6a'), late: toRgb('#2c3450'), offset: 0.64 },
	{ early: toRgb('#b07f66'), late: toRgb('#6d5060'), offset: 0.8 },
	{ early: toRgb('#c99a6b'), late: toRgb('#b87358'), offset: 0.88 },
]
const DUSK_SECONDS = 13
const TOWN_SEED = 47

const PALMS: readonly Palm[] = [
	{ drop: 2, height: 62, x: 0.565 },
	{ drop: 6, height: 47, x: 0.6 },
	{ drop: 4, height: 66, x: 0.858 },
	{ drop: 3, height: 50, x: 0.955 },
	{ drop: 5, height: 58, x: 0.045 },
	{ drop: 4, height: 40, x: 0.45 },
]
const COMPACT_PALMS: readonly Palm[] = [
	{ drop: 2, height: 40, x: 0.42 },
	{ drop: 3, height: 44, x: 0.96 },
]

const MOSQUE: MosquePlan = {
	arch: {
		footing: 8,
		halfWidth: 3,
		shoulder: 17,
		spacing: 9.8,
		spring: 12,
		tip: 20,
	},
	balconies: {
		flare: 6.4,
		heights: [40, 60, 76],
		lampReach: 1,
		lampRise: 2.4,
		lampSpacing: 4,
		lipHeight: 2.6,
		lipRise: 2.4,
	},
	dome: { bottom: 42, radius: 19.5 },
	drum: { halfWidth: 19.5, height: 8, top: 43 },
	finial: { ballRadius: 1.3, ballRise: 3.4, halfWidth: 0.55, height: 8 },
	gallery: { halfWidth: 24, height: 12, top: 37 },
	hall: { halfWidth: 46, hasBattlements: true, height: 70, top: 27 },
	minaret: { distance: 60, halfWidth: 3.6, height: 120, top: 74 },
	shade: {
		halfWidth: 80,
		stops: [
			[0, '#2f2734'],
			[0.4, '#1f1c29'],
			[1, '#15151f'],
		],
	},
	sideDomes: { bottom: 28, distance: 34, radius: 8.4 },
	spire: {
		bottom: 87,
		halfWidth: 3.4,
		tip: 105,
		waist: 94,
		waistHalfWidth: 1.2,
	},
	turret: { halfWidth: 2.5, height: 13, top: 88 },
}
/** A family on a rooftop finds the first crescent moon as the town lights up. */
export function* createEidAlFitrScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const layout = createLayout(stage)
	const { moon } = layout
	const stars = createStars({ count: 70, depth: 0.6, seed: 63 })
	const moonGlow = createGlow('#fff0d0', 0.8)
	const lampGlow = createGlow('#ffb765', 0.9)
	const crescent = createCrescent({ radius: moon.radius, stage })
	yield
	const { canvas: town, lamps } = yield* createTown({ layout, stage })

	return {
		draw: ({ context, time }) => {
			const dusk = smoothstep(time / DUSK_SECONDS)
			context.fillStyle = createVerticalGradient({
				bottom: stage.height,
				context,
				stops: SKY.map(({ early, late, offset }) => [
					offset,
					toCss(mixColors(early, late, dusk)),
				]),
				top: 0,
			})
			context.fillRect(0, 0, stage.width, stage.height)
			drawStars({
				alpha: clamp(dusk * 1.5 - 0.7),
				context,
				stage,
				stars,
				time,
			})

			const moonAlpha = smoothstep((time - 2) / 7)
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, moonGlow, {
				alpha: 0.26 * moonAlpha,
				radius: moon.radius * 4.4,
				x: moon.x,
				y: moon.y,
			})
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = moonAlpha
			context.drawImage(
				crescent,
				moon.x - moon.radius * 2,
				moon.y - moon.radius * 2,
				moon.radius * 4,
				moon.radius * 4,
			)
			context.globalAlpha = 1
			context.drawImage(town, 0, 0, stage.width, stage.height)
			drawLamps({ context, glow: lampGlow, lamps, time })
		},
	}
}

/** Earthshine, then the thinnest of crescents, lit from where the sun set. */
function createCrescent({
	radius,
	stage,
}: {
	radius: number
	stage: SceneStage
}) {
	return bakeLayer({
		height: radius * 4,
		paint: (context) => {
			context.translate(radius * 2, radius * 2)
			context.fillStyle = 'rgba(150,168,205,.17)'
			fillCircle(context, 0, 0, radius)
			context.rotate(0.62)
			context.fillStyle = '#fff6df'
			context.beginPath()
			context.arc(0, 0, radius, 0.05, Math.PI - 0.05)
			context.bezierCurveTo(
				-radius * 0.72,
				radius * 1.13,
				radius * 0.72,
				radius * 1.13,
				radius * Math.cos(0.05),
				radius * Math.sin(0.05),
			)
			context.fill()
		},
		stage,
		width: radius * 4,
	})
}

function createLayout({ height, isCompact, unit, width }: SceneStage): Layout {
	const size = unit * (isCompact ? 0.62 : 1)
	const ground = height * (isCompact ? 0.965 : 0.905)
	return {
		family: {
			roofY: height * (isCompact ? 0.984 : 0.942),
			x: width * (isCompact ? 0.2 : 0.135),
		},
		ground,
		moon: {
			radius: (isCompact ? 13 : 23) * unit,
			x: width * (isCompact ? 0.3 : 0.335),
			y: height * (isCompact ? 0.917 : 0.72),
		},
		mosque: { scale: 1.5 * size, x: width * 0.72, y: ground - 2 * unit },
		palms: isCompact ? COMPACT_PALMS : PALMS,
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
	const { family, ground, mosque, size } = layout
	const random = createRandom(TOWN_SEED)
	const lamps: EidLamp[] = []
	const { canvas, context } = createLayer({
		height: stage.height * stage.pixelRatio,
		width: stage.width * stage.pixelRatio,
	})
	context.scale(stage.pixelRatio, stage.pixelRatio)

	bakeRimLitLayer({
		color: 'rgba(214,150,130,.4)',
		context,
		offsetX: 0,
		offsetY: 1,
		paint: (layer) => {
			const farLamps = paintFitrRooftops({
				bottomColor: '#33293a',
				context: layer,
				ground: ground - 22 * size,
				isNear: false,
				litShare: 0.2,
				mosqueX: mosque.x,
				random,
				size,
				stage,
				topColor: '#4a3b4c',
			})
			lamps.push(
				...farLamps.filter((lamp) => !isHiddenByMosque({ lamp, layout })),
			)
		},
		stage,
	})
	paintGroundHaze({
		bottom: ground,
		color: '190,120,100',
		context,
		height: 74 * stage.unit,
		width: stage.width,
	})
	yield
	bakeRimLitLayer({
		color: 'rgba(214,142,118,.5)',
		context,
		offsetX: 1,
		offsetY: 1,
		paint: (layer) => {
			for (const palm of layout.palms) {
				paintPalm({
					color: '#1a1824',
					context: layer,
					height: palm.height * size,
					random,
					rim: '#6d4c52',
					x: palm.x * stage.width,
					y: ground + palm.drop * stage.unit,
				})
			}
		},
		stage,
	})
	yield
	lamps.push(...paintLitMosque({ context, layout, stage }))
	yield
	bakeRimLitLayer({
		color: 'rgba(176,112,104,.55)',
		context,
		offsetX: 0.6,
		offsetY: 1.1,
		paint: (layer) => {
			lamps.push(
				...paintFitrRooftops({
					bottomColor: '#0b0b13',
					context: layer,
					ground: ground + 26 * size,
					isNear: true,
					litShare: 0.2,
					mosqueX: mosque.x,
					random,
					size,
					stage,
					topColor: '#1d1a26',
				}),
			)
		},
		stage,
	})
	yield
	paintFamilyRoof({ context, layout, stage })
	yield
	// Someone small has found the moon first.
	yield* paintFamily({
		context,
		height: 90 * size,
		size,
		stage,
		x: family.x,
		y: family.roofY + 1,
	})
	return {
		canvas,
		lamps: lamps.filter((lamp) => !isHiddenByFamily({ lamp, layout })),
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
	context.globalCompositeOperation = 'lighter'
	for (const { color, isArch, litAt, size, x, y } of lamps) {
		const brightness = smoothstep((time - litAt) / 0.6)
		if (!brightness) continue
		if (isArch) {
			context.globalAlpha = 0.85 * brightness
			context.drawImage(glow, x - 5 * size, y - 15 * size, 10 * size, 34 * size)
			continue
		}
		drawGlow(context, glow, {
			alpha: 0.45 * brightness,
			radius: 8 * size,
			x,
			y,
		})
		context.globalAlpha = brightness
		context.fillStyle = color
		context.fillRect(x - 1.2 * size, y - 1.6 * size, 2.4 * size, 3.2 * size)
	}
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
}

/** Lamps are drawn last, so some would shine through the roof or the people. */
function isHiddenByFamily({ lamp, layout }: { lamp: EidLamp; layout: Layout }) {
	const { size } = layout
	const { roofY, x } = layout.family
	const isBehindRoof = lamp.x < x + 148 * size && lamp.y > roofY - 12 * size
	const isBehindPeople =
		lamp.x > x - 50 * size &&
		lamp.x < x + 58 * size &&
		lamp.y > roofY - 100 * size
	return isBehindRoof || isBehindPeople
}

function isHiddenByMosque({ lamp, layout }: { lamp: EidLamp; layout: Layout }) {
	const { scale, x } = layout.mosque
	const { hall, minaret } = MOSQUE
	const distance = Math.abs(lamp.x - x) / scale
	return (
		distance < hall.halfWidth + 2 ||
		Math.abs(distance - minaret.distance) < minaret.halfWidth + 1.5
	)
}

function paintFamilyRoof({
	context,
	layout,
	stage,
}: {
	context: CanvasRenderingContext2D
	layout: Layout
	stage: SceneStage
}) {
	const { size } = layout
	const { roofY, x } = layout.family
	bakeRimLitLayer({
		color: 'rgba(206,134,112,.5)',
		context,
		offsetX: 0,
		offsetY: 1.1,
		paint: (layer) => {
			layer.fillStyle = '#08080f'
			layer.fillRect(-5, roofY, x + 142 * size, stage.height - roofY)
			layer.fillRect(-5, roofY - 1, x + 146 * size, 5 * size)
			layer.fillRect(x + 92 * size, roofY - 9 * size, 54 * size, 10 * size)
		},
		stage,
	})
}

/** The mosque, with the last light down its western side. */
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
		color: 'rgba(236,164,128,.62)',
		context,
		offsetX: 1,
		offsetY: 1.1,
		paint: (layer) => {
			paintMosque({ context: layer, plan: MOSQUE, scale, x, y })
		},
		stage,
	})
	const arches = paintArcade({
		context,
		fill: 'rgba(6,6,12,.5)',
		plan: MOSQUE,
		scale,
		x,
		y,
	})
	const middle = (arches.length - 1) / 2
	return [
		...arches.map((archX, index) => ({
			color: '#ffd596',
			isArch: true,
			litAt: 8 + Math.abs(index - middle) * 0.3,
			size: 1.3 * size,
			x: archX,
			y: y - 9 * scale,
		})),
		...createBalconyLamps({
			color: '#ffd596',
			getLitAt: (height) => 9 + height * 0.02,
			plan: MOSQUE,
			scale,
			size: 0.45 * size,
			x,
			y,
		}),
	]
}
