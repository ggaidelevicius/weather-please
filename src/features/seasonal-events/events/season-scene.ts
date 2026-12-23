import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	clamp,
	createGlow,
	createHaze,
	createRandom,
	createStars,
	createVerticalGradient,
	drawGlow,
	drawStars,
	fillCircle,
	lerp,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'
import { createSeasonGround, createSeasonLand } from './season-land'
import { createSeasonLayer } from './season-layer'
import { createFallingLeaves } from './season-leaves'
import { type Season, SEASON_LOOKS, type SeasonLook } from './season-looks'
import { createPuddles, createRain, paintRainClouds } from './season-rain'
import { createSeasonTree, type SeasonTreePlacement } from './season-tree'

export type { Season } from './season-looks'

type Drawing = {
	context: CanvasRenderingContext2D
	stage: SceneStage
	time: number
}

type DrawLayer = (params: {
	context: CanvasRenderingContext2D
	time: number
}) => void

type LayerSetup = Generator<undefined, DrawLayer, undefined>

const FIREFLY_COUNT = 26
const GOOSE_COUNT = 13
const TRAIL_STAR_COUNT = 9000
const TRAIL_STARS_PER_SLICE = 300

/** One tree on one hill, through the year. */
export function* createSeasonScene({
	season,
	stage,
}: {
	season: Season
	stage: SceneStage
}): SceneSetup {
	const look = SEASON_LOOKS[season]
	const { height, isCompact, unit, width } = stage
	const isRainy = season === 'rainy-winter'
	const treeX = width * (isCompact ? 0.68 : 0.868)
	const ground = createSeasonGround({ stage, treeX })
	const tree: SeasonTreePlacement = {
		size: isCompact ? 160 : 292 * unit,
		x: treeX,
		y: ground.getY(treeX) + 3,
	}
	const puddles = isRainy ? createPuddles(stage) : []

	const sky = yield* createSky({ look, season, stage })
	const stars = createStars({ count: 120, depth: 0.6, seed: 8 })
	const drawStarTrail =
		season === 'winter' ? yield* createStarTrail({ stage, treeX }) : null
	const drawSun = season === 'summer' ? createLowSun({ look, stage }) : null
	const land = yield* createSeasonLand({ ground, look, puddles, stage, tree })
	const drawHaze =
		season === 'autumn' || season === 'spring'
			? yield* createGroundHaze(stage)
			: null
	const swayingTree = yield* createSeasonTree({ look, placement: tree, stage })
	const fallingLeaves = look.leaves
		? createFallingLeaves({
				colors: look.leaves.colors,
				count: look.fallingLeafCount,
				getGroundY: ground.getY,
				tree,
				unit,
			})
		: null
	const drawFireflies = season === 'summer' ? createFireflies(stage) : null
	const drawRain = isRainy ? yield* createRain({ puddles, stage, tree }) : null
	const lanternX = tree.x - tree.size * 0.13
	const drawLantern = look.hasLantern
		? createLantern({ unit, x: lanternX, y: ground.getY(lanternX) + 1 })
		: null

	return {
		draw: ({ context, time }) => {
			context.drawImage(sky, 0, 0, width, height)
			drawStars({ alpha: look.starAlpha, context, stage, stars, time })
			drawStarTrail?.({ context, time })
			drawSun?.({ context, time })
			context.globalAlpha = 1
			if (season === 'autumn') drawGeese({ context, stage, time })
			context.drawImage(land, 0, 0, width, height)
			drawHaze?.({ context, time })
			swayingTree.draw({ context, time })
			fallingLeaves?.draw(context)
			drawFireflies?.({ context, time })
			drawRain?.({ context, time })
			drawLantern?.({ context, time })
			context.globalAlpha = 1
		},
		step: ({ delta }) => fallingLeaves?.step(delta),
	}
}

