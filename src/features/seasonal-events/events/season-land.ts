import type { SceneStage } from '../scene-kit/scene'
import type { SeasonLook } from './season-looks'
import type { Puddle } from './season-rain'
import type { SeasonTreePlacement } from './season-tree'

import { drawBush } from '../scene-kit/bush'
import {
	clamp,
	createGlow,
	createRandom,
	createVerticalGradient,
	fillRidge,
	getHillNoise,
	mixColors,
	toCss,
	toHex,
	toRgb,
} from '../scene-kit/drawing'
import { createSeasonLayer } from './season-layer'
import { paintFallenLeaves } from './season-leaves'
import { paintSeasonMeadow } from './season-meadow'
import { paintPuddle } from './season-rain'

export type SeasonGround = {
	getY: (x: number) => number
	/** Where the land roughly begins, as a fraction of the stage height. */
	level: number
}

type LandPainting = {
	context: CanvasRenderingContext2D
	ground: SeasonGround
	look: SeasonLook
	stage: SceneStage
}

type WoodColors = { dark: string; lit: string; mid: string }

const DRIFT_COUNT = 34
const SNOW_SPARKLE_COUNT = 260

/** The hill the tree stands on, highest under the tree. */
export function createSeasonGround({
	stage,
	treeX,
}: {
	stage: SceneStage
	treeX: number
}): SeasonGround {
	const { height, isCompact, unit, width } = stage
	const level = isCompact ? 0.945 : 0.885
	return {
		getY: (x) =>
			height * level +
			26 * unit -
			Math.exp(-(((x - treeX) / (width * 0.23)) ** 2)) * 34 * unit -
			getHillNoise(x, 0.8, 3) * 8 * unit,
		level,
	}
}

/** Everything below the sky that stays still, apart from the tree. */
export function* createSeasonLand({
	ground,
	look,
	puddles,
	stage,
	tree,
}: {
	ground: SeasonGround
	look: SeasonLook
	puddles: readonly Puddle[]
	stage: SceneStage
	tree: SeasonTreePlacement
}): Generator<undefined, HTMLCanvasElement, undefined> {
	const { canvas, context } = createSeasonLayer(stage)
	const painting: LandPainting = { context, ground, look, stage }
	yield* paintHills(painting)

	const top = stage.height * ground.level - 14 * stage.unit
	fillRidge({
		context,
		fill: createVerticalGradient({
			bottom: stage.height,
			context,
			stops: [
				[0, look.ground[0]],
				[0.75, look.ground[1]],
			],
			top,
		}),
		getY: ground.getY,
		stage,
		step: 3,
	})

	const random = createRandom(31)
	if (look.grass) {
		yield* paintSeasonMeadow({
			backColor: mixHex(look.ground[0], look.grass.blade, 0.4),
			context,
			frontColor: look.ground[1],
			getGroundY: ground.getY,
			grassHeight: look.grass.height,
			random,
			seedHeadChance: look.grass.seedHeadChance,
			stage,
			sunX: look.sun.x,
			tipColor: mixHex(look.grass.blade, look.sun.color, look.grass.warmth),
		})
	}
	if (look.hasSnow) {
		paintSnowDrifts({ ...painting, random })
		paintSnowCrest({ ...painting, random })
		yield
	}
	if (look.leaves && look.fallenLeaves) {
		yield* paintFallenLeaves({
			colors: look.leaves.colors,
			context,
			fallenLeaves: look.fallenLeaves,
			getGroundY: ground.getY,
			random,
			treeX: tree.x,
			unit: stage.unit,
		})
	}
	for (const puddle of puddles) {
		paintPuddle({ context, puddle, random, unit: stage.unit })
		yield
	}
	paintTreeShadow({ context, tree })
	yield
	return canvas
}

function drawSpruce({
	color,
	context,
	height,
	random,
	snowColor,
	x,
	y,
}: {
	color: string
	context: CanvasRenderingContext2D
	height: number
	random: () => number
	snowColor?: string
	x: number
	/** Where it meets the ground. */
	y: number
}) {
	context.fillStyle = color
	context.fillRect(
		x - height * 0.014,
		y - height * 0.97,
		Math.max(0.6, height * 0.028),
		height,
	)
	const tierCount = Math.max(6, Math.round(height / 1.7))
	for (let tier = 0; tier < tierCount; tier += 1) {
		const progress = (tier + 0.4) / tierCount
		const tierY = y - height * (0.98 - progress * 0.9)
		const tierWidth =
			height * (0.015 + 0.2 * progress ** 0.9) * (0.7 + random() * 0.5)
		for (const side of [-1, 1]) {
			const reach = tierWidth * (0.7 + random() * 0.5)
			context.fillStyle = snowColor && random() < 0.4 ? snowColor : color
			context.beginPath()
			context.moveTo(x, tierY - height * 0.025)
			context.quadraticCurveTo(
				x + side * reach * 0.5,
				tierY,
				x + side * reach,
				tierY + height * (0.03 + random() * 0.02),
			)
			context.quadraticCurveTo(
				x + side * reach * 0.45,
				tierY + height * 0.035,
				x,
				tierY + height * 0.04,
			)
			context.fill()
		}
	}
}

