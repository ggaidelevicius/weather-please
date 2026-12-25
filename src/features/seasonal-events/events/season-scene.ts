import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	clamp,
	createGlow,
	createMist,
	createRandom,
	createStageLayer,
	drawGlow,
	fillBackdrop,
	fillCircle,
	getDrift,
	lerp,
	mixColors,
	pickRandom,
	smoothstep,
	softenCanvas,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'
import {
	type Branch,
	type BranchPoint,
	growBranch,
	paintBranch,
} from './season-branch'
import {
	createAutumnLeaves,
	createBlossoms,
	createBud,
	createLoosePetal,
	createPeaches,
	createSummerLeaves,
	drawFoliage,
} from './season-foliage'
import { type Season, SEASON_LOOKS, type SeasonLook } from './season-looks'
import { createRain } from './season-rain'

export type { Season }

type Falling = {
	delay: number
	from: BranchPoint
	phase: number
	sprite: HTMLCanvasElement
}

type Firefly = { phase: number; x: number; y: number }

/** The branch has a back and a front, which sway very slightly apart. */
type Layers = {
	back: CanvasRenderingContext2D
	front: CanvasRenderingContext2D
}

/** A petal or leaf that comes loose every so often. */
type Shedding = {
	count: number
	/** Seconds between one and the next. */
	gap: number
	lifeSeconds: number
	size: number
	sprites: readonly HTMLCanvasElement[]
}

type Speck = {
	/** From 0 for the furthest to 1 for the nearest. */
	nearness: number
	phase: number
	x: number
	/** A fraction of the stage height. */
	y: number
}

/** How far apart peaches grow, at the least. */
const PEACH_SPACING = 58
const PEACH_COUNT = 13
const FIREFLY_COUNT = 9

const BRANCH_SEED = 21
const DISTANT_BRANCH_SEED = 58
const BARE_BRANCH_SCALE = 0.6
const BARE_BRANCH_Y = 0.34
const TWIGS_PER_SLICE = 60
const LIMBS_PER_SLICE = 12

const SNOW_LUMPS_PER_POINT = 5
const SNOW_SHADE = [62, 78, 104] as const
const SNOW_LIGHT = [138, 154, 178] as const

/** The end of one branch, dressed for the season. */
export function* createSeasonScene({
	season,
	stage,
}: {
	season: Season
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, unit, width } = stage
	const look = SEASON_LOOKS[season]
	const random = createRandom(77)
	const branch = growBranch({ seed: BRANCH_SEED, stage })
	const backdrop = bakeBackdrop({ look, stage })
	yield
	const distant = yield* bakeDistantBranch({
		look,
		random,
		season,
		stage,
	})
	yield
	const back = createStageLayer(stage)
	const front = createStageLayer(stage)
	const layers = { back: back.context, front: front.context }
	paintBranch({ ...look, branch, context: layers.back, unit })
	yield
	const shedding = yield* dressBranch({ branch, layers, random, season, unit })
	yield
	const falling = createFalling({ branch, random, shedding })
	const specks = createSpecks({ count: isCompact ? 26 : 60, random, stage })
	const rain = season === 'rainy-winter' ? createRain(stage) : null
	const fireflies = createFireflies({ random, stage })
	const fireflyGlow = createGlow('#e3c168', 1.3)
	const flake = createGlow('#b9c9de', 1.5)
	const mist = createMist({ color: look.glow, seed: 5 })

	return {
		draw: ({ context, time }) => {
			const drawSwaying = (layer: HTMLCanvasElement, angle: number) => {
				const pivotX = width + 40 * unit
				const pivotY = height * 0.1
				context.save()
				context.translate(pivotX, pivotY)
				context.rotate(angle)
				context.drawImage(layer, -pivotX, -pivotY, width, height)
				context.restore()
			}

			context.drawImage(backdrop, 0, 0, width, height)
			drawMist({ context, mist, stage, time })
			context.globalAlpha = 0.6
			drawSwaying(distant, getDrift(time * 0.21, 4) * 0.0035)
			if (season === 'winter') {
				drawSnowfall({ context, flake, specks, stage, time })
			}
			context.globalAlpha = 1
			rain?.drawFar({ context, time })
			drawSwaying(back.canvas, getDrift(time * 0.26) * 0.0042)
			drawSwaying(front.canvas, getDrift(time * 0.26, 0.35) * 0.0056)
			rain?.drawNear({ context, time })
			if (season === 'summer') {
				drawFireflies({ context, fireflies, glow: fireflyGlow, time, unit })
			}
			if (shedding) drawFalling({ context, falling, shedding, time, unit })
		},
	}
}

