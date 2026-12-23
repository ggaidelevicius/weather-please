import type { SeasonLook } from './season-looks'
import type { SeasonTreePlacement } from './season-tree'

import { clamp, createRandom, TAU } from '../scene-kit/drawing'

type FallingLeaf = {
	color: string
	/** Sets both the tumbling and the drift from side to side. */
	phase: number
	restSeconds: number
	scale: number
	speed: number
	x: number
	y: number
}

type LeafColors = NonNullable<SeasonLook['leaves']>['colors']

const REST_SECONDS = 5
const FADE_FROM_SECONDS = 3
const LEAVES_PER_SLICE = 300

/** Leaves or petals that let go one at a time, settle, and fade. */
export function createFallingLeaves({
	colors,
	count,
	getGroundY,
	tree,
	unit,
}: {
	colors: LeafColors
	count: number
	getGroundY: (x: number) => number
	tree: SeasonTreePlacement
	unit: number
}): {
	draw: (context: CanvasRenderingContext2D) => void
	step: (delta: number) => void
} {
	const random = createRandom(9)
	const createLeaf = (): FallingLeaf => {
		const x = tree.x + (random() - 0.5) * tree.size * 0.95
		const y = tree.y - tree.size * (0.45 + random() * 0.5)
		const speed = 9 + random() * 11
		const phase = random() * TAU
		const scale = 0.7 + random() * 0.6
		const color = pickLeafColor(random, colors)
		return { color, phase, restSeconds: 0, scale, speed, x, y }
	}
	const leaves = Array.from({ length: count }, () => {
		const leaf = createLeaf()
		return { ...leaf, waitSeconds: random() * 16 }
	})

	return {
		draw: (context) => {
			for (const leaf of leaves) {
				if (leaf.waitSeconds <= 0) drawLeaf({ context, leaf, unit })
			}
			context.globalAlpha = 1
		},
		step: (delta) => {
			for (const leaf of leaves) {
				leaf.waitSeconds -= delta
				if (leaf.waitSeconds > 0) continue
				if (leaf.y < getGroundY(leaf.x) + leaf.scale * 9) {
					leaf.phase += delta * 1.6
					leaf.y += leaf.speed * delta * (0.8 + 0.4 * Math.sin(leaf.phase))
					leaf.x += (Math.cos(leaf.phase) * 11 - 13) * delta
					continue
				}
				leaf.restSeconds += delta
				if (leaf.restSeconds > REST_SECONDS) Object.assign(leaf, createLeaf())
			}
		},
	}
}

/** Leaves or petals already on the ground, thickest under the tree. */
export function* paintFallenLeaves({
	colors,
	context,
	fallenLeaves,
	getGroundY,
	random,
	treeX,
	unit,
}: {
	colors: LeafColors
	context: CanvasRenderingContext2D
	fallenLeaves: NonNullable<SeasonLook['fallenLeaves']>
	getGroundY: (x: number) => number
	random: () => number
	treeX: number
	unit: number
}): Generator<undefined, void, undefined> {
	const { count, maxSize, spread } = fallenLeaves
	for (let index = 0; index < count; index += 1) {
		if (index % LEAVES_PER_SLICE === 0) yield
		const offset = (random() + random() + random() - 1.5) / 1.5
		const x = treeX + offset * (spread * unit)
		const y = getGroundY(x) + random() ** 2 * 46 * unit
		context.globalAlpha = 0.35 + random() * 0.5
		context.fillStyle = pickLeafColor(random, colors)
		context.beginPath()
		context.ellipse(
			x,
			y,
			(1 + random() * maxSize) * unit,
			(0.5 + random() * 0.7) * unit,
			random() * 3,
			0,
			TAU,
		)
		context.fill()
	}
	context.globalAlpha = 1
}

function drawLeaf({
	context,
	leaf,
	unit,
}: {
	context: CanvasRenderingContext2D
	leaf: FallingLeaf
	unit: number
}) {
	const { color, phase, restSeconds, scale, x, y } = leaf
	const isResting = restSeconds > 0
	const length = 3.1 * scale * unit ** 0.5
	// A tumbling leaf turns its face and then its edge towards us.
	const width =
		length * (isResting ? 0.45 : 0.2 + 0.75 * Math.abs(Math.sin(phase * 1.3)))
	const tipX = Math.cos(phase) * length
	const tipY = Math.sin(phase) * length
	const sideX = -Math.sin(phase) * width
	const sideY = Math.cos(phase) * width
	context.globalAlpha = isResting
		? clamp(
				1 -
					(restSeconds - FADE_FROM_SECONDS) /
						(REST_SECONDS - FADE_FROM_SECONDS),
			)
		: 0.95
	context.fillStyle = color
	context.beginPath()
	context.moveTo(x - tipX, y - tipY)
	context.quadraticCurveTo(x + sideX, y + sideY, x + tipX, y + tipY)
	context.quadraticCurveTo(x - sideX, y - sideY, x - tipX, y - tipY)
	context.fill()
}

/** Any color but the darkest, which is only for shade inside the crown. */
const pickLeafColor = (random: () => number, colors: LeafColors) =>
	colors[1 + Math.floor(random() * 3)]
