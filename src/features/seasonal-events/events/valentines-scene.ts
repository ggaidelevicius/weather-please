import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	clamp,
	createGlow,
	createLayer,
	createMist,
	createRandom,
	createStageLayer,
	drawGlow,
	fillBackdrop,
	fillCircle,
	getDrift,
	type Layer,
	lerp,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'
import {
	type Bead,
	createBeadSprite,
	createDrops,
	drawBead,
	type Point,
} from './valentines-drops'

type Heart = {
	centerX: number
	centerY: number
	/** Water that the finger pushed aside, by how far along the path it is. */
	edgeBeads: (Bead & { progress: number })[]
	/** The width of the finger that draws it. */
	finger: number
	points: Point[]
}

type Pane = {
	context: CanvasRenderingContext2D
	random: () => number
	stage: SceneStage
}

const HEART_POINTS = 120
const HEART_STARTS_AT = 1.1
const HEART_SECONDS = 3.6

const MIST_PATCHES = 16
const BEADS_PER_SLICE = 900

// The glass mists over again in steps. Smaller ones would round away to
// nothing before they could hide a trail.
const MIST_INTERVAL_SECONDS = 1.4
const MIST_ALPHA = 0.05

/** A finger wipes the glass clear, with soft edges. */
const FINGER_PASSES = 8
const FINGER_PASS_ALPHA = 0.36

/** A finger draws a heart on a misted window, late at night. */
export function* createValentinesScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, unit, width } = stage
	const random = createRandom(12)
	const heart = createHeart(stage)
	const { centerX, centerY, edgeBeads, finger, points } = heart
	const night = bakeLayer({
		paint: (context) =>
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#0b0b12'],
					[0.6, '#100d16'],
					[1, '#170f18'],
				],
			}),
		stage,
	})
	yield
	const { canvas: glass, context: glassContext } = createStageLayer(stage)
	const pane = { context: glassContext, random, stage }
	paintMist(pane)
	yield
	yield* paintCondensation(pane)
	yield
	// Opaque where the glass is misted over.
	const mask = createStageLayer(stage)
	mask.context.fillRect(0, 0, width, height)
	const mist = createStageLayer(stage)
	const heartWipe = createHeartWipe({ heart, stage })
	yield
	const roseGlow = createGlow('#ff6f92', 0.8)
	const amberGlow = createGlow('#ffb27a', 0.8)
	const coralGlow = createGlow('#ff8f86', 0.8)
	const hazeGlow = createGlow('#a8485f', 0.8)

	const sprite = createBeadSprite()
	const drops = createDrops({ finger, heart: points, mask, sprite, stage })
	let secondsSinceMist = 0

	return {
		draw: ({ age, context, time }) => {
			const shift = getDrift(time * 0.09) * 22
			const balance = 0.05 * getDrift(time * 0.08, 3)
			context.drawImage(night, 0, 0, width, height)
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, coralGlow, {
				alpha: 0.42,
				radius: 330 * unit,
				x: centerX + 6 * unit,
				y: centerY - 8 * unit,
			})
			drawGlow(context, roseGlow, {
				alpha: 0.62 + balance,
				radius: 250 * unit,
				x: centerX - (54 + shift) * unit,
				y: centerY - 4 * unit,
			})
			drawGlow(context, amberGlow, {
				alpha: 0.56 - balance,
				radius: 200 * unit,
				x: centerX + (66 + shift) * unit,
				y: centerY + 34 * unit,
			})
			drawGlow(context, hazeGlow, {
				alpha: 0.16,
				radius: 460 * unit,
				x: width * 0.16,
				y: height * 1.02,
			})
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = 1

			const progress = getHeartProgress(age)
			mist.context.globalCompositeOperation = 'copy'
			mist.context.globalAlpha = 1
			mist.context.drawImage(glass, 0, 0, width, height)
			clearMist({ heartWipe, mask, mist, progress, stage })
			context.drawImage(mist.canvas, 0, 0, width, height)

			context.globalAlpha = 0.7
			for (const bead of edgeBeads) {
				if (bead.progress < progress) drawBead({ bead, context, sprite })
			}
			drops.draw(context)
		},
		step: ({ delta, time }) => {
			secondsSinceMist += delta
			if (secondsSinceMist > MIST_INTERVAL_SECONDS) {
				secondsSinceMist = 0
				mask.context.globalCompositeOperation = 'source-over'
				mask.context.globalAlpha = MIST_ALPHA
				mask.context.fillRect(0, 0, width, height)
			}

			drops.step({ delta, time })
		},
	}
}

/** Takes the mist off wherever water or the finger has been. */
function clearMist({
	heartWipe,
	mask,
	mist: { context },
	progress,
	stage: { height, pixelRatio, width },
}: {
	heartWipe: ReturnType<typeof createHeartWipe>
	mask: Layer
	mist: Layer
	progress: number
	stage: SceneStage
}) {
	context.globalAlpha = 1
	context.globalCompositeOperation = 'destination-in'
	context.drawImage(mask.canvas, 0, 0, width, height)
	context.globalCompositeOperation = 'destination-out'
	const { canvas, left, top } = heartWipe(progress)
	context.drawImage(
		canvas,
		left / pixelRatio,
		top / pixelRatio,
		canvas.width / pixelRatio,
		canvas.height / pixelRatio,
	)
}

