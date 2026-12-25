import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createGlow,
	createMist,
	createRandom,
	createStars,
	drawGlow,
	drawStars,
	fillBackdrop,
	fillCircle,
	getDrift,
	lerp,
	mixColors,
	TAU,
	toCss,
} from '../scene-kit/drawing'

const CLOUD_COUNT = 4
const SEA_COUNT = 9
const CRESCENT_LAYERS = 26
const CRESCENT_TILT = 0.62

/** The new moon that the day waits for, low in a clear evening sky. */
export function* createEidAlFitrScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, unit, width } = stage
	const moonX = width * (isCompact ? 0.8 : 0.865)
	const moonY = isCompact ? 54 : height * 0.215
	const moonRadius = (isCompact ? 34 : 37) * unit
	const sky = bakeSky(stage)
	yield
	const moon = bakeMoon({ radius: moonRadius, stage })
	const cloud = createMist({ color: '#6a5a80', seed: 15 })
	const halo = createGlow('#8d86b4', 0.8)
	const planet = createGlow('#e6dcc8', 1.5)
	const stars = createStars({ count: 70, depth: 0.55, seed: 19 })

	return {
		draw: ({ context, time }) => {
			context.drawImage(sky, 0, 0, width, height)
			drawStars({ alpha: 0.42, context, stage, stars, time: time * 0.5 })
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, halo, {
				alpha: 0.24 + 0.02 * getDrift(time * 0.2),
				radius: moonRadius * 5,
				x: moonX,
				y: moonY,
			})
			drawGlow(context, planet, {
				alpha: 0.75 + 0.05 * getDrift(time * 0.5, 3),
				radius: 5.4 * unit,
				x: moonX - moonRadius * 3.1,
				y: moonY + moonRadius * 1.5,
			})
			context.globalCompositeOperation = 'source-over'
			context.globalAlpha = 1
			context.drawImage(
				moon,
				moonX - moonRadius * 2,
				moonY - moonRadius * 2,
				moonRadius * 4,
				moonRadius * 4,
			)
			drawClouds({ cloud, context, moonY, stage, time })
		},
	}
}

/** Drawn at the middle of a square four radii wide. */
const bakeMoon = ({ radius, stage }: { radius: number; stage: SceneStage }) =>
	bakeLayer({
		height: radius * 4,
		paint: (context) => {
			context.translate(radius * 2, radius * 2)
			context.rotate(CRESCENT_TILT)
			paintEarthshine({ context, radius })
			// Faint layers build up towards the edge, so the inner side is soft.
			for (let layer = 0; layer < CRESCENT_LAYERS; layer += 1) {
				const progress = layer / (CRESCENT_LAYERS - 1)
				context.fillStyle = toCss(
					mixColors([150, 120, 110], [240, 226, 204], progress),
					0.11,
				)
				context.beginPath()
				context.arc(0, 0, radius, 0, Math.PI)
				context.ellipse(
					0,
					0,
					radius,
					radius * lerp(0.76, 0.9, progress),
					0,
					Math.PI,
					0,
					true,
				)
				context.fill()
			}
		},
		stage,
		width: radius * 4,
	})

const bakeSky = (stage: SceneStage) =>
	bakeLayer({
		paint: (context) => {
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#0b0e19'],
					[0.45, '#11142a'],
					[0.8, '#20193a'],
					[1, '#35243c'],
				],
			})
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, createGlow('#8f5648', 0.7), {
				alpha: 0.24,
				radius: stage.width * 0.5,
				x: stage.width * 0.7,
				y: stage.height * 1.12,
			})
		},
		stage,
	})

function drawClouds({
	cloud,
	context,
	moonY,
	stage: { unit, width },
	time,
}: {
	cloud: HTMLCanvasElement
	context: CanvasRenderingContext2D
	moonY: number
	stage: SceneStage
	time: number
}) {
	context.globalAlpha = 0.2
	for (let index = 0; index < CLOUD_COUNT; index += 1) {
		const cloudWidth = (430 + index * 90) * unit
		const span = width + cloudWidth * 2
		const start = index * 0.29 * span + width * 0.5
		const x = ((start + time * (1.7 + index * 0.4)) % span) - cloudWidth
		context.drawImage(
			cloud,
			x,
			moonY + (index * 30 - 34) * unit,
			cloudWidth,
			(30 + index * 9) * unit,
		)
	}
}

/** The rest of the moon, dimly lit by light from the Earth. */
function paintEarthshine({
	context,
	radius,
}: {
	context: CanvasRenderingContext2D
	radius: number
}) {
	const shine = context.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius)
	shine.addColorStop(0, 'rgba(96,104,142,.2)')
	shine.addColorStop(0.92, 'rgba(112,120,158,.26)')
	shine.addColorStop(1, 'rgba(112,120,158,0)')
	context.fillStyle = shine
	fillCircle(context, 0, 0, radius)

	const random = createRandom(5)
	context.save()
	context.beginPath()
	context.arc(0, 0, radius * 0.98, 0, TAU)
	context.clip()
	context.fillStyle = 'rgba(12,14,30,.12)'
	for (let index = 0; index < SEA_COUNT; index += 1) {
		const x = (random() - 0.5) * radius * 1.3
		const y = (random() - 0.5) * radius * 1.3
		const radiusX = radius * (0.12 + random() * 0.22)
		const radiusY = radius * (0.1 + random() * 0.16)
		context.beginPath()
		context.ellipse(x, y, radiusX, radiusY, random() * 3, 0, TAU)
		context.fill()
	}
	context.restore()
}
