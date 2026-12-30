import type { SceneMoment, SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createCloudTexture,
	createLayer,
	createRandom,
	createVerticalGradient,
	lerp,
	mixColors,
	smoothstep,
	TAU,
	toCss,
	toHex,
	toRgb,
} from '../scene-kit/drawing'

type Handful = {
	/** Leans the throw left or right of straight up, in radians. */
	lean: number
	thrownAt: number
	/** A fraction of the stage width. */
	x: number
}

type PigmentSprites = { bright: HTMLCanvasElement; shaded: HTMLCanvasElement }

type Puff = {
	angle: number
	isShaded: boolean
	life: number
	rotation: number
	size: number
	speed: number
	spin: number
}

type Speck = {
	angle: number
	life: number
	size: number
	speed: number
	sway: number
}

type Throw = {
	pigmentIndex: number
	puffs: Puff[]
	speckColor: string
	specks: Speck[]
	thrownAt: number
	x: number
	y: number
}

const PIGMENTS = [
	'#e3216f',
	'#f4a814',
	'#1fa37a',
	'#2f6fe4',
	'#8a3fd1',
	'#f0562a',
]

// Three handfuls when the tab opens, and then the air is left to settle.
const HANDFULS: readonly Handful[] = [
	{ lean: 0.16, thrownAt: 1 / 3, x: 0.2 },
	{ lean: -0.2, thrownAt: 11 / 6, x: 0.79 },
	{ lean: 0.05, thrownAt: 10 / 3, x: 0.52 },
]
const THROW_POWER = 0.86
const LANDING_SECONDS = 3

export function* createHoliScene({ stage }: { stage: SceneStage }): SceneSetup {
	const { height, width } = stage
	const background = paintBackground(stage)
	yield

	const sprites: PigmentSprites[] = []
	for (const [index, pigment] of PIGMENTS.entries()) {
		const bright = createCloudTexture({
			cells: 5,
			color: toHex(mixColors(toRgb(pigment), [255, 245, 230], 0.18)),
			cut: 0.4,
			gain: 2.3,
			octaves: 6,
			seed: 70 + index,
			size: 224,
		})
		yield
		const shaded = createCloudTexture({
			color: toHex(mixColors(toRgb(pigment), [14, 8, 26], 0.45)),
			cut: 0.36,
			gain: 2,
			octaves: 6,
			seed: 90 + index,
			size: 224,
		})
		yield
		sprites.push({ bright, shaded })
	}

	const floor = createLayer({ height, width })
	const floorRandom = createRandom(5)
	for (let index = 0; index < 9; index += 1) {
		scatterPowder({
			color: PIGMENTS[index % PIGMENTS.length],
			context: floor.context,
			count: 150,
			random: floorRandom,
			stage,
			x: floorRandom() * width,
		})
	}
	yield

	const random = createRandom(12)
	const throws = HANDFULS.map((handful, pigmentIndex) =>
		createThrow({ handful, pigmentIndex, random, stage }),
	)
	let landedCount = 0

	return {
		draw: ({ age, context, time }) => {
			context.drawImage(background, 0, 0, width, height)
			context.drawImage(floor.canvas, 0, 0, width, height)
			drawSettledPowder({ age, context, sprites, stage, time })
			for (const thrown of throws) {
				if (age <= thrown.thrownAt) continue
				drawThrow({
					context,
					sprites: sprites[thrown.pigmentIndex],
					stage,
					thrown,
					time: age,
				})
			}
			context.globalAlpha = 1
		},
		// Everything in the air follows from the moment. Only the floor remembers.
		step: ({ age }) => {
			while (
				landedCount < throws.length &&
				age - throws[landedCount].thrownAt > LANDING_SECONDS
			) {
				const { pigmentIndex, puffs, x } = throws[landedCount]
				scatterPowder({
					color: PIGMENTS[pigmentIndex],
					context: floor.context,
					count: 170,
					random,
					stage,
					x: x + Math.cos(puffs[0].angle) * 130 * stage.unit,
				})
				landedCount += 1
			}
		},
	}
}

function createThrow({
	handful,
	pigmentIndex,
	random,
	stage,
}: {
	handful: Handful
	pigmentIndex: number
	random: () => number
	stage: SceneStage
}): Throw {
	const { unit } = stage
	const direction = -Math.PI / 2 + handful.lean
	const puffs = Array.from({ length: 17 }, (_, index): Puff => {
		const speed = (0.25 + random() ** 0.7) * 300 * unit * THROW_POWER
		const angle = direction + (random() + random() - 1) * 0.62
		const size = (54 + random() * 96) * unit * (index < 5 ? 1.25 : 1)
		const rotation = random() * TAU
		const spin = (random() - 0.5) * 0.09
		const isShaded = random() <= 0.42
		const life = 13 + random() * 9
		return { angle, isShaded, life, rotation, size, speed, spin }
	}).sort((first, second) => Number(second.isShaded) - Number(first.isShaded))
	const specks = Array.from({ length: 210 }, (): Speck => {
		const angle = direction + (random() + random() - 1) * 0.85
		const speed = (0.3 + random()) * 370 * unit * THROW_POWER
		const size = 0.5 + random() ** 3 * 1.7
		const life = 1.6 + random() * 4.5
		const sway = random() * 9
		return { angle, life, size, speed, sway }
	})
	return {
		pigmentIndex,
		puffs,
		speckColor: toCss(
			mixColors(toRgb(PIGMENTS[pigmentIndex]), [255, 240, 220], 0.25),
		),
		specks,
		thrownAt: handful.thrownAt,
		x: stage.width * handful.x,
		y: stage.height,
	}
}

