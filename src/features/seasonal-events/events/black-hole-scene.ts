import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import { clamp, createRandom, lerp, smoothstep } from '../scene-kit/drawing'
import {
	type BlackHoleView,
	createBlackHoleRenderer,
} from './black-hole-renderer'

type NoiseGrid = { cells: number; values: Float32Array }

const NOISE_SIZE = 64
const NOISE_SEED = 404
const NOISE_ROWS_PER_SLICE = 16

const CENTER_X = 0.86
const COMPACT_CENTER_X = 0.76
const CENTER_Y = 0.74
const FIELD_OF_VIEW = 0.325
const CAMERA_DISTANCE = 8
const CAMERA_HEIGHT = 0.52
const ROLL = (22.5 * Math.PI) / 180

// The gas starts partway through its cycle, and turns slowly.
const START_TIME = 30
const TIME_SCALE = 0.16

/** A black hole low in one corner, circled by a deep disk of glowing gas. */
export function* createBlackHoleScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, pixelRatio, width } = stage
	const noise = yield* createGasNoise()
	yield

	const renderer = createBlackHoleRenderer({
		height: Math.round(height * pixelRatio),
		noise,
		noiseSize: NOISE_SIZE,
		view: getView(stage),
		width: Math.round(width * pixelRatio),
	})

	return {
		dispose: renderer.dispose,
		draw: ({ context, time }) => {
			const image = renderer.render(START_TIME + time * TIME_SCALE)
			if (image) context.drawImage(image, 0, 0, width, height)
			else context.clearRect(0, 0, width, height)
		},
	}
}

/** Tiling 3D noise: two soft channels, and two finer ones. */
function* createGasNoise(): Generator<undefined, Uint8Array, undefined> {
	const random = createRandom(NOISE_SEED)
	const [broad, medium, fine, finest] = [4, 8, 16, 32].map((cells) => ({
		cells,
		values: Float32Array.from({ length: cells ** 3 }, () => random()),
	}))
	const data = new Uint8Array(NOISE_SIZE ** 3 * 4)
	let index = 0
	for (let z = 0; z < NOISE_SIZE; z += 1) {
		for (let y = 0; y < NOISE_SIZE; y += 1) {
			if (y % NOISE_ROWS_PER_SLICE === 0) yield
			for (let x = 0; x < NOISE_SIZE; x += 1) {
				const a = sampleNoise(broad, x, y, z)
				const b = sampleNoise(medium, x, y, z)
				const c = sampleNoise(fine, x, y, z)
				const d = sampleNoise(finest, x, y, z)
				data[index] = toNoiseByte(a * 0.5 + b * 0.3 + c * 0.2)
				data[index + 1] = toNoiseByte(b * 0.55 + c * 0.3 + d * 0.15)
				data[index + 2] = toNoiseByte(c * 0.6 + d * 0.4)
				data[index + 3] = toNoiseByte(d * 0.8 + a * 0.2)
				index += 4
			}
		}
	}
	return data
}

function getView({ height, isCompact, width }: SceneStage): BlackHoleView {
	return {
		cameraDistance: CAMERA_DISTANCE,
		cameraHeight: CAMERA_HEIGHT,
		centerX: isCompact ? COMPACT_CENTER_X : CENTER_X,
		centerY: CENTER_Y,
		// A tall phone screen needs a wider view to keep the disk in the frame.
		fieldOfView: isCompact
			? FIELD_OF_VIEW / Math.min(1, width / height)
			: FIELD_OF_VIEW,
		roll: ROLL,
	}
}

function sampleNoise(
	{ cells, values }: NoiseGrid,
	x: number,
	y: number,
	z: number,
): number {
	const gridX = (x / NOISE_SIZE) * cells
	const gridY = (y / NOISE_SIZE) * cells
	const gridZ = (z / NOISE_SIZE) * cells
	const left = Math.floor(gridX)
	const top = Math.floor(gridY)
	const front = Math.floor(gridZ)
	const blendX = smoothstep(gridX - left)
	const blendY = smoothstep(gridY - top)
	const at = (right: number, down: number, back: number) =>
		values[
			(((front + back) % cells) * cells + ((top + down) % cells)) * cells +
				((left + right) % cells)
		]
	const samplePlane = (back: number) =>
		lerp(
			lerp(at(0, 0, back), at(1, 0, back), blendX),
			lerp(at(0, 1, back), at(1, 1, back), blendX),
			blendY,
		)
	return lerp(samplePlane(0), samplePlane(1), smoothstep(gridZ - front))
}

function toNoiseByte(value: number): number {
	return 255 * clamp((value - 0.5) * 1.55 + 0.5)
}
