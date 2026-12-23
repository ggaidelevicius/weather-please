import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	type Color,
	createLayer,
	lerp,
	mixColors,
	toRgb,
} from '../scene-kit/drawing'

/** A flat piece of clothing, with its corners rounded by `radius`. */
type Cloth = { points: readonly Point[]; radius: number }

type Figure = { canvas: HTMLCanvasElement; height: number }

/** A tapered limb. Positions are fractions of the figure's height. */
type Limb = readonly [
	fromX: number,
	fromY: number,
	fromRadius: number,
	toX: number,
	toY: number,
	toRadius: number,
]

type Point = readonly [x: number, y: number]

type Pose = readonly (Cloth | Limb)[]

const HEAD_LOOKING_UP: Pose = [
	[0.052, 0.93, 0.05, 0.04, 0.942, 0.05],
	[0.1, 0.962, 0.009, 0.088, 0.958, 0.014],
	[0, 0.815, 0.046, 0.032, 0.888, 0.041],
]

const MAN_IN_ROBE: Pose = [
	...HEAD_LOOKING_UP,
	// Cap.
	{
		points: [
			[-0.002, 0.95],
			[0.072, 0.975],
			[0.062, 0.99],
			[-0.006, 0.97],
		],
		radius: 0.012,
	},
	// Robe.
	{
		points: [
			[-0.062, 0.795],
			[-0.02, 0.83],
			[0.03, 0.82],
			[0.054, 0.77],
			[0.056, 0.6],
			[0.07, 0.35],
			[0.096, 0.055],
			[-0.1, 0.05],
			[-0.084, 0.35],
			[-0.072, 0.6],
		],
		radius: 0.009,
	},
	[-0.02, 0.77, 0.038, -0.078, 0.63, 0.034],
	[-0.078, 0.63, 0.034, -0.082, 0.5, 0.027],
	[-0.05, 0.022, 0.02, 0, 0.016, 0.014],
	[0.05, 0.022, 0.02, 0.118, 0.016, 0.014],
]

const WOMAN_IN_ABAYA: Pose = [
	[0.04, 0.925, 0.055, 0.03, 0.94, 0.056],
	[0.094, 0.955, 0.009, 0.082, 0.95, 0.014],
	// Headscarf.
	{
		points: [
			[-0.028, 0.95],
			[-0.044, 0.87],
			[-0.078, 0.78],
			[-0.07, 0.72],
			[0.05, 0.73],
			[0.06, 0.82],
			[0.076, 0.9],
		],
		radius: 0.01,
	},
	// Abaya.
	{
		points: [
			[-0.074, 0.79],
			[0.052, 0.78],
			[0.062, 0.6],
			[0.088, 0.35],
			[0.13, 0.03],
			[-0.13, 0.022],
			[-0.1, 0.35],
			[-0.08, 0.6],
		],
		radius: 0.01,
	},
	[0, 0.75, 0.042, 0.058, 0.61, 0.038],
	[0.058, 0.61, 0.038, 0.13, 0.545, 0.03],
	[0.14, 0.54, 0.016, 0.16, 0.53, 0.012],
]

const CHILD_POINTING: Pose = [
	[0.05, 0.88, 0.076, 0.04, 0.9, 0.076],
	[-0.005, 0.905, 0.07, 0, 0.87, 0.068],
	[0.125, 0.922, 0.012, 0.11, 0.918, 0.018],
	[0.012, 0.72, 0.04, 0.026, 0.82, 0.042],
	// Tunic.
	{
		points: [
			[-0.078, 0.725],
			[0.075, 0.725],
			[0.084, 0.5],
			[0.125, 0.17],
			[-0.125, 0.16],
			[-0.092, 0.5],
		],
		radius: 0.012,
	},
	// The arm raised towards the moon.
	[0.02, 0.69, 0.046, 0.145, 0.75, 0.04],
	[0.145, 0.75, 0.038, 0.258, 0.885, 0.026],
	[0.262, 0.89, 0.018, 0.3, 0.935, 0.009],
	[-0.03, 0.68, 0.046, -0.085, 0.5, 0.036],
	[-0.05, 0.2, 0.036, -0.052, 0.05, 0.03],
	[-0.052, 0.034, 0.03, 0.02, 0.024, 0.02],
	[0.052, 0.2, 0.036, 0.056, 0.05, 0.03],
	[0.056, 0.034, 0.03, 0.13, 0.024, 0.02],
]

// The part of a pose that is drawn, as fractions of the figure's height.
const LEFT = -0.42
const RIGHT = 0.62
const TOP = 1.08
const DEPTH = 1.12
const PIXELS_PER_UNIT = 2.5
// How softly neighboring limbs melt into each other.
const BLEND = 0.011
const ROWS_PER_SLICE = 12

