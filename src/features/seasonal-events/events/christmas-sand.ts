import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	createLayer,
	createRandom,
	lerp,
	smoothstep,
} from '../scene-kit/drawing'

export type ChristmasSand = {
	canvas: HTMLCanvasElement
	/** Where the sand starts, in stage units. It reaches the bottom. */
	top: number
}

type ValueNoise = {
	/** Layered noise, for shapes with both large and small features. */
	getDetailed: (x: number, y: number) => number
	getSmooth: (x: number, y: number) => number
}

// The sand is soft, so it needs no more pixels than this per stage unit.
const MAX_PIXEL_RATIO = 1.25
const ROWS_PER_SLICE = 6
const NOISE_SIZE = 128
const NOISE_MASK = NOISE_SIZE - 1

/** Shades the beach point by point, so the wet edge really mirrors the sky. */
export function* createChristmasSand({
	beachUnit,
	getShoreY,
	horizon,
	sky,
	stage,
}: {
	beachUnit: number
	getShoreY: (x: number) => number
	horizon: number
	/** The whole stage, already painted down to the horizon. */
	sky: HTMLCanvasElement
	stage: SceneStage
}): Generator<undefined, ChristmasSand, undefined> {
	const { height, unit, width } = stage
	const top = Math.floor(
		Math.min(getShoreY(0), getShoreY(width), getShoreY(width / 2)) - 14 * unit,
	)
	const scale = Math.min(MAX_PIXEL_RATIO, stage.pixelRatio)
	const columns = Math.round(width * scale)
	const rows = Math.round((height - top) * scale)
	const reflection = readReflection({ columns, horizon, scale, sky, stage })
	yield

	const noise = createValueNoise(17)
	const { canvas, context } = createLayer({ height: rows, width: columns })
	const image = context.createImageData(columns, rows)
	const pixels = image.data
	const shoreline = Float32Array.from({ length: columns }, (_, column) =>
		getShoreY(column / scale),
	)
	for (let row = 0; row < rows; row += 1) {
		if (row % ROWS_PER_SLICE === 0) yield
		const y = top + row / scale
		const depth = (y - horizon) / (height - horizon)
		const distance = 15 / depth
		const nearShade = clamp(depth) ** 0.8
		const reflectedRow = clamp(
			Math.round(((2 * horizon - y) / horizon) * reflection.height),
			0,
			reflection.height - 1,
		)
		for (let column = 0; column < columns; column += 1) {
			const x = column / scale
			const below = y - shoreline[column]
			if (below < -3 * unit) continue
			const across = (x - width * 0.4) / (beachUnit * 90 * depth)
			// Wet along the water's edge, and dry above it.
			const fray =
				(noise.getDetailed(across * 0.42 + 20, distance * 0.62) - 0.5) * 62
			const wetness =
				(1 - smoothstep((below / beachUnit - 24 + fray) / 44)) * 0.94
			// Sand the last few waves reached is still damp, so it is darker.
			const damp = 1 - smoothstep((below / beachUnit - 48 + fray) / 60)
			const lumps =
				(noise.getDetailed(across * 1.1, distance * 1.3) - 0.5) * 0.17 +
				(noise.getSmooth(
					across * 2.4 + noise.getSmooth(across, distance) * 2,
					distance * 5,
				) -
					0.5) *
					0.07
			const afterglow = Math.exp(-(((x / width - 0.4) / 0.34) ** 2)) * 0.2
			const light = (1 + lumps + afterglow) * (1 - damp * 0.27)
			const mirroring = wetness * 0.86
			const source =
				(reflectedRow * reflection.width +
					Math.min(reflection.width - 1, column >> 2)) *
				4
			const target = (row * columns + column) * 4
			pixels[target] = lerp(
				lerp(178, 84, nearShade) * light,
				reflection.data[source] * 0.93,
				mirroring,
			)
			pixels[target + 1] = lerp(
				lerp(127, 58, nearShade) * light,
				reflection.data[source + 1] * 0.9,
				mirroring,
			)
			pixels[target + 2] = lerp(
				lerp(114, 61, nearShade) * light,
				reflection.data[source + 2] * 0.94,
				mirroring,
			)
			pixels[target + 3] =
				255 * smoothstep((below + 3 * unit) / (7 * unit)) * (1 - wetness * 0.42)
		}
	}
	yield
	context.putImageData(image, 0, 0)
	return { canvas, top }
}

function createValueNoise(seed: number): ValueNoise {
	const random = createRandom(seed)
	const grid = Float32Array.from({ length: NOISE_SIZE * NOISE_SIZE }, () =>
		random(),
	)
	const getSmooth = (x: number, y: number) => {
		const column = Math.floor(x)
		const row = Math.floor(y)
		const blendX = smoothstep(x - column)
		const blendY = smoothstep(y - row)
		const left = column & NOISE_MASK
		const right = (column + 1) & NOISE_MASK
		const upper = (row & NOISE_MASK) * NOISE_SIZE
		const lower = ((row + 1) & NOISE_MASK) * NOISE_SIZE
		return lerp(
			lerp(grid[upper + left], grid[upper + right], blendX),
			lerp(grid[lower + left], grid[lower + right], blendX),
			blendY,
		)
	}
	return {
		getDetailed: (x, y) =>
			getSmooth(x, y) * 0.54 +
			getSmooth(x * 2.1 + 7, y * 2.1) * 0.29 +
			getSmooth(x * 4.3, y * 4.3 + 3) * 0.17,
		getSmooth,
	}
}

/** The sky above the horizon, small enough to look blurred in wet sand. */
function readReflection({
	columns,
	horizon,
	scale,
	sky,
	stage,
}: {
	columns: number
	horizon: number
	scale: number
	sky: HTMLCanvasElement
	stage: SceneStage
}): ImageData {
	const { canvas, context } = createLayer({
		height: (horizon * scale) / 2,
		width: columns / 4,
	})
	context.drawImage(
		sky,
		0,
		0,
		sky.width,
		(sky.height * horizon) / stage.height,
		0,
		0,
		canvas.width,
		canvas.height,
	)
	return context.getImageData(0, 0, canvas.width, canvas.height)
}
