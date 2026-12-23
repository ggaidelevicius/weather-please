import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	getHillNoise,
	mixColors,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

const DENSITY = 1.3 ** 0.5
const ROW_COUNT = Math.round(26 * DENSITY)
const WIND = 2
const BLADES_PER_SLICE = 150

/** Grass drawn back to front, so each row overlaps the one behind it. */
export function* paintSeasonMeadow({
	backColor,
	context,
	frontColor,
	getGroundY,
	grassHeight,
	random,
	seedHeadChance,
	stage,
	sunX,
	tipColor,
}: {
	backColor: string
	context: CanvasRenderingContext2D
	frontColor: string
	getGroundY: (x: number) => number
	grassHeight: number
	random: () => number
	seedHeadChance: number
	stage: SceneStage
	/** A fraction of the stage width. Tips are brightest below the sun. */
	sunX: number
	tipColor: string
}): Generator<undefined, void, undefined> {
	const { height, unit, width } = stage
	const back = toRgb(backColor)
	const front = toRgb(frontColor)
	const tip = toRgb(tipColor)
	const depth = Math.max(
		8,
		height - Math.min(getGroundY(0), getGroundY(width / 2), getGroundY(width)),
	)
	let bladeCount = 0
	context.lineCap = 'round'
	for (let row = 0; row < ROW_COUNT; row += 1) {
		const nearness = (row + 0.5) / ROW_COUNT
		const spacing = (1.5 + nearness * 2.2) / DENSITY
		for (let x = -6; x < width + 6; x += spacing * (0.5 + random())) {
			bladeCount += 1
			if (bladeCount % BLADES_PER_SLICE === 0) yield
			const y = getGroundY(clamp(x, 0, width)) + depth * nearness ** 1.35 + 2
			// Grass grows in patches, taller and brighter in some than in others.
			const patch = clamp(
				0.72 +
					0.34 * getHillNoise(x / 1.7 + row * 37, 3.1, 11) +
					0.22 * getHillNoise(x + row * 61, 9, 4),
				0.35,
				1.25,
			)
			const bladeHeight =
				(3.2 + nearness * 10 + random() * (2.5 + nearness * 9)) *
				unit *
				grassHeight *
				patch
			const lean =
				(random() - 0.42) * bladeHeight * 0.75 + WIND * unit * nearness
			const sunlight = Math.exp(-(((x / width - sunX) / 0.4) ** 2))
			const color = mixColors(
				back,
				front,
				clamp(nearness ** 0.6 + (1 - patch) * 0.55),
			)
			const brightness = clamp(
				(0.05 + sunlight * 0.3) *
					(1 - nearness * 0.7) *
					(0.1 + random() ** 1.6 * 1.7) *
					patch ** 2,
			)
			context.strokeStyle = toCss(mixColors(color, tip, brightness), 0.92)
			context.lineWidth = (0.55 + nearness * 0.75) * unit ** 0.5
			context.beginPath()
			context.moveTo(x, y + 2)
			context.quadraticCurveTo(
				x + lean * 0.15,
				y - bladeHeight * 0.62,
				x + lean,
				y - bladeHeight,
			)
			context.stroke()

			if (
				seedHeadChance > 0 &&
				random() < seedHeadChance * (1 - nearness * 0.5)
			) {
				context.lineWidth = 1.15 * unit ** 0.5
				context.strokeStyle = toCss(
					mixColors(color, tip, 0.3 + sunlight * 0.5),
					0.85,
				)
				context.beginPath()
				context.moveTo(x + lean, y - bladeHeight)
				context.lineTo(
					x + lean * 1.25,
					y - bladeHeight - (2.2 + random() * 2.6) * unit,
				)
				context.stroke()
			}
		}
	}
}
