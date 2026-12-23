import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	createGlow,
	drawGlow,
	fillCircle,
	smoothstep,
} from '../scene-kit/drawing'
import { createWater } from '../scene-kit/water'
import {
	type Constellation,
	METEOR_SHOWERS,
	type MeteorShowerId,
	placeConstellation,
} from './meteor-shower-constellations'
import {
	paintForest,
	paintJetty,
	paintSky,
	placeJetty,
} from './meteor-shower-landscape'
import { createMeteors } from './meteor-shower-meteors'

export type { MeteorShowerId }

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
	const starGlow = createGlow(shower.color, 1.6)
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
			drawConstellation({ constellation, context, glow: starGlow, time })
			meteors.draw(context)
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
