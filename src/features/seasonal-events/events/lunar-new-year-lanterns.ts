import type { SceneStage } from '../scene-kit/scene'

import {
	createLayer,
	createVerticalGradient,
	drawGlow,
	fillCircle,
	lerp,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'

export type LanternString = {
	index: number
	lanterns: Lantern[]
	lanternWidth: number
	/** How far the middle hangs down, as a fraction of the stage height. */
	sag: number
	/** Seconds before its first lantern lights. */
	startsAt: number
	/** Height of both ends, as a fraction of the stage height. */
	y: number
}

type Lantern = {
	/** Position along the string, from 0 to 1. */
	along: number
	/** Seconds after the string starts, so the light spreads outwards. */
	delay: number
	phase: number
}

type StringLayout = {
	count: number
	lanternWidth: number
	sag: number
	startsAt: number
	y: number
}

const SPRITE_WIDTH = 160
const SPRITE_HEIGHT = 230
const SILK_RADIUS_X = 66
const SILK_RADIUS_Y = 52

// The strings run off both sides of the stage.
const STRING_LEFT = -0.04
const STRING_RIGHT = 1.04

// The nearest string is the biggest, and passes over your head.
const STRINGS: readonly StringLayout[] = [
	{ count: 8, lanternWidth: 31, sag: 0.05, startsAt: 0.4, y: 0.135 },
	{ count: 6, lanternWidth: 56, sag: 0.1, startsAt: 1.6, y: 0.012 },
]
const COMPACT_STRINGS: readonly StringLayout[] = [
	{ count: 5, lanternWidth: 32, sag: 0.03, startsAt: 0.6, y: 0.012 },
]

/** One lit silk lantern with its caps and tassel, to be drawn many times. */
export function createLanternSprite(): HTMLCanvasElement {
	const { canvas, context } = createLayer({
		height: SPRITE_HEIGHT,
		width: SPRITE_WIDTH,
	})
	context.translate(80, 88)
	paintSilk(context)
	paintCaps(context)
	paintTassel(context)
	return canvas
}

export function createLanternStrings({
	random,
	stage,
}: {
	random: () => number
	stage: SceneStage
}): LanternString[] {
	return (stage.isCompact ? COMPACT_STRINGS : STRINGS).map(
		({ count, lanternWidth, sag, startsAt, y }, index) => ({
			index,
			lanterns: Array.from({ length: count }, (_, position) => {
				const phase = random() * TAU
				const delay = Math.abs(position - count / 2) * 0.13 + random() * 0.2
				return { along: (position + 0.5) / count, delay, phase }
			}),
			lanternWidth: lanternWidth * stage.unit,
			sag,
			startsAt,
			y,
		}),
	)
}

export function drawLanternString({
	amberGlow,
	context,
	lantern: sprite,
	redGlow,
	stage,
	string,
	time,
}: {
	amberGlow: HTMLCanvasElement
	context: CanvasRenderingContext2D
	lantern: HTMLCanvasElement
	redGlow: HTMLCanvasElement
	stage: SceneStage
	string: LanternString
	time: number
}): void {
	const { index, lanterns, lanternWidth: size, sag, startsAt, y } = string
	const getPoint = (along: number): [x: number, y: number] => [
		lerp(STRING_LEFT, STRING_RIGHT, along) * stage.width,
		(y + Math.sin(along * Math.PI) * sag) * stage.height,
	]

	context.strokeStyle = '#07060b'
	context.globalAlpha = 0.9
	context.lineWidth = Math.max(0.7, size * 0.03)
	context.beginPath()
	for (let along = 0; along <= 1.001; along += 0.04) {
		context.lineTo(...getPoint(along))
	}
	context.stroke()

	const stringSway = Math.sin(time * 0.27 + index) * 0.025
	for (const { along, delay, phase } of lanterns) {
		const brightness = smoothstep((time - 0.5 - startsAt - delay) / 0.9)
		context.save()
		context.translate(...getPoint(along))
		context.rotate(Math.sin(time * 0.62 + phase) * 0.035 + stringSway)
		context.globalAlpha = 1
		context.drawImage(
			sprite,
			-size * 0.6,
			size * 0.08,
			size * 1.2,
			size * 1.725,
		)
		if (brightness < 1) {
			// The sprite is painted lit, so an unlit lantern is shaded over.
			context.globalAlpha = 0.8 * (1 - brightness)
			context.fillStyle = '#0a070d'
			context.beginPath()
			context.ellipse(0, size * 0.74, size * 0.5, size * 0.4, 0, 0, TAU)
			context.fill()
		}
		context.globalCompositeOperation = 'lighter'
		const flicker = 0.94 + 0.06 * Math.sin(time * 1.7 + phase)
		drawGlow(context, redGlow, {
			alpha: 0.3 * brightness * flicker,
			radius: size * 1.7,
			x: 0,
			y: size * 0.74,
		})
		drawGlow(context, amberGlow, {
			alpha: 0.24 * brightness * flicker,
			radius: size * 0.42,
			x: 0,
			y: size * 0.84,
		})
		context.restore()
	}
	context.globalAlpha = 1
}

function paintCaps(context: CanvasRenderingContext2D) {
	for (const y of [-57, 47]) {
		const gold = context.createLinearGradient(-27, 0, 27, 0)
		gold.addColorStop(0, '#5c3416')
		gold.addColorStop(0.35, '#e9b45c')
		gold.addColorStop(0.55, '#ffdf9a')
		gold.addColorStop(1, '#6b3d1a')
		context.fillStyle = gold
		context.beginPath()
		context.roundRect(-27, y, 54, 10, 3)
		context.fill()
	}
}

function paintSilk(context: CanvasRenderingContext2D) {
	context.save()
	context.beginPath()
	context.ellipse(0, 0, SILK_RADIUS_X, SILK_RADIUS_Y, 0, 0, TAU)
	context.clip()
	const glow = context.createRadialGradient(0, 14, 4, 0, 4, 76)
	glow.addColorStop(0, '#ffe2a6')
	glow.addColorStop(0.2, '#ffae5c')
	glow.addColorStop(0.5, '#ee4a26')
	glow.addColorStop(0.78, '#b81f1c')
	glow.addColorStop(1, '#650d14')
	context.fillStyle = glow
	context.fillRect(-80, -60, 160, 120)

	// Silk over ribs: each panel is a little brighter in its middle.
	for (let rib = -6; rib <= 6; rib += 1) {
		context.strokeStyle = 'rgba(80,6,14,.5)'
		context.lineWidth = 1.6
		strokeRib({ context, position: rib, radiusY: SILK_RADIUS_Y })
		context.strokeStyle = 'rgba(255,196,130,.13)'
		context.lineWidth = 3.4
		strokeRib({ context, position: rib + 0.45, radiusY: SILK_RADIUS_Y - 1 })
	}

	context.fillStyle = createVerticalGradient({
		bottom: 10,
		context,
		stops: [
			[0, 'rgba(50,2,12,.62)'],
			[1, 'rgba(50,2,12,0)'],
		],
		top: -52,
	})
	context.fillRect(-80, -60, 160, 80)
	context.restore()
}

function paintTassel(context: CanvasRenderingContext2D) {
	context.fillStyle = '#d99b48'
	fillCircle(context, 0, 63, 5)
	context.lineWidth = 1.3
	for (let thread = -9; thread <= 9; thread += 1) {
		context.strokeStyle = thread % 2 ? '#c5321f' : '#8f1b1a'
		context.beginPath()
		context.moveTo(thread * 0.4, 66)
		context.quadraticCurveTo(
			thread * 0.9,
			96,
			thread * 1.15,
			128 + (thread % 3) * 3,
		)
		context.stroke()
	}
}

/** Strokes one half of an ellipse, as a rib looks on the round lantern. */
function strokeRib({
	context,
	position,
	radiusY,
}: {
	context: CanvasRenderingContext2D
	/** From -6.5 at the left edge to 6.5 at the right. */
	position: number
	radiusY: number
}) {
	const offset = SILK_RADIUS_X * Math.sin((position / 6.5) * (Math.PI / 2))
	const start = offset < 0 ? Math.PI / 2 : -Math.PI / 2
	context.beginPath()
	context.ellipse(
		0,
		0,
		Math.abs(offset) + 0.01,
		radiusY,
		0,
		start,
		start + Math.PI,
	)
	context.stroke()
}
