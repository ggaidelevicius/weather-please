import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createGlow,
	createMist,
	createRandom,
	createStageLayer,
	drawGlow,
	fillBackdrop,
	getDrift,
	softenCanvas,
} from '../scene-kit/drawing'
import {
	createScreenLight,
	SCREEN_HEIGHT,
	SCREEN_WIDTH,
} from './eid-al-adha-screen'

type LightPatch = {
	alpha: number
	image: HTMLCanvasElement
	scale: number
	x: number
	y: number
}

const PLASTER_PATCHES = 26
/** How far the light creeps to either side, in stage units. */
const CREEP_REACH = 24
/** Slow enough that the light never creeps faster than 0.05 units a second. */
const CREEP_PACE = 0.0016

/** Moonlight through a carved screen, falling across a dark wall. */
export function* createEidAlAdhaScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, unit, width } = stage
	const wall = bakeWall(stage)
	yield
	const light = createScreenLight()
	yield
	const patches = createLightPatches({ light, stage })
	const pool = createStageLayer(stage)
	const glow = createGlow('#8ca4ba', 0.8)

	return {
		draw: ({ context, time }) => {
			// Thin cloud crosses the moon, so the light never holds quite still.
			const brightness = 0.8 + 0.2 * getDrift(time * 0.1)
			context.drawImage(wall, 0, 0, width, height)
			paintPool({
				context: pool.context,
				patches,
				shift: getDrift(time * CREEP_PACE) * CREEP_REACH * unit,
				stage,
			})
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, glow, {
				alpha: 0.12 * brightness,
				radius: 520 * unit,
				x: width * 0.8,
				y: height * 0.4,
			})
			context.globalAlpha = 0.34 * brightness
			context.drawImage(pool.canvas, 0, 0, width, height)
		},
	}
}

const bakeWall = (stage: SceneStage) =>
	bakeLayer({
		paint: (context) => {
			const { height, unit, width } = stage
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#0b0e13'],
					[0.6, '#10151b'],
					[1, '#141a21'],
				],
			})
			const random = createRandom(2)
			const plaster = createMist({ color: '#4a5a68', seed: 33 })
			context.globalAlpha = 0.05
			for (let index = 0; index < PLASTER_PATCHES; index += 1) {
				const size = (260 + random() * 480) * unit
				const x = random() * width - size / 2
				const y = random() * height - size / 2
				context.drawImage(plaster, x, y, size, size)
			}
		},
		stage,
	})

function createLightPatches({
	light,
	stage: { height, isCompact, unit, width },
}: {
	light: HTMLCanvasElement
	stage: SceneStage
}): LightPatch[] {
	const near = softenCanvas(light, 4)
	if (isCompact) {
		return [{ alpha: 0.62, image: near, scale: 0.62, x: 150, y: 20 }]
	}
	return [
		{
			alpha: 0.5,
			image: near,
			scale: 0.62 * unit,
			x: width * 0.79,
			y: height * 0.05,
		},
		{
			alpha: 0.24,
			image: softenCanvas(light, 16),
			scale: 0.62 * unit,
			x: width * 0.24,
			y: height * -0.02,
		},
	]
}

/** Lays the slanted light on its own layer, then fades it out from the right. */
function paintPool({
	context,
	patches,
	shift,
	stage: { height, width },
}: {
	context: CanvasRenderingContext2D
	patches: readonly LightPatch[]
	shift: number
	stage: SceneStage
}) {
	context.globalCompositeOperation = 'source-over'
	context.clearRect(0, 0, width, height)
	for (const { alpha, image, scale, x, y } of patches) {
		context.save()
		context.globalAlpha = alpha
		context.translate(x + shift, y)
		context.transform(scale, scale * 0.15, scale * -0.4, scale * 0.84, 0, 0)
		context.drawImage(image, 0, 0, SCREEN_WIDTH, SCREEN_HEIGHT)
		context.restore()
	}

	const centerX = width * 0.74
	const centerY = height * 0.3
	const fade = context.createRadialGradient(
		centerX,
		centerY,
		0,
		centerX,
		centerY,
		width * 0.72,
	)
	fade.addColorStop(0, '#000')
	fade.addColorStop(0.4, 'rgba(0,0,0,.72)')
	fade.addColorStop(1, 'rgba(0,0,0,0)')
	context.globalCompositeOperation = 'destination-in'
	context.fillStyle = fade
	context.fillRect(0, 0, width, height)
}
