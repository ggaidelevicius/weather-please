import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	clamp,
	createGlow,
	drawGlow,
	fillBackdrop,
	getDrift,
} from '../scene-kit/drawing'
import { bakeLantern, LANTERN_FRAME } from './lunar-new-year-lantern'

/** Offsets are fractions of the lit area around the lantern. */
type Mote = { offsetX: number; offsetY: number; phase: number }

const MOTE_COUNT = 26
const HOOK_Y = -120

/** One paper lantern in a dark room, swaying slightly. */
export function* createLunarNewYearScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, unit, width } = stage
	const scale = (isCompact ? 0.62 : 1.02) * unit
	const x = width * (isCompact ? 0.86 : 0.88)
	const y = isCompact ? 46 : 176 * unit
	const room = bakeRoom({ stage, x, y })
	yield
	const lantern = bakeLantern({ scale, stage })
	yield
	const redGlow = createGlow('#b8321d', 0.9)
	const amberGlow = createGlow('#e0924c', 1)
	const moteGlow = createGlow('#e0a066', 1.4)
	const motes = createMotes()

	return {
		draw: ({ context, time }) => {
			context.drawImage(room, 0, 0, width, height)
			const flicker = 0.93 + 0.07 * getDrift(time * 0.8, 2)

			context.save()
			context.translate(x, HOOK_Y * unit)
			context.rotate(getDrift(time * 0.33) * 0.016)
			context.translate(0, y - HOOK_Y * unit)
			context.strokeStyle = '#080507'
			context.lineWidth = 1.5 * scale
			context.beginPath()
			context.moveTo(0, LANTERN_FRAME.ringY * scale)
			context.lineTo(0, -y - 200 * unit)
			context.stroke()
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, redGlow, {
				alpha: 0.26 * flicker,
				radius: 230 * scale,
				x: 0,
				y: 8 * scale,
			})
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = 1
			context.drawImage(
				lantern,
				-LANTERN_FRAME.left * scale,
				-LANTERN_FRAME.top * scale,
				LANTERN_FRAME.width * scale,
				LANTERN_FRAME.height * scale,
			)
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, amberGlow, {
				alpha: 0.2 * flicker,
				radius: 74 * scale,
				x: 0,
				y: 16 * scale,
			})
			context.restore()

			context.globalCompositeOperation = 'lighter'
			for (const { offsetX, offsetY, phase } of motes) {
				const driftX = getDrift(time * 0.06, phase) * 60
				const driftY = getDrift(time * 0.07, phase + 4) * 50
				drawGlow(context, moteGlow, {
					alpha: 0.2 * clamp(0.5 + 0.5 * Math.sin(time * 0.3 + phase)),
					radius: 1.8 * unit,
					x: x + (offsetX * 520 + driftX) * unit,
					y: y + (60 + offsetY * 420 + driftY) * unit,
				})
			}
		},
	}
}

const bakeRoom = ({
	stage,
	x,
	y,
}: {
	stage: SceneStage
	x: number
	y: number
}) =>
	bakeLayer({
		paint: (context) => {
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#120b10'],
					[0.5, '#150e14'],
					[1, '#1c1016'],
				],
			})
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, createGlow('#8c2318', 0.8), {
				alpha: 0.42,
				radius: 470 * stage.unit,
				x,
				y,
			})
			drawGlow(context, createGlow('#8c2318', 0.7), {
				alpha: 0.13,
				radius: stage.width * 0.8,
				x,
				y,
			})
		},
		stage,
	})

/** Dust in the light, spread out evenly by two irrational steps. */
const createMotes = (): Mote[] =>
	Array.from({ length: MOTE_COUNT }, (_, index) => ({
		offsetX: ((index * 0.618) % 1) - 0.5,
		offsetY: ((index * 0.377) % 1) - 0.5,
		phase: index * 2.3,
	}))