function createFireflies({ height, unit, width }: SceneStage): DrawLayer {
	const glow = createGlow('#ffe58a', 1.1)
	const random = createRandom(9)
	const fireflies = Array.from({ length: FIREFLY_COUNT }, () => {
		const x = random() * width
		const altitude = random() ** 1.3 * 120 * unit
		const phase = random() * TAU
		const pace = 0.3 + random() * 0.6
		const radius = 5 + random() * 6
		return { altitude, pace, phase, radius, x }
	})
	return ({ context, time }) => {
		context.globalCompositeOperation = 'lighter'
		for (const { altitude, pace, phase, radius, x } of fireflies) {
			drawGlow(context, glow, {
				alpha: clamp(Math.sin(time * pace + phase) * 2.2 - 0.6),
				radius,
				x: x + Math.sin(time * 0.3 + phase) * 22,
				y: height - 26 * unit - altitude + Math.cos(time * 0.4 + phase) * 9,
			})
		}
		context.globalCompositeOperation = 'source-over'
	}
}

function* createGroundHaze(stage: SceneStage): LayerSetup {
	const { height, unit, width } = stage
	const haze = createHaze()
	const hazeWidth = 620 * unit
	yield
	return ({ context, time }) => {
		context.globalAlpha = 0.1
		for (let index = 0; index < 4; index += 1) {
			context.drawImage(
				haze,
				((index * 0.31 + time * 0.003) % 1.4) * width - hazeWidth * 0.6,
				height * 0.86 - 60 * unit + index * 9,
				hazeWidth,
				110 * unit,
			)
		}
		context.globalAlpha = 1
	}
}

/** One lantern, left out until the light comes back. */
function createLantern({
	unit,
	x,
	y,
}: {
	unit: number
	x: number
	y: number
}): DrawLayer {
	const glow = createGlow('#ffb765', 0.9)
	return ({ context, time }) => {
		const flicker = 0.92 + 0.08 * Math.sin(time * 7) * Math.sin(time * 3.1)
		context.globalCompositeOperation = 'lighter'
		drawGlow(context, glow, {
			alpha: 0.42 * flicker,
			radius: 120 * unit,
			x,
			y: y - 6,
		})
		drawGlow(context, glow, {
			alpha: 0.7 * flicker,
			radius: 34 * unit,
			x,
			y: y - 6,
		})
		context.globalCompositeOperation = 'source-over'
		context.globalAlpha = 1
		context.fillStyle = '#0b0d14'
		context.fillRect(x - 4.5 * unit, y - 13 * unit, 9 * unit, 13 * unit)
		context.fillStyle = '#ffe0a4'
		context.fillRect(x - 3 * unit, y - 11 * unit, 6 * unit, 9 * unit)
		context.strokeStyle = '#0b0d14'
		context.lineWidth = 1
		context.beginPath()
		context.arc(x, y - 14 * unit, 3.4 * unit, Math.PI, 0)
		context.stroke()
	}
}

/** The sun runs along the horizon and never quite goes under. */
function createLowSun({
	look,
	stage,
}: {
	look: SeasonLook
	stage: SceneStage
}): DrawLayer {
	const { height, isCompact, unit, width } = stage
	const sunGlow = createGlow(look.sun.color, 0.8)
	const sunCore = createGlow('#fff1d2', 2.2)
	return ({ context, time }) => {
		const progress = (time * 0.012 + 0.1) % 1
		const x = width * lerp(0.08, 0.62, progress)
		const y =
			height * (isCompact ? 0.89 : 0.795) +
			Math.sin(progress * Math.PI) * 14 * unit
		const alpha = smoothstep(progress * 12) * smoothstep((1 - progress) * 12)
		context.globalCompositeOperation = 'lighter'
		drawGlow(context, sunGlow, {
			alpha: 0.55 * lerp(0.6, 1, alpha),
			radius: height * 0.62,
			x,
			y,
		})
		drawGlow(context, sunGlow, { alpha: 0.6 * alpha, radius: 120 * unit, x, y })
		drawGlow(context, sunCore, { alpha, radius: 34 * unit, x, y })
		context.globalCompositeOperation = 'source-over'
	}
}

function* createSky({
	look,
	season,
	stage,
}: {
	look: SeasonLook
	season: Season
	stage: SceneStage
}): Generator<undefined, HTMLCanvasElement, undefined> {
	const { height, width } = stage
	const { canvas, context } = createSeasonLayer(stage)
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: look.sky,
		top: 0,
	})
	context.fillRect(0, 0, width, height)
	// In summer the sun moves, so it is drawn with each frame instead.
	if (season !== 'summer') {
		context.globalCompositeOperation = 'lighter'
		drawGlow(context, createGlow(look.sun.color, 0.8), {
			alpha: look.sun.alpha,
			radius: height * 0.75,
			x: width * look.sun.x,
			y: height * look.sun.y,
		})
		context.globalCompositeOperation = 'source-over'
		context.globalAlpha = 1
	}
	yield
	if (season === 'rainy-winter') yield* paintRainClouds({ context, stage })
	return canvas
}

