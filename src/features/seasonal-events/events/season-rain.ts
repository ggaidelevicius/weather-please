import type { SceneStage } from '../scene-kit/scene'
import type { SeasonGround } from './season-land'

import {
	clamp,
	createCloudTexture,
	createGlow,
	createHaze,
	createLayer,
	createRandom,
	drawGlow,
	lerp,
	smoothstep,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'
import { FLAME_LEVEL, type SeasonLantern } from './season-lantern'

type DrawRain = (params: {
	context: CanvasRenderingContext2D
	time: number
}) => void

type Drop = {
	/** Nearer drops are longer, faster, and softer. */
	nearness: number
	x: number
	y: number
}

const CLOUD_COUNT = 46
const MIST_COUNT = 7
const LANTERN_DROP_COUNT = 44
const GLINT_COUNT = 40

/** How far the wind carries rain sideways as it falls. */
const SLANT = 0.07

const SHAFT_COUNT = 5
const SHAFT_WIDTH = 300
const SHAFT_HEIGHT = 200
const SHAFT_FIBRES = 260

/** Fine rain in front of everything, and drops lit up by the lantern. */
export function createRain({
	ground,
	lantern,
	stage,
}: {
	ground: SeasonGround
	lantern: SeasonLantern
	stage: SceneStage
}): DrawRain {
	const { height, isCompact, unit, width } = stage
	const random = createRandom(12)
	const streak = createStreak('#c9d6e2')
	const litStreak = createStreak('#ffd59a')
	const glintGlow = createGlow('#ffdca6', 1.3)
	const reach = width + height * SLANT
	const drops: Drop[] = Array.from({ length: isCompact ? 260 : 640 }, () => {
		const x = random() * reach
		const y = random()
		const nearness = random() ** 2.4
		return { nearness, x, y }
	})
	const glints = Array.from({ length: GLINT_COUNT }, () => {
		const angle = random() * TAU
		const distance = random() ** 0.8
		const x = lantern.x + Math.cos(angle) * distance * 130 * unit
		const down = Math.abs(Math.sin(angle)) * distance * 36 * unit
		const phase = random() * TAU
		return { distance, phase, x, y: ground.getY(x) + down - 3 * unit }
	})

	return ({ context, time }) => {
		context.save()
		context.transform(1, 0, -SLANT, 1, 0, 0)
		for (const { nearness, x, y } of drops) {
			const length = (8 + nearness * 30) * unit
			const speed = (150 + nearness * 300) * unit
			const span = height + length * 2
			const top = ((y * span + time * speed) % span) - length
			// Far rain lands on the hill, and near rain falls past it.
			const landing =
				ground.getY(clamp(x - top * SLANT, 0, width)) + nearness * 130 * unit
			if (top + length > landing) continue
			const level = top / height
			const gust = 0.68 + 0.32 * Math.sin(x * 0.006 + time * 0.22 + y * 3)
			// It mostly shows against the pale sky low down.
			const visibility = 0.3 + 0.7 * Math.exp(-(((level - 0.72) / 0.24) ** 2))
			context.globalAlpha = lerp(0.42, 0.2, nearness) * visibility * gust
			const breadth = (1.1 + nearness * 1.3) * unit ** 0.5
			context.drawImage(streak, x - breadth / 2, top, breadth, length)
		}
		context.restore()

		context.globalCompositeOperation = 'lighter'
		const flameY = lantern.y - lantern.height * FLAME_LEVEL
		for (let index = 0; index < LANTERN_DROP_COUNT; index += 1) {
			const pace = 0.62 + (index % 5) * 0.05
			const fall = (index * 0.618 + time * pace) % 1
			// Each time round, a drop comes down somewhere else.
			const round = Math.floor(index * 0.618 + time * pace)
			const across = ((index * 0.7548 + round * 0.413) % 1) * 2 - 1
			const x = lantern.x + across * 105 * unit - fall * SLANT * 140 * unit
			const y = flameY + lerp(-118, 22, fall) * unit
			const distance = Math.hypot(x - lantern.x, y - flameY) / (112 * unit)
			if (distance > 1) continue
			context.globalAlpha = 0.6 * (1 - distance) ** 1.5
			context.drawImage(
				litStreak,
				x,
				y - 11 * unit,
				1.5 * unit ** 0.5,
				11 * unit,
			)
		}
		for (const { distance, phase, x, y } of glints) {
			drawGlow(context, glintGlow, {
				alpha:
					(1 - distance * 0.8) * clamp(Math.sin(time * 0.7 + phase)) ** 6 * 0.8,
				radius: 2.3 * unit,
				x,
				y,
			})
		}
		context.globalCompositeOperation = 'source-over'
		context.globalAlpha = 1
	}
}

/** Mist drifting through the valley, behind the hill the tree stands on. */
export function createRainMist({
	ground,
	stage,
}: {
	ground: SeasonGround
	stage: SceneStage
}): DrawRain {
	const { height, unit, width } = stage
	const haze = tint({ color: '#8c9fae', texture: createHaze() })
	const getMistPath = (context: CanvasRenderingContext2D) => {
		context.beginPath()
		context.moveTo(-4, 0)
		for (let x = -4; x <= width + 8; x += 8) context.lineTo(x, ground.getY(x))
		context.lineTo(width + 8, 0)
		context.closePath()
	}
	return ({ context, time }) => {
		context.save()
		getMistPath(context)
		context.clip()
		for (let index = 0; index < MIST_COUNT; index += 1) {
			const isLow = index % 2 === 0
			const mistWidth = (isLow ? 640 : 460) * unit
			const mistHeight = (isLow ? 74 : 104) * unit
			const span = width + mistWidth
			const drift = (index * 0.271 * span + time * (3 + index * 0.6)) % span
			// It fades in and out at the sides of the stage.
			context.globalAlpha =
				(isLow ? 0.85 : 0.5) * (0.8 + 0.2 * Math.sin(time * 0.13 + index * 2))
			context.drawImage(
				haze,
				drift - mistWidth,
				height * (ground.level - (isLow ? 0.012 : 0.062)) - mistHeight / 2,
				mistWidth,
				mistHeight,
			)
		}
		context.restore()
	}
}

/** Showers crossing the sky a long way off. */
export function* createRainShafts(
	stage: SceneStage,
): Generator<undefined, DrawRain, undefined> {
	const { height, unit, width } = stage
	const shafts: HTMLCanvasElement[] = []
	for (const seed of [3, 8]) {
		shafts.push(paintShaft(seed))
		yield
	}
	const shaftWidth = 430 * unit
	const span = width + shaftWidth * 1.6
	return ({ context, time }) => {
		context.save()
		context.imageSmoothingQuality = 'high'
		for (let index = 0; index < SHAFT_COUNT; index += 1) {
			const place = ((index * 0.236 + 0.12) * span + time * 2.4) % span
			const x = place - shaftWidth * 1.1
			const scale = 0.75 + ((index * 0.37) % 1) * 0.6
			const edge = smoothstep(
				Math.min(place, span - place) / (shaftWidth * 0.4),
			)
			context.globalAlpha = edge * (0.42 + 0.12 * Math.sin(time * 0.05 + index))
			context.drawImage(
				shafts[index % shafts.length],
				x,
				height * 0.36,
				shaftWidth * scale,
				height * 0.5,
			)
		}
		context.restore()
		context.globalAlpha = 1
	}
}

/** A low lid of cloud, with the last light of the day showing under it. */
export function* paintRainClouds({
	context,
	stage,
}: {
	context: CanvasRenderingContext2D
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const { height, unit, width } = stage
	const random = createRandom(23)
	const textures: HTMLCanvasElement[] = []
	for (const seed of [31, 58, 90]) {
		textures.push(
			createCloudTexture({ cells: 4, cut: 0.34, gain: 1.5, seed, size: 256 }),
		)
		yield
	}
	const dark = textures.map((texture) => tint({ color: '#080c13', texture }))
	const pale = textures.map((texture) => tint({ color: '#5f7488', texture }))
	yield

	const lastLight = createGlow('#e9b18a', 0.9)
	context.globalCompositeOperation = 'lighter'
	context.globalAlpha = 0.34
	context.drawImage(
		lastLight,
		-width * 0.2,
		height * 0.69,
		width * 1.05,
		height * 0.27,
	)
	context.globalAlpha = 0.3
	context.drawImage(
		lastLight,
		-width * 0.05,
		height * 0.775,
		width * 0.74,
		height * 0.09,
	)
	context.globalCompositeOperation = 'source-over'

	context.imageSmoothingQuality = 'high'
	for (let index = 0; index < CLOUD_COUNT; index += 1) {
		// Clouds look flatter and closer together towards the horizon.
		const descent = (index + random()) / CLOUD_COUNT
		const cloudWidth = lerp(760, 330, descent) * (0.7 + random() * 0.6) * unit
		const cloudHeight = lerp(270, 34, descent ** 0.7) * unit
		const x = random() * (width + cloudWidth) - cloudWidth
		const y = height * lerp(-0.12, 0.74, descent) - cloudHeight * 0.3
		const variant = Math.floor(random() * textures.length)
		context.globalAlpha = lerp(0.6, 0.4, descent)
		context.drawImage(dark[variant], x, y, cloudWidth, cloudHeight)
		// Light catches the edge that faces the horizon.
		context.globalAlpha = 0.13 + random() * 0.12
		context.drawImage(
			pale[variant],
			x + cloudWidth * 0.06,
			y + cloudHeight * 0.3,
			cloudWidth * 0.9,
			cloudHeight * 0.72,
		)
		if (index % 12 === 11) yield
	}
	context.globalAlpha = 1
}

/** One raindrop, blurred along its fall and soft at both ends. */
function createStreak(color: string): HTMLCanvasElement {
	const { canvas, context } = createLayer({ height: 64, width: 6 })
	const rgb = toRgb(color)
	const fall = context.createLinearGradient(0, 0, 0, 64)
	fall.addColorStop(0, toCss(rgb, 0))
	fall.addColorStop(0.7, toCss(rgb, 0.8))
	fall.addColorStop(0.92, toCss(rgb, 1))
	fall.addColorStop(1, toCss(rgb, 0))
	context.fillStyle = fall
	context.fillRect(0, 0, 6, 64)
	context.globalCompositeOperation = 'destination-in'
	const across = context.createLinearGradient(0, 0, 6, 0)
	across.addColorStop(0, 'rgba(0,0,0,0)')
	across.addColorStop(0.5, '#000')
	across.addColorStop(1, 'rgba(0,0,0,0)')
	context.fillStyle = across
	context.fillRect(0, 0, 6, 64)
	return canvas
}

/** Many faint threads of rain, thickest in the middle of the shower. */
function paintShaft(seed: number): HTMLCanvasElement {
	const random = createRandom(seed)
	const { canvas, context } = createLayer({
		height: SHAFT_HEIGHT * 2,
		width: SHAFT_WIDTH * 2,
	})
	context.scale(2, 2)
	// Painted strongly and shown faintly, or rounding would tint the colour.
	const streak = createStreak('#ffffff')
	for (let index = 0; index < SHAFT_FIBRES; index += 1) {
		const across = (random() + random() + random()) / 1.5 - 1
		const x = SHAFT_WIDTH * (0.54 + across * 0.44)
		const breadth = 14 + random() ** 1.5 * 60
		const top = SHAFT_HEIGHT * random() * 0.5
		context.globalAlpha = 0.025 + random() * 0.05
		context.setTransform(2, 0, -0.6, 2, 0.3 * SHAFT_HEIGHT, 0)
		context.drawImage(
			streak,
			x - breadth / 2,
			top - SHAFT_HEIGHT * 0.2,
			breadth,
			SHAFT_HEIGHT * (0.8 + random() * 0.4),
		)
	}
	context.setTransform(2, 0, 0, 2, 0, 0)
	context.globalAlpha = 1
	context.globalCompositeOperation = 'destination-in'
	const fade = context.createLinearGradient(0, 0, 0, SHAFT_HEIGHT)
	fade.addColorStop(0, 'rgba(0,0,0,0)')
	fade.addColorStop(0.2, 'rgba(0,0,0,.16)')
	fade.addColorStop(0.55, '#000')
	fade.addColorStop(0.8, '#000')
	fade.addColorStop(1, 'rgba(0,0,0,0)')
	context.fillStyle = fade
	context.fillRect(0, 0, SHAFT_WIDTH, SHAFT_HEIGHT)
	const sides = context.createLinearGradient(0, 0, SHAFT_WIDTH, 0)
	sides.addColorStop(0, 'rgba(0,0,0,0)')
	sides.addColorStop(0.35, '#000')
	sides.addColorStop(0.65, '#000')
	sides.addColorStop(1, 'rgba(0,0,0,0)')
	context.fillStyle = sides
	context.fillRect(0, 0, SHAFT_WIDTH, SHAFT_HEIGHT)
	return tint({ color: '#63778a', texture: canvas })
}

function tint({
	color,
	texture,
}: {
	color: string
	texture: HTMLCanvasElement
}): HTMLCanvasElement {
	const { canvas, context } = createLayer(texture)
	context.drawImage(texture, 0, 0)
	context.globalCompositeOperation = 'source-in'
	context.fillStyle = color
	context.fillRect(0, 0, canvas.width, canvas.height)
	return canvas
}