const CLOTHING = toRgb('#07070d')
const DUSK_RIM = toRgb('#e09a7e')
// Points towards the light.
const DUSK_LIGHT: Point = [0.92, 0.4]
/** Three people on the nearest roof. Phones only have room for two. */
export function* paintFamily({
	context,
	height,
	size,
	stage,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	/** The height of the tallest of them. */
	height: number
	/** One reference unit, for the gaps between them. */
	size: number
	stage: SceneStage
	x: number
	y: number
}): Generator<undefined, void, undefined> {
	const man = yield* createFigure({ height, pose: MAN_IN_ROBE })
	drawFigure({ context, figure: man, x, y })
	yield
	const child = yield* createFigure({
		height: height * 0.6,
		pose: CHILD_POINTING,
	})
	drawFigure({ context, figure: child, x: x + 30 * size, y })
	if (stage.isCompact) return
	yield
	const woman = yield* createFigure({
		height: height * 0.93,
		pose: WOMAN_IN_ABAYA,
	})
	drawFigure({ context, figure: woman, x: x - 34 * size, y })
}

/** Soft tapered volumes that blend together, then catch the light of the sky. */
function* createFigure({
	height: figureHeight,
	pose,
}: {
	height: number
	pose: Pose
}): Generator<undefined, Figure, undefined> {
	const scale = figureHeight * PIXELS_PER_UNIT
	const width = Math.ceil((RIGHT - LEFT) * scale)
	const height = Math.ceil(DEPTH * scale)
	const distances = new Float32Array(width * height)
	for (let row = 0; row < height; row += 1) {
		for (let column = 0; column < width; column += 1) {
			distances[row * width + column] = getDistance({
				pose,
				x: LEFT + (column + 0.5) / scale,
				y: TOP - (row + 0.5) / scale,
			})
		}
		if (row % ROWS_PER_SLICE === ROWS_PER_SLICE - 1) yield
	}

	const { canvas, context } = createLayer({ height, width })
	const image = context.createImageData(width, height)
	for (let row = 1; row < height - 1; row += 1) {
		for (let column = 1; column < width - 1; column += 1) {
			const index = row * width + column
			const distance = distances[index]
			const coverage = clamp(0.5 - distance * scale)
			if (!coverage) continue
			const slopeX = (distances[index + 1] - distances[index - 1]) * scale * 0.5
			const slopeY =
				(distances[index - width] - distances[index + width]) * scale * 0.5
			const edge = Math.exp(distance / 0.0052)
			const light =
				clamp(slopeX * DUSK_LIGHT[0] + slopeY * DUSK_LIGHT[1]) ** 1.4 * edge
			const color: Color = mixColors(CLOTHING, DUSK_RIM, clamp(light * 0.85))
			image.data[index * 4] = color[0]
			image.data[index * 4 + 1] = color[1]
			image.data[index * 4 + 2] = color[2]
			image.data[index * 4 + 3] = coverage * 255
		}
	}
	context.putImageData(image, 0, 0)
	return { canvas, height: figureHeight }
}

function drawFigure({
	context,
	figure,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	figure: Figure
	x: number
	y: number
}) {
	const { canvas, height } = figure
	context.save()
	context.translate(x, y)
	context.imageSmoothingQuality = 'high'
	context.drawImage(
		canvas,
		LEFT * height,
		-TOP * height,
		(RIGHT - LEFT) * height,
		DEPTH * height,
	)
	context.restore()
}

function getClothDistance({
	cloth,
	x,
	y,
}: {
	cloth: Cloth
	x: number
	y: number
}) {
	const { points, radius } = cloth
	let distance = 9
	let side = 1
	let previous = points[points.length - 1]
	for (const point of points) {
		const [pointX, pointY] = point
		const [previousX, previousY] = previous
		const edgeX = previousX - pointX
		const edgeY = previousY - pointY
		const along = clamp(
			((x - pointX) * edgeX + (y - pointY) * edgeY) /
				(edgeX * edgeX + edgeY * edgeY),
		)
		distance = Math.min(
			distance,
			Math.hypot(x - pointX - edgeX * along, y - pointY - edgeY * along),
		)
		const isCrossing =
			pointY > y !== previousY > y &&
			x < (edgeX * (y - pointY)) / edgeY + pointX
		if (isCrossing) side = -side
		previous = point
	}
	return distance * side - radius
}

/** The signed distance to the surface of a pose: negative inside it. */
function getDistance({ pose, x, y }: { pose: Pose; x: number; y: number }) {
	let distance = 9
	for (const part of pose) {
		if ('points' in part) {
			distance = Math.min(distance, getClothDistance({ cloth: part, x, y }))
			continue
		}
		const partDistance = getLimbDistance({ limb: part, x, y })
		const blend = clamp(0.5 + (0.5 * (distance - partDistance)) / BLEND)
		distance = lerp(distance, partDistance, blend) - BLEND * blend * (1 - blend)
	}
	return distance
}

function getLimbDistance({ limb, x, y }: { limb: Limb; x: number; y: number }) {
	const [fromX, fromY, fromRadius, toX, toY, toRadius] = limb
	const limbX = toX - fromX
	const limbY = toY - fromY
	const along = clamp(
		((x - fromX) * limbX + (y - fromY) * limbY) /
			(limbX * limbX + limbY * limbY + 1e-9),
	)
	return (
		Math.hypot(x - fromX - limbX * along, y - fromY - limbY * along) -
		lerp(fromRadius, toRadius, along)
	)
}