/** Winter stars, turning slowly around a point above the tree. */
function* createStarTrail({
	stage,
	treeX,
}: {
	stage: SceneStage
	treeX: number
}): LayerSetup {
	const { height, isCompact, width } = stage
	const radius = Math.hypot(width, height)
	const { canvas, context: trail } = createSeasonLayer({
		height: radius * 2,
		pixelRatio: Math.min(1, stage.pixelRatio),
		width: radius * 2,
	})
	const starGlow = createGlow('#dfe8ff', 1.4)
	const random = createRandom(14)
	trail.translate(radius, radius)
	for (let index = 0; index < TRAIL_STAR_COUNT; index += 1) {
		if (index % TRAIL_STARS_PER_SLICE === 0) yield
		const distance = Math.sqrt(random()) * radius
		const angle = random() * TAU
		const brightness = random() ** 5
		const color = random() > 0.75 ? '255,226,198' : '214,226,255'
		const x = Math.cos(angle) * distance
		const y = Math.sin(angle) * distance
		trail.fillStyle = `rgba(${color},${0.16 + brightness * 0.8})`
		fillCircle(trail, x, y, 0.35 + brightness * 0.85)
		if (brightness > 0.72) {
			drawGlow(trail, starGlow, {
				alpha: 0.3,
				radius: 3 + brightness * 3,
				x,
				y,
			})
			trail.globalAlpha = 1
		}
	}
	yield

	return ({ context, time }) => {
		context.save()
		context.translate(treeX, height * (isCompact ? 0.08 : 0.235))
		context.rotate(-time * 0.0012)
		context.globalAlpha = 0.85
		context.drawImage(canvas, -radius, -radius, radius * 2, radius * 2)
		context.restore()
		// Stars fade out in the thicker air near the horizon.
		context.fillStyle = createVerticalGradient({
			bottom: height * 0.88,
			context,
			stops: [
				[0, 'rgba(40,60,90,0)'],
				[1, 'rgba(58,80,110,.75)'],
			],
			top: height * 0.55,
		})
		context.fillRect(0, height * 0.55, width, height * 0.45)
	}
}

/** A skein of geese crossing in a loose V, each beating just after the last. */
function drawGeese({ context, stage, time }: Drawing) {
	const { height, isCompact, unit, width } = stage
	const progress = ((time + 6) * 0.018) % 1.5
	const leaderX = lerp(width + 40, -260, progress / 1.2)
	const leaderY = height * (isCompact ? 0.07 : 0.2) + progress * 24
	context.strokeStyle = 'rgba(13,11,14,.9)'
	context.lineCap = 'round'
	for (let index = 0; index < GOOSE_COUNT; index += 1) {
		const side = index % 2 ? 1 : -1
		const rank = Math.ceil(index / 2)
		const x = leaderX + rank * 19 * unit + Math.sin(time * 0.5 + index) * 2
		const y = leaderY + side * rank * 8 * unit + (side < 0 ? rank * 1.5 : 0)
		const flap = Math.sin(time * 5.2 - rank * 0.7 + (side > 0 ? 0.3 : 0))
		// Wings.
		context.lineWidth = 1.5 * unit
		context.beginPath()
		context.moveTo(x - unit, y - 6 * flap * unit)
		context.quadraticCurveTo(x + 1, y - 2 * flap * unit, x, y)
		context.quadraticCurveTo(
			x + 5 * unit,
			y - 3.4 * flap * unit,
			x + 7 * unit,
			y - 7.5 * flap * unit,
		)
		context.stroke()
		// Body and neck.
		context.lineWidth = 2 * unit
		context.beginPath()
		context.moveTo(x - 7 * unit, y - 0.5)
		context.lineTo(x + 4 * unit, y + 0.5)
		context.stroke()
	}
}