const bakeBackdrop = ({
	look,
	stage,
}: {
	look: SeasonLook
	stage: SceneStage
}) =>
	bakeLayer({
		paint: (context) => {
			const [top, upper, lower, bottom] = look.backdrop
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, top],
					[0.4, upper],
					[0.75, lower],
					[1, bottom],
				],
			})
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, createGlow(look.glow, 0.8), {
				alpha: look.glowAlpha ?? 0.2,
				radius: stage.width * (stage.isCompact ? 1 : (look.glowReach ?? 0.42)),
				x: stage.width * 0.9,
				y: stage.height * (stage.isCompact ? 0.06 : 0.16),
			})
			if (!look.horizon) return
			drawGlow(context, createGlow(look.horizon, 0.7), {
				alpha: 0.22,
				radius: stage.width * 0.55,
				x: stage.width * 0.62,
				y: stage.height * 1.16,
			})
		},
		stage,
	})

/** Another branch of the same tree, out of focus. */
function* bakeDistantBranch({
	look: { bark, distantBark, distantFoliage },
	random,
	season,
	stage,
}: {
	look: SeasonLook
	random: () => number
	season: Season
	stage: SceneStage
}): Generator<undefined, HTMLCanvasElement, undefined> {
	const { height, isCompact, unit, width } = stage
	const branch = growBranch({ seed: DISTANT_BRANCH_SEED, stage })
	const { canvas, context } = createStageLayer(stage)
	if (distantBark) {
		// Smaller and lower, so it never lines up with the near branch.
		context.translate(width, height * (isCompact ? 0.09 : BARE_BRANCH_Y))
		context.scale(BARE_BRANCH_SCALE, BARE_BRANCH_SCALE)
		context.translate(-width, 0)
		paintBranch({
			bark: distantBark,
			branch,
			context,
			rim: distantBark,
			unit,
		})
		if (season === 'winter') {
			context.globalAlpha = 0.5
			const layers = { back: context, front: context }
			yield* paintSnow({ branch, layers, random, unit })
		}
		return softenCanvas(canvas, 4)
	}

	context.translate(width * 0.045, height * 0.1)
	paintBranch({ bark, branch, context, rim: bark, unit })
	if (distantFoliage) {
		context.fillStyle = toCss(toRgb(distantFoliage.color), 0.6)
		for (const { depth, x, y } of branch.limbs.flat()) {
			if (depth < 2 || random() >= distantFoliage.chance) continue
			const offsetX = (random() - 0.5) * 16 * unit
			const offsetY = (random() - 0.5) * 16 * unit
			const radius = (4 + random() * 6) * unit
			fillCircle(context, x + offsetX, y + offsetY, radius)
		}
	}
	return softenCanvas(canvas, 8)
}

const createFalling = ({
	branch: { twigs },
	random,
	shedding,
}: {
	branch: Branch
	random: () => number
	shedding: null | Shedding
}): Falling[] => {
	if (!shedding) return []
	return Array.from({ length: shedding.count }, (_, index) => {
		const sprite = pickRandom(random, shedding.sprites)
		const from = pickRandom(random, twigs)
		const phase = random() * TAU
		return { delay: index * shedding.gap, from, phase, sprite }
	})
}

/** They keep to the lower part of the stage, away from the branch. */
const createFireflies = ({
	random,
	stage: { height, width },
}: {
	random: () => number
	stage: SceneStage
}): Firefly[] =>
	Array.from({ length: FIREFLY_COUNT }, (_, index) => {
		const phase = random() * TAU
		const x = ((index + 0.2 + random() * 0.6) / FIREFLY_COUNT) * width
		const y = height * (0.68 + random() * 0.26)
		return { phase, x, y }
	})

const createSpecks = ({
	count,
	random,
	stage,
}: {
	count: number
	random: () => number
	stage: SceneStage
}): Speck[] =>
	Array.from({ length: count }, () => {
		const nearness = random()
		const phase = random() * TAU
		const x = random() * stage.width
		const y = random()
		return { nearness, phase, x, y }
	})

