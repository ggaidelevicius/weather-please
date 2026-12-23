import type { Scene, SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	clamp,
	createGlow,
	createRandom,
	drawGlow,
	fillCircle,
	lerp,
	smoothstep,
	toCss,
	toRgb,
} from '../scene-kit/drawing'
import { createWater } from '../scene-kit/water'
import {
	type Constellation,
	METEOR_SHOWERS,
	type MeteorShower,
	type MeteorShowerId,
	placeConstellation,
} from './meteor-shower-constellations'
import {
	paintForest,
	paintJetty,
	paintSky,
	placeJetty,
} from './meteor-shower-landscape'

export type { MeteorShowerId }

type Meteor = {
	age: number
	brightness: number
	directionX: number
	directionY: number
	length: number
	life: number
	/** Seconds that its glowing train outlasts it. */
	trainLife: number
	x: number
	y: number
}

const METEOR_SEED = 21

const FIRST_METEOR_SECONDS = 0.8
const RETRY_SECONDS = 0.03
const FADE_SECONDS = 1.1
const BUSIEST_RATE = 110
const FALL_ANGLE = Math.PI * 0.79

const WATER_TINT = [0.03, 0.05, 0.08, 0.14] as const

const REFLECTION_ROW = 2

/** A meteor shower over a lake, watched by three people on a jetty. */
export function* createMeteorShowerScene({
	shower: showerId,
	stage,
}: {
	shower: MeteorShowerId
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, width } = stage
	const shower = METEOR_SHOWERS[showerId]
	const constellation = placeConstellation({ shower, stage })
	const shoreY = height * (isCompact ? 0.945 : 0.815)
	const jetty = placeJetty(stage)
	const headGlow = createGlow(shower.color, 1.6)
	const sheen = createGlow('#5d7ea6', 0.7)
	const meteors = createMeteors({
		radiant: constellation.radiant,
		shoreY,
		shower,
		stage,
	})
	yield
	const sky = yield* paintSky(stage)
	yield
	const forest = yield* paintForest({ shoreY, stage })
	yield
	const jettyLayer = yield* paintJetty({ jetty, stage })
	yield
	const water = createWater({ stage })

	return {
		dispose: water.dispose,
		draw: ({ context, time }) => {
			context.drawImage(sky, 0, 0, width, height)
			drawConstellation({ constellation, context, glow: headGlow, time })
			for (const meteor of meteors.getVisible()) {
				drawMeteor({ context, glow: headGlow, meteor, shower })
			}
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = 1
			context.drawImage(forest, 0, 0, width, height)
			water.draw({
				context,
				horizon: shoreY,
				roughness: 0.42,
				time,
				tint: WATER_TINT,
			})
			context.globalCompositeOperation = 'lighter'
			context.globalAlpha = 0.36
			context.drawImage(
				sheen,
				-width * 0.12,
				height * 0.76,
				width * 0.62,
				height * 0.23,
			)
			context.globalCompositeOperation = 'source-over'
			drawJettyReflection({
				context,
				layer: jettyLayer,
				stage,
				time,
				waterY: jetty.waterY,
			})
			context.drawImage(jettyLayer, 0, 0, width, height)
		},
		step: meteors.step,
	}
}

/** Returns null when the meteor would start too close to the shore. */
function createMeteor({
	radiant,
	random,
	shoreY,
	shower,
	stage: { unit, width },
}: {
	radiant: Constellation['radiant']
	random: () => number
	shoreY: number
	shower: MeteorShower
	stage: SceneStage
}): Meteor | null {
	// They still leave from the radiant, but all of them fall down and to the left.
	const angle = FALL_ANGLE + (random() + random() - 1) * 0.3
	const distance = (0.05 + random() * 0.95) * width * 0.62
	// Meteors look longer the farther they are from the radiant.
	const stretch = Math.min(1.3, distance / (width * 0.4))
	const length =
		(90 + 110 * stretch) *
		(shower.lengthScale ?? 1) *
		(0.75 + random() * 0.5) *
		unit ** 0.5
	const brightness = 0.42 + random() ** 2 * 0.58
	const offsetX = (random() - 0.5) * width * 0.16
	const directionX = Math.cos(angle)
	const directionY = Math.sin(angle)
	const y = radiant.y + directionY * distance
	if (y > shoreY * 0.82) return null
	return {
		age: 0,
		brightness,
		directionX,
		directionY,
		length,
		// Speeds are stretched out a lot, and still in the right order.
		life: 1.15 + 34 / shower.speed + random() * 0.5,
		trainLife: brightness > 0.6 ? (shower.train?.strength ?? 0) * 1.6 : 0,
		x: radiant.x + offsetX + directionX * distance,
		y,
	}
}

function createMeteors({
	radiant,
	shoreY,
	shower,
	stage,
}: {
	radiant: Constellation['radiant']
	shoreY: number
	shower: MeteorShower
	stage: SceneStage
}): { getVisible: () => readonly Meteor[]; step: NonNullable<Scene['step']> } {
	const random = createRandom(METEOR_SEED)
	const pace = lerp(1.45, 0.8, clamp(shower.rate / BUSIEST_RATE))
	let meteors: Meteor[] = []
	// Counts down, rather than waiting for a set time, because a scene can be
	// created long after the clock has started.
	let nextIn = FIRST_METEOR_SECONDS

	return {
		getVisible: () => meteors,
		step: ({ delta }) => {
			for (const meteor of meteors) meteor.age += delta
			meteors = meteors.filter(
				({ age, life, trainLife }) => age < life + FADE_SECONDS + trainLife,
			)
			nextIn -= delta
			if (nextIn > 0) return
			nextIn = (0.75 + random() * 0.7) * pace
			const meteor = createMeteor({ radiant, random, shoreY, shower, stage })
			if (meteor) meteors.push(meteor)
			else nextIn = RETRY_SECONDS
		},
	}
}

