import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	createLayer,
	createRandom,
	getDrift,
	lerp,
	smoothstep,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

export type Rain = {
	/** Everything behind the branch. */
	drawFar: (params: RainFrame) => void
	/** Rain in front of the branch, close enough to be out of focus. */
	drawNear: (params: RainFrame) => void
}

type Drop = {
	/** A fraction of the way down when the scene starts. */
	start: number
	/** Varies the size and speed of each drop a little. */
	variation: number
	x: number
}

type RainFrame = { context: CanvasRenderingContext2D; time: number }

/** One distance from the viewer. */
type RainLayer = {
	alpha: number
	/** The number of drops on a stage of the reference size. */
	count: number
	length: number
	/** Stage units per second. */
	speed: number
	width: number
}

const FAR_LAYERS: readonly RainLayer[] = [
	{ alpha: 0.32, count: 620, length: 19, speed: 215, width: 1.4 },
	{ alpha: 0.42, count: 170, length: 38, speed: 330, width: 1.7 },
]
const NEAR_LAYERS: readonly RainLayer[] = [
	{ alpha: 0.13, count: 16, length: 74, speed: 500, width: 3.2 },
]

const COLOR = '#b4c8d6'
const REFERENCE_AREA = 1280 * 764
const SLANT = -0.075
/** Moves each drop to a new place every time it falls. */
const GOLDEN_RATIO = 0.618

/**
 * Rain at night is hardly there until light catches it. So the drops are many
 * and faint, and only brighten in front of the pale sky behind the branch.
 */
export function createRain(stage: SceneStage): Rain {
	const random = createRandom(31)
	const sprite = createDropSprite()
	const scatter = (layers: readonly RainLayer[]) =>
		layers.map((layer) => ({
			drops: createDrops({ count: layer.count, random, stage }),
			layer,
		}))
	const far = scatter(FAR_LAYERS)
	const near = scatter(NEAR_LAYERS)
	const draw = (layers: typeof far, { context, time }: RainFrame) => {
		context.save()
		// Lean everything together, as one wind would.
		const slant = SLANT + 0.018 * getDrift(time * 0.07)
		context.transform(1, 0, slant, 1, 0, 0)
		for (const { drops, layer } of layers) {
			drawLayer({ context, drops, layer, sprite, stage, time })
		}
		context.restore()
	}
	return {
		drawFar: (frame) => draw(far, frame),
		drawNear: (frame) => draw(near, frame),
	}
}

const createDrops = ({
	count,
	random,
	stage: { height, width },
}: {
	count: number
	random: () => number
	stage: SceneStage
}): Drop[] =>
	Array.from(
		{ length: Math.round((count * width * height) / REFERENCE_AREA) },
		() => ({ start: random(), variation: random(), x: random() }),
	)

/** A soft streak, brightest near its lower end and fading out at both. */
function createDropSprite(): HTMLCanvasElement {
	const { canvas, context } = createLayer({ height: 64, width: 8 })
	const color = toRgb(COLOR)
	for (let y = 0; y < 64; y += 1) {
		const along = (y + 0.5) / 64
		const brightness = smoothstep(along / 0.8) * smoothstep((1 - along) / 0.14)
		for (let x = 0; x < 8; x += 1) {
			const across = Math.abs(x - 3.5) / 4
			context.fillStyle = toCss(color, brightness * (1 - across) ** 1.4)
			context.fillRect(x, y, 1, 1)
		}
	}
	return canvas
}

function drawLayer({
	context,
	drops,
	layer: { alpha, length, speed, width },
	sprite,
	stage,
	time,
}: {
	context: CanvasRenderingContext2D
	drops: readonly Drop[]
	layer: RainLayer
	sprite: HTMLCanvasElement
	stage: SceneStage
	time: number
}) {
	const size = Math.sqrt(stage.unit)
	const span = stage.height + length * 2
	// The slant moves drops left as they fall, so start some past the edge.
	const reach = stage.width + stage.height * 0.12
	for (const { start, variation, x: startX } of drops) {
		const fall =
			start + (time * speed * size * lerp(0.86, 1.14, variation)) / span
		const turn = Math.floor(fall)
		const x = ((startX + turn * GOLDEN_RATIO) % 1) * reach
		const y = (fall - turn) * span - length
		const brightness = alpha * getLight({ stage, x, y })
		if (brightness < 0.006) continue
		const dropLength = length * size * lerp(0.7, 1.3, variation)
		context.globalAlpha = brightness * lerp(1, 0.55, variation)
		context.drawImage(sprite, x, y - dropLength, width * size, dropLength)
	}
	context.globalAlpha = 1
}

/** From nearly nothing in the dark to 1 in front of the brightest sky. */
function getLight({
	stage: { height, width },
	x,
	y,
}: {
	stage: SceneStage
	x: number
	y: number
}): number {
	const distance = Math.hypot(
		(x / width - 0.88) * 1.05,
		(y / height - 0.24) * 0.66,
	)
	const mist = 0.26 * smoothstep((y / height - 0.4) / 0.5)
	return clamp(0.16 + mist + 0.84 * smoothstep(1 - distance / 0.54))
}