/** The path of the finger, which stops just short of where it began. */
function createHeart({ height, isCompact, unit, width }: SceneStage): Heart {
	const random = createRandom(31)
	const centerX = width * (isCompact ? 0.76 : 0.835)
	const centerY = height * (isCompact ? 0.066 : 0.775)
	const scale = (isCompact ? 3.3 : 5.8) * unit
	const finger = (isCompact ? 8.5 : 14) * unit
	const points = Array.from({ length: HEART_POINTS + 1 }, (_, index) => {
		const angle = 0.1 + (index / HEART_POINTS) * (TAU - 0.04)
		const wobble = 1 + 0.022 * Math.sin(angle * 3 + 1)
		const rise =
			13 * Math.cos(angle) -
			5 * Math.cos(2 * angle) -
			2 * Math.cos(3 * angle) -
			Math.cos(4 * angle)
		return {
			x:
				centerX +
				16 * Math.sin(angle) ** 3 * scale * wobble +
				Math.sin(angle * 2) * 2 * unit,
			y: centerY - rise * scale * wobble,
		}
	})
	const edgeBeads = points
		.map(({ x, y }, index) => {
			const angle = random() * TAU
			return {
				progress: index / HEART_POINTS,
				radius: (0.45 + random() * 0.95) * unit,
				x: x + Math.cos(angle) * finger * 0.56,
				y: y + Math.sin(angle) * finger * 0.56,
			}
		})
		.filter(() => random() < 0.8)
	return { centerX, centerY, edgeBeads, finger, points }
}

/** Returns a function that draws the heart up to a point along its path. */
function createHeartWipe({
	heart: { finger, points },
	stage: { pixelRatio },
}: {
	heart: Heart
	stage: SceneStage
}): (progress: number) => {
	canvas: HTMLCanvasElement
	/** Its place on the stage, in canvas pixels. */
	left: number
	top: number
} {
	const xs = points.map(({ x }) => x)
	const ys = points.map(({ y }) => y)
	const left = Math.floor((Math.min(...xs) - finger) * pixelRatio)
	const top = Math.floor((Math.min(...ys) - finger) * pixelRatio)
	const { canvas, context } = createLayer({
		height: (Math.max(...ys) + finger) * pixelRatio - top,
		width: (Math.max(...xs) + finger) * pixelRatio - left,
	})
	context.setTransform(pixelRatio, 0, 0, pixelRatio, -left, -top)
	context.lineCap = 'round'
	context.lineJoin = 'round'
	let drawnProgress = 0

	return (progress) => {
		if (progress === drawnProgress) return { canvas, left, top }
		drawnProgress = progress
		// One stroke for the whole path, so no joins show along it.
		const reached = progress * HEART_POINTS
		const lastIndex = Math.min(Math.floor(reached), HEART_POINTS - 1)
		const from = points[lastIndex]
		const to = points[lastIndex + 1]
		context.clearRect(
			left / pixelRatio,
			top / pixelRatio,
			canvas.width / pixelRatio,
			canvas.height / pixelRatio,
		)
		context.beginPath()
		context.moveTo(points[0].x, points[0].y)
		for (const { x, y } of points.slice(1, lastIndex + 1)) context.lineTo(x, y)
		context.lineTo(
			lerp(from.x, to.x, reached - lastIndex),
			lerp(from.y, to.y, reached - lastIndex),
		)
		context.globalAlpha = FINGER_PASS_ALPHA
		for (let pass = 0; pass < FINGER_PASSES; pass += 1) {
			context.lineWidth = finger * lerp(1.3, 0.6, pass / (FINGER_PASSES - 1))
			context.stroke()
		}
		return { canvas, left, top }
	}
}

/** The finger sets off gently, and slows down as it closes the heart. */
function getHeartProgress(age: number): number {
	const progress = clamp((age - HEART_STARTS_AT) / HEART_SECONDS)
	return lerp(progress, smoothstep(progress), 0.6)
}

/** The finest drops, which give the misted glass its texture. */
function* paintCondensation({
	context,
	random,
	stage: { height, isCompact, unit, width },
}: Pane): Generator<undefined, void, undefined> {
	const count = isCompact ? 2600 : 9000
	for (let index = 0; index < count; index += 1) {
		if (index % BEADS_PER_SLICE === 0) yield
		const y = height * random() ** 0.6
		const radius = (0.35 + random() ** 5 * 1.5) * Math.sqrt(unit)
		context.fillStyle =
			random() > 0.45
				? `rgba(186,160,170,${0.05 + random() * 0.1})`
				: `rgba(10,9,15,${0.12 + random() * 0.16})`
		fillCircle(context, random() * width, y, radius)
	}
}

function paintMist({ context, random, stage }: Pane) {
	const { height, isCompact, unit, width } = stage
	fillBackdrop({
		context,
		stage,
		stops: [
			// On a phone, the heart is at the top, where it needs mist around it.
			[0, isCompact ? 'rgba(34,30,41,.7)' : 'rgba(28,27,38,.34)'],
			[0.6, 'rgba(36,31,42,.68)'],
			[1, 'rgba(45,36,46,.86)'],
		],
	})
	const patch = createMist({ color: '#7a6472', seed: 9 })
	context.globalAlpha = 0.09
	for (let index = 0; index < MIST_PATCHES; index += 1) {
		const size = (300 + random() * 500) * unit
		const x = random() * width - size / 2
		const y = height * (0.3 + random() * 0.8) - size * 0.3
		context.drawImage(patch, x, y, size, size * 0.6)
	}
	context.globalAlpha = 1
}