/** Leaves the context adding light, ready for the meteors. */
function drawConstellation({
	constellation: { lines, stars },
	context,
	glow,
	time,
}: {
	constellation: Constellation
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	time: number
}) {
	// The lines show for a while at first, then settle back.
	const emphasis =
		smoothstep((time - 0.6) / 1.6) * (1 - smoothstep((time - 9) / 5))
	context.strokeStyle = `rgba(170,196,255,${0.09 + 0.2 * emphasis})`
	context.lineWidth = 1
	for (const line of lines) {
		context.beginPath()
		line.forEach((starIndex, position) => {
			const { x, y } = stars[starIndex]
			// Chrome adds a joint if a path starts with `lineTo`.
			if (position === 0) context.moveTo(x, y)
			else context.lineTo(x, y)
		})
		context.stroke()
	}
	context.globalCompositeOperation = 'lighter'
	stars.forEach(({ color, size, x, y }, index) => {
		const twinkle = 0.85 + 0.15 * Math.sin(time * 1.3 + index * 2)
		drawGlow(context, glow, { alpha: 0.4 * twinkle, radius: size * 5.5, x, y })
		context.globalAlpha = twinkle
		context.fillStyle = color
		fillCircle(context, x, y, size * 0.72)
	})
}

/** The jetty is in front of the lake, so it needs its own reflection. */
function drawJettyReflection({
	context,
	layer,
	stage: { height, pixelRatio, width },
	time,
	waterY,
}: {
	context: CanvasRenderingContext2D
	layer: HTMLCanvasElement
	stage: SceneStage
	time: number
	waterY: number
}) {
	for (let y = waterY; y < height; y += REFLECTION_ROW) {
		const depth = y - waterY
		const sway = Math.sin(y * 0.6 - time * 1.1) * (0.4 + depth * 0.045)
		context.globalAlpha = 0.62 * (1 - depth / (height - waterY + 40))
		context.drawImage(
			layer,
			0,
			(waterY - depth * 1.25 - REFLECTION_ROW) * pixelRatio,
			layer.width,
			REFLECTION_ROW * pixelRatio,
			sway,
			y,
			width,
			REFLECTION_ROW,
		)
	}
	context.globalAlpha = 1
}

function drawMeteor({
	context,
	glow,
	meteor,
	shower,
}: {
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	meteor: Meteor
	shower: MeteorShower
}) {
	const { age, brightness, directionX, directionY, length, life } = meteor
	const progress = clamp(age / life)
	const headDistance = length * (1 - (1 - progress) ** 1.7)
	const fade =
		age > life
			? smoothstep(1 - (age - life) / FADE_SECONDS)
			: smoothstep(age / 0.35)
	const tailDistance =
		Math.max(0, headDistance - length * 0.75) + (1 - fade) * length * 0.3
	const headX = meteor.x + directionX * headDistance
	const headY = meteor.y + directionY * headDistance
	const tailX = meteor.x + directionX * tailDistance
	const tailY = meteor.y + directionY * tailDistance
	if (shower.train && meteor.trainLife && age > life * 0.6) {
		drawTrain({ color: shower.train.color, context, headDistance, meteor })
	}

	const color = toRgb(shower.color)
	const streak = context.createLinearGradient(tailX, tailY, headX, headY)
	streak.addColorStop(0, toCss(color, 0))
	streak.addColorStop(0.7, toCss(color, 0.42 * brightness * fade))
	streak.addColorStop(1, `rgba(255,255,255,${brightness * fade})`)
	context.globalAlpha = 1
	context.strokeStyle = streak
	context.lineWidth = 0.8 + brightness * 1.3
	context.lineCap = 'round'
	context.beginPath()
	context.moveTo(tailX, tailY)
	context.lineTo(headX, headY)
	context.stroke()

	const flare = Math.sin(clamp(progress * 0.86 + 0.14) * Math.PI) ** 0.5
	drawGlow(context, glow, {
		alpha: 0.7 * brightness * flare * fade,
		radius: 5 + brightness * 9,
		x: headX,
		y: headY,
	})
}

/** The glowing trail that a bright meteor leaves, drifting as it fades. */
function drawTrain({
	color,
	context,
	headDistance,
	meteor,
}: {
	color: string
	context: CanvasRenderingContext2D
	headDistance: number
	meteor: Meteor
}) {
	const { age, brightness, directionX, directionY, length, life, trainLife } =
		meteor
	const { x, y } = meteor
	context.globalAlpha =
		0.24 * brightness * clamp(1 - (age - life) / (trainLife + 0.6))
	context.strokeStyle = color
	context.lineWidth = 2.2 + (age - life) * 1.4
	context.lineCap = 'round'
	context.beginPath()
	context.moveTo(x + directionX * length * 0.25, y + directionY * length * 0.25)
	context.quadraticCurveTo(
		x + directionX * length * 0.55 + age * 2,
		y + directionY * length * 0.55 - age * 3,
		x + directionX * headDistance * 0.9,
		y + directionY * headDistance * 0.9,
	)
	context.stroke()
}
