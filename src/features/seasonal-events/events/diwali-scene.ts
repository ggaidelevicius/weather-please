import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createGlow,
	drawGlow,
	fillBackdrop,
	getDrift,
} from '../scene-kit/drawing'
import { bakeLamp, drawFlame, LAMP_FRAME, WICK } from './diwali-lamp'
import { paintRangoli } from './diwali-rangoli'

/** Where the lamp stands, and how large it is. */
type Placement = { scale: number; x: number; y: number }

const RANGOLI_RADIUS = 300
/** How flat the pattern looks from this low down. */
const RANGOLI_TILT = 0.31

/** One lamp in the dark, and as much of the rangoli as it can light. */
export function* createDiwaliScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, unit, width } = stage
	const placement: Placement = {
		scale: (isCompact ? 0.8 : 1) * unit,
		x: width * (isCompact ? 0.7 : 0.84),
		y: height * (isCompact ? 0.955 : 0.885),
	}
	const { scale, x, y } = placement
	const room = bakeRoom({ placement, stage })
	yield
	const rangoli = yield* paintRangoli()
	const floor = bakeFloor({ placement, rangoli, stage })
	yield
	const lamp = bakeLamp({ scale, stage })
	const warmGlow = createGlow('#c97a3a', 0.85)
	const flameGlow = createGlow('#ffd79a', 1.4)

	return {
		draw: ({ context, time }) => {
			const flicker =
				0.92 + 0.05 * getDrift(time * 1.1) + 0.03 * getDrift(time * 2.7, 2)
			context.drawImage(room, 0, 0, width, height)
			context.globalAlpha = 0.8 * flicker
			context.drawImage(floor, 0, 0, width, height)

			context.translate(x, y)
			context.scale(scale, scale)
			context.globalCompositeOperation = 'lighter'
			context.globalAlpha = 0.2 * flicker
			context.drawImage(warmGlow, -250, -62, 500, 150)
			drawGlow(context, warmGlow, {
				alpha: 0.26 * flicker,
				radius: 150,
				x: WICK.x,
				y: WICK.y - 12,
			})
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = 1
			context.drawImage(
				lamp,
				-LAMP_FRAME.left,
				-LAMP_FRAME.top,
				LAMP_FRAME.width,
				LAMP_FRAME.height,
			)
			drawFlame({ context, time })
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, flameGlow, {
				alpha: 0.34 * flicker,
				radius: 30,
				x: WICK.x,
				y: WICK.y - 13,
			})
		},
	}
}

/** Lays the pattern flat, and lets it fade where the light runs out. */
const bakeFloor = ({
	placement: { scale, x, y },
	rangoli,
	stage,
}: {
	placement: Placement
	rangoli: HTMLCanvasElement
	stage: SceneStage
}) =>
	bakeLayer({
		paint: (context) => {
			const radius = RANGOLI_RADIUS * scale
			context.translate(x, y + 5 * scale)
			context.scale(1, RANGOLI_TILT)
			context.drawImage(rangoli, -radius, -radius, radius * 2, radius * 2)
			const light = context.createRadialGradient(
				0,
				0,
				radius * 0.08,
				0,
				0,
				radius,
			)
			light.addColorStop(0, 'rgba(0,0,0,.9)')
			light.addColorStop(0.35, 'rgba(0,0,0,.5)')
			light.addColorStop(0.7, 'rgba(0,0,0,.16)')
			light.addColorStop(1, 'rgba(0,0,0,.02)')
			context.globalCompositeOperation = 'destination-in'
			context.fillStyle = light
			context.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4)
		},
		stage,
	})

const bakeRoom = ({
	placement: { x, y },
	stage,
}: {
	placement: Placement
	stage: SceneStage
}) =>
	bakeLayer({
		paint: (context) => {
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#0c0a10'],
					[0.6, '#100c13'],
					[1, '#160f14'],
				],
			})
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, createGlow('#8a4c26', 0.75), {
				alpha: 0.3,
				radius: 420 * stage.unit,
				x,
				y: y - 30 * stage.unit,
			})
		},
		stage,
	})