function* paintHills({
	context,
	ground: { level },
	look,
	stage,
}: LandPainting): Generator<undefined, void, undefined> {
	const { height, unit, width } = stage
	const [farColor, nearColor] = look.farHills
	const footColor = look.ground[1]
	const horizonColor = look.sky[3][1]
	const random = createRandom(17)
	const getFarY = (x: number) =>
		height * (level - 0.055) - getHillNoise(x, 0.9, 1) * 26 * unit
	const getNearY = (x: number) =>
		height * (level - 0.012) - getHillNoise(x, 1.4, 6) * 18 * unit

	fillRidge({
		context,
		fill: createVerticalGradient({
			bottom: height,
			context,
			stops: [
				[0, farColor],
				[0.5, nearColor],
			],
			top: height * (level - 0.1),
		}),
		getY: getFarY,
		stage,
	})
	yield* paintWoods({
		colors: {
			dark: mixHex(farColor, nearColor, 0.75),
			lit: mixHex(farColor, horizonColor, 0.16),
			mid: mixHex(farColor, nearColor, 0.45),
		},
		context,
		getY: getFarY,
		look,
		random,
		scale: 0.62,
		stage,
	})

	// Mist lies in the valley between the hills.
	const mist = toRgb(horizonColor)
	context.fillStyle = createVerticalGradient({
		bottom: height * level,
		context,
		stops: [
			[0, toCss(mist, 0)],
			[0.8, toCss(mist, 0.2)],
			[1, toCss(mist, 0)],
		],
		top: height * (level - 0.12),
	})
	context.fillRect(0, height * (level - 0.12), width, height * 0.12)

	fillRidge({
		context,
		fill: createVerticalGradient({
			bottom: height,
			context,
			stops: [
				[0, toCss(mixColors(toRgb(nearColor), toRgb(footColor), 0.25))],
				[0.6, footColor],
			],
			top: height * (level - 0.04),
		}),
		getY: getNearY,
		stage,
	})
	yield* paintWoods({
		colors: {
			dark: mixHex(nearColor, footColor, 0.8),
			lit: mixHex(nearColor, farColor, 0.7),
			mid: mixHex(nearColor, footColor, 0.45),
		},
		context,
		getY: getNearY,
		look,
		random,
		scale: 1.05,
		stage,
	})
}

/** A bright edge along the top of the hill, and glints below it. */
function paintSnowCrest({
	context,
	ground,
	random,
	stage,
}: LandPainting & { random: () => number }) {
	const { width } = stage
	context.strokeStyle = 'rgba(214,228,246,.55)'
	context.lineWidth = 1.3
	context.beginPath()
	for (let x = 0; x <= width; x += 4) context.lineTo(x, ground.getY(x) + 0.6)
	context.stroke()
	for (let index = 0; index < SNOW_SPARKLE_COUNT; index += 1) {
		context.fillStyle = `rgba(230,240,255,${random() * 0.35})`
		const x = random() * width
		context.fillRect(x, ground.getY(x) + random() * 70, 1, 1)
	}
}

/** Soft light and shade, so the snow is not one flat sheet. */
function paintSnowDrifts({
	context,
	ground,
	random,
	stage,
}: LandPainting & { random: () => number }) {
	const { unit, width } = stage
	const litSnow = createGlow('#c9daf0', 0.8)
	const shadedSnow = createGlow('#16233a', 0.7)
	for (let index = 0; index < DRIFT_COUNT; index += 1) {
		const x = random() * width
		const radius = (80 + random() * 190) * unit
		const y = ground.getY(clamp(x, 0, width)) + (14 + random() * 70) * unit
		context.globalAlpha = 0.1 + random() * 0.13
		context.drawImage(
			random() > 0.5 ? litSnow : shadedSnow,
			x - radius,
			y,
			radius * 2,
			(12 + random() * 16) * unit,
		)
	}
	context.globalAlpha = 1
}

function paintTreeShadow({
	context,
	tree,
}: {
	context: CanvasRenderingContext2D
	tree: SeasonTreePlacement
}) {
	const shadow = context.createRadialGradient(0, 0, 0, 0, 0, 1)
	shadow.addColorStop(0, 'rgba(6,8,14,.5)')
	shadow.addColorStop(1, 'rgba(6,8,14,0)')
	context.save()
	context.translate(tree.x + tree.size * 0.18, tree.y + 6)
	context.scale(tree.size * 0.55, tree.size * 0.05)
	context.fillStyle = shadow
	context.fillRect(-1, -1, 2, 2)
	context.restore()
}

/** Woods and hedgerows along the hills, the way real ones gather. */
function* paintWoods({
	colors,
	context,
	getY,
	look,
	random,
	scale,
	stage,
}: {
	colors: WoodColors
	context: CanvasRenderingContext2D
	getY: (x: number) => number
	look: SeasonLook
	random: () => number
	scale: number
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const { unit, width } = stage
	const getSpacing = () => (3 + random() * 6) * scale * unit
	for (let x = -10; x < width + 10; x += getSpacing()) {
		const thickness =
			getHillNoise(x, 2.1, scale * 9) + 0.25 * getHillNoise(x, 7, 3)
		if (thickness < 0.12) continue
		yield
		const size = (6 + random() * 8 + thickness * 7) * scale * unit
		const y = getY(x) + 2
		const isSnowy = look.woods === 'snowy'
		if (isSnowy || (look.woods === 'mixed' && random() > 0.3)) {
			const height = size * (isSnowy ? 1.2 + random() : 1.1 + random() * 0.9)
			const color = random() > 0.5 ? colors.dark : colors.mid
			drawSpruce({
				color,
				context,
				height,
				random,
				snowColor: isSnowy ? colors.lit : undefined,
				x,
				y,
			})
			continue
		}
		drawBush({
			context,
			dark: colors.dark,
			density: 3,
			hasTrunk: false,
			height: size,
			leafSize: 0.8 * scale ** 0.5 * unit ** 0.5,
			light: look.light,
			lit: colors.lit,
			mid: colors.mid,
			random,
			width: size * (1 + random() * 0.6),
			x,
			y,
		})
	}
}

const mixHex = (from: string, to: string, progress: number) =>
	toHex(mixColors(toRgb(from), toRgb(to), progress))