function drawFalling({
	context,
	falling,
	shedding: { lifeSeconds, size },
	time,
	unit,
}: {
	context: CanvasRenderingContext2D
	falling: readonly Falling[]
	shedding: Shedding
	time: number
	unit: number
}) {
	const visibleSeconds = lifeSeconds * 0.86
	for (const { delay, from, phase, sprite } of falling) {
		const age = (time + delay + 3) % lifeSeconds
		if (age > visibleSeconds) continue
		const flutter = Math.abs(Math.cos(age * 0.8 + phase))
		const width = size * unit
		context.save()
		context.translate(
			from.x - age * 9 * unit + getDrift(age * 0.55, phase) * 44 * unit,
			from.y + age * 23 * unit + Math.sin(age * 0.9 + phase) * 6 * unit,
		)
		context.rotate(getDrift(age * 0.5, phase) * 1.3 + 0.4)
		context.scale(1, 0.35 + 0.65 * flutter)
		context.globalAlpha =
			0.85 * smoothstep(age / 1.5) * smoothstep((visibleSeconds - age) / 3)
		context.drawImage(sprite, -width / 2, -width / 2, width, width)
		context.restore()
	}
}

/** Each glows for a moment, then goes dark for much longer. */
function drawFireflies({
	context,
	fireflies,
	glow,
	time,
	unit,
}: {
	context: CanvasRenderingContext2D
	fireflies: readonly Firefly[]
	glow: HTMLCanvasElement
	time: number
	unit: number
}) {
	context.globalCompositeOperation = 'lighter'
	for (const { phase, x, y } of fireflies) {
		const brightness = clamp(Math.sin(time * 0.55 + phase * 3)) ** 3
		const position = {
			x: x + getDrift(time * 0.13, phase) * 46 * unit,
			y: y + getDrift(time * 0.17, phase + 2) * 26 * unit,
		}
		drawGlow(context, glow, {
			...position,
			alpha: 0.2 * brightness,
			radius: 15 * unit,
		})
		drawGlow(context, glow, {
			...position,
			alpha: 0.8 * brightness,
			radius: 3.4 * unit,
		})
	}
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
}

function drawMist({
	context,
	mist,
	stage: { height, unit, width },
	time,
}: {
	context: CanvasRenderingContext2D
	mist: HTMLCanvasElement
	stage: SceneStage
	time: number
}) {
	context.globalAlpha = 0.1
	for (let index = 0; index < 3; index += 1) {
		const drift = getDrift(time * 0.03, index * 2) * 60 - 400
		context.drawImage(
			mist,
			width * (0.3 + 0.22 * index) + drift * unit,
			height * (0.5 + 0.12 * index),
			800 * unit,
			260 * unit,
		)
	}
}

function drawSnowfall({
	context,
	flake,
	specks,
	stage: { height, unit },
	time,
}: {
	context: CanvasRenderingContext2D
	flake: HTMLCanvasElement
	specks: readonly Speck[]
	stage: SceneStage
	time: number
}) {
	for (const { nearness, phase, x, y } of specks) {
		const fall = y * (height + 40) + time * (6 + nearness * 9)
		drawGlow(context, flake, {
			alpha: 0.16 + nearness * 0.34,
			radius: (1.4 + nearness ** 3 * 3.2) * Math.sqrt(unit),
			x: x + getDrift(time * 0.17, phase) * 22,
			y: (fall % (height + 40)) - 20,
		})
	}
}

/** Adds what the season brings, and returns what the branch sheds, if anything. */
function* dressBranch({
	branch,
	layers,
	random,
	season,
	unit,
}: {
	branch: Branch
	layers: Layers
	random: () => number
	season: Season
	unit: number
}): Generator<undefined, null | Shedding, undefined> {
	const shared = { branch, layers, random, unit }
	switch (season) {
		case 'autumn': {
			const sprites = createAutumnLeaves()
			yield* paintLeaves({ ...shared, chance: 0.1, sprites, swing: 1.3 })
			return { count: 3, gap: 9.3, lifeSeconds: 28, size: 27, sprites }
		}
		case 'rainy-winter':
			return null
		case 'spring':
			yield* paintBlossoms(shared)
			return {
				count: 5,
				gap: 6.1,
				lifeSeconds: 30,
				size: 10,
				sprites: [createLoosePetal()],
			}
		case 'summer':
			// Leaves come later, and hide parts of the fruit.
			paintPeaches(shared)
			yield* paintLeaves({
				...shared,
				chance: 0.2,
				sprites: createSummerLeaves(),
				swing: 2.2,
			})
			return null
		case 'winter':
			yield* paintSnow(shared)
			return null
	}
}