/** What stays behind: thin veils of color, close to the ground, barely moving. */
function drawSettledPowder({
	age,
	context,
	sprites,
	stage,
	time,
}: SceneMoment & {
	context: CanvasRenderingContext2D
	sprites: readonly PigmentSprites[]
	stage: SceneStage
}) {
	const { height, isCompact, unit, width } = stage
	const calm = smoothstep((age - 3) / 11)
	const veilY = height * (isCompact ? 0.975 : 0.93)
	for (let index = 0; index < 12; index += 1) {
		const size = (150 + (index % 4) * 46) * unit
		const x =
			width * ((index + 0.5) / 12) +
			Math.sin(time * 0.07 + index * 2.1) * 60 * unit
		const y =
			veilY -
			(index % 3) * 22 * unit +
			Math.sin(time * 0.09 + index * 1.3) * 12 * unit
		const { bright, shaded } = sprites[(index * 5) % sprites.length]
		context.globalAlpha =
			calm * (0.36 + 0.08 * Math.sin(time * 0.13 + index * 1.7))
		context.drawImage(
			index % 2 === 0 ? bright : shaded,
			x - size * 1.3,
			y - size * 0.6,
			size * 2.6,
			size * 1.2,
		)
	}

	for (let index = 0; index < 46; index += 1) {
		const fall = (index * 0.618 + time * (0.008 + (index % 5) * 0.002)) % 1
		const size = 0.8 + (index % 4) * 0.35
		context.globalAlpha = calm * 0.6 * Math.sin(fall * Math.PI)
		context.fillStyle = PIGMENTS[index % PIGMENTS.length]
		context.fillRect(
			width * ((index * 0.3819) % 1) + Math.sin(time * 0.3 + index) * 14,
			height * lerp(0.62, 0.99, fall),
			size,
			size,
		)
	}
}

function drawThrow({
	context,
	sprites,
	stage,
	thrown,
	time,
}: {
	context: CanvasRenderingContext2D
	sprites: PigmentSprites
	stage: SceneStage
	thrown: Throw
	time: number
}) {
	const { unit } = stage
	const age = time - thrown.thrownAt
	for (const puff of thrown.puffs) {
		const progress = age / puff.life
		if (progress >= 1) continue
		const distance = getThrowDistance(puff.speed, age)
		const size =
			puff.size * (0.3 + 1.25 * (1 - Math.exp(-age * 1.5)) + age * 0.035)
		context.save()
		context.translate(
			thrown.x +
				Math.cos(puff.angle) * distance +
				Math.sin(time * 0.2 + puff.rotation) * 12 * age * 0.25,
			thrown.y + Math.sin(puff.angle) * distance + age ** 1.35 * 2.4 * unit,
		)
		context.rotate(puff.rotation + puff.spin * age)
		context.globalAlpha =
			(puff.isShaded ? 0.62 : 0.46) *
			(1 - smoothstep(progress)) *
			smoothstep(age * 7)
		context.drawImage(
			puff.isShaded ? sprites.shaded : sprites.bright,
			-size,
			-size,
			size * 2,
			size * 2,
		)
		context.restore()
	}

	context.fillStyle = thrown.speckColor
	for (const speck of thrown.specks) {
		const progress = age / speck.life
		if (progress >= 1) continue
		const distance = getThrowDistance(speck.speed, age)
		context.globalAlpha = (1 - progress) * 0.8
		context.fillRect(
			thrown.x +
				Math.cos(speck.angle) * distance +
				Math.sin(time * 0.6 + speck.sway) * age * 3,
			thrown.y +
				Math.sin(speck.angle) * distance +
				age * age * (5 + speck.size * 8) * unit,
			speck.size,
			speck.size,
		)
	}
}

/** Powder leaves the hand fast, then the air stops it almost at once. */
function getThrowDistance(speed: number, age: number): number {
	return (speed * (1 - Math.exp(-age * 1.7))) / 1.35
}

function paintBackground(stage: SceneStage): HTMLCanvasElement {
	return bakeLayer({
		paint: (context) => {
			context.fillStyle = createVerticalGradient({
				bottom: stage.height,
				context,
				stops: [
					[0, '#0f0e18'],
					[0.6, '#17131f'],
					[1, '#1f1822'],
				],
				top: 0,
			})
			context.fillRect(0, 0, stage.width, stage.height)
		},
		stage,
	})
}

/** Grains of one color, lying in a drift along the bottom edge. */
function scatterPowder({
	color,
	context,
	count,
	random,
	stage,
	x,
}: {
	color: string
	context: CanvasRenderingContext2D
	count: number
	random: () => number
	stage: SceneStage
	x: number
}) {
	const { height, unit } = stage
	context.fillStyle = color
	for (let index = 0; index < count; index += 1) {
		context.globalAlpha = 0.12 + random() * 0.4
		const size = 0.4 + random() ** 3 * 1.7
		const offsetX = (random() + random() + random() - 1.5) * 210 * unit
		const offsetY = random() ** 2.4 * 34 * unit
		context.fillRect(x + offsetX, height - offsetY, size * 1.6, size)
	}
}