function* paintBlossoms({
	branch: { twigs },
	layers,
	random,
	unit,
}: {
	branch: Branch
	layers: Layers
	random: () => number
	unit: number
}): Generator<undefined, void, undefined> {
	const blossoms = createBlossoms()
	const bud = createBud()
	for (const [index, twig] of twigs.entries()) {
		if (index % TWIGS_PER_SLICE === 0) yield
		if (random() < 0.075) {
			const context = random() > 0.4 ? layers.front : layers.back
			const sprite = pickRandom(random, blossoms)
			const x = twig.x + (random() - 0.5) * 5 * unit
			const y = twig.y + (random() - 0.5) * 5 * unit
			const size = (14 + random() * 8) * unit
			const angle = random() * TAU
			const alpha = 0.56 + random() * 0.2
			drawFoliage({ alpha, angle, context, size, sprite, x, y })
		} else if (random() < 0.13) {
			drawFoliage({
				alpha: 0.9,
				angle: twig.angle + Math.PI / 2,
				context: layers.back,
				size: 8.5 * unit,
				sprite: bud,
				x: twig.x,
				y: twig.y,
			})
		}
	}
}

function* paintLeaves({
	branch: { twigs },
	chance,
	layers,
	random,
	sprites,
	swing,
	unit,
}: {
	branch: Branch
	/** The share of points along the twigs that have a leaf. */
	chance: number
	layers: Layers
	random: () => number
	sprites: readonly HTMLCanvasElement[]
	/** How far leaves turn from hanging straight down, in radians. */
	swing: number
	unit: number
}): Generator<undefined, void, undefined> {
	for (const [index, twig] of twigs.entries()) {
		if (index % TWIGS_PER_SLICE === 0) yield
		if (random() >= chance) continue
		const size = (22 + random() * 13) * unit
		const angle = (random() - 0.5) * swing
		const context = random() > 0.5 ? layers.front : layers.back
		const sprite = pickRandom(random, sprites)
		drawFoliage({
			alpha: 0.96,
			angle,
			context,
			isMirrored: random() <= 0.5,
			size,
			sprite,
			// Turn around the stalk, not the middle of the leaf.
			x: twig.x - Math.sin(angle) * size * 0.4,
			y: twig.y + Math.cos(angle) * size * 0.4,
		})
	}
}

function paintPeaches({
	branch: { twigs },
	layers: { back: context },
	random,
	unit,
}: {
	branch: Branch
	layers: Layers
	random: () => number
	unit: number
}) {
	const sprites = createPeaches()
	// The thinnest twigs could not carry one.
	const sturdyTwigs = twigs.filter(({ depth }) => depth === 2)
	const places: BranchPoint[] = []
	for (let attempt = 0; attempt < PEACH_COUNT * 8; attempt += 1) {
		const twig = pickRandom(random, sturdyTwigs)
		const isCrowded = places.some(
			({ x, y }) => Math.hypot(x - twig.x, y - twig.y) < PEACH_SPACING * unit,
		)
		if (isCrowded) continue
		places.push(twig)
		const size = (34 + random() * 7) * unit
		drawFoliage({
			angle: (random() - 0.5) * 0.3,
			context,
			isMirrored: random() > 0.5,
			size,
			sprite: pickRandom(random, sprites),
			x: twig.x,
			y: twig.y + size * 0.48,
		})
		if (places.length === PEACH_COUNT) return
	}
}

/** Snow settles along everything that is close to level. */
function* paintSnow({
	branch: { limbs },
	layers: { back: context },
	random,
	unit,
}: {
	branch: Branch
	layers: Layers
	random: () => number
	unit: number
}): Generator<undefined, void, undefined> {
	for (const [limbIndex, limb] of limbs.entries()) {
		if (limbIndex % LIMBS_PER_SLICE === 0) yield
		for (let index = 1; index < limb.length; index += 1) {
			const from = limb[index - 1]
			const to = limb[index]
			const flatness = Math.abs(Math.cos(from.angle))
			if (flatness < 0.35 || random() < 0.12) continue
			const depth = clamp(from.width * 0.42, 0.7 * unit, 3.6 * unit) * flatness
			for (let lump = 0; lump < SNOW_LUMPS_PER_POINT; lump += 1) {
				const along = random()
				const size = depth * (0.6 + random() * 0.7)
				const brightness = random() * 0.85
				context.fillStyle = toCss(
					mixColors(SNOW_SHADE, SNOW_LIGHT, brightness),
					0.8,
				)
				context.beginPath()
				context.ellipse(
					lerp(from.x, to.x, along),
					lerp(from.y, to.y, along) - from.width * 0.42 - size * 0.24,
					size * 1.7,
					size * 0.8,
					from.angle,
					0,
					TAU,
				)
				context.fill()
			}
		}
	}
}
