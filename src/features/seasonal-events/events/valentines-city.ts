import type { SceneStage } from '../scene-kit/scene'

import {
	createCloudTexture,
	createGlow,
	createLayer,
	createVerticalGradient,
	drawGlow,
	fillCircle,
	lerp,
	mixColors,
	pickRandom,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

/** A lit window that somebody switches off now and then. */
type CityWindow = {
	height: number
	period: number
	phase: number
	wallColor: string
	width: number
	x: number
	y: number
}

export function drawDarkWindows({
	context,
	time,
	windows,
}: {
	context: CanvasRenderingContext2D
	time: number
	windows: readonly CityWindow[]
}): void {
	for (const pane of windows) {
		if (((time + pane.phase) / pane.period) % 1 < 0.45) continue
		context.fillStyle = pane.wallColor
		context.fillRect(
			pane.x - 0.4,
			pane.y - 0.4,
			pane.width + 0.8,
			pane.height + 0.8,
		)
	}
}

export function* paintCity({
	random,
	shoreY,
	stage,
}: {
	random: () => number
	shoreY: number
	stage: SceneStage
}): Generator<
	undefined,
	{ canvas: HTMLCanvasElement; windows: CityWindow[] },
	undefined
> {
	const { height, pixelRatio, width } = stage
	const { canvas, context } = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	context.scale(pixelRatio, pixelRatio)
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#070910'],
			[0.5, '#0f0f1e'],
			[0.75, '#2a1a30'],
			[0.86, '#4c2c3a'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)
	const windows = yield* paintBuildings({ context, random, shoreY, stage })
	yield* paintWaterfront({ context, random, shoreY, stage })
	return { canvas, windows }
}

/** The city, far out of focus, behind a film of fine droplets. */
export function* paintFog({
	city,
	random,
	stage,
}: {
	city: HTMLCanvasElement
	random: () => number
	stage: SceneStage
}): Generator<undefined, HTMLCanvasElement, undefined> {
	const { height, isCompact, pixelRatio, unit, width } = stage
	// Shrinking the city to a few pixels, then stretching it, blurs it cheaply.
	const blurWidth = isCompact ? 20 : 46
	const blurred = createLayer({
		height: Math.max(4, Math.round((blurWidth * height) / width)),
		width: blurWidth,
	})
	const third = createLayer({ height: height / 3, width: width / 3 })
	third.context.drawImage(city, 0, 0, width / 3, height / 3)
	blurred.context.imageSmoothingQuality = 'high'
	blurred.context.drawImage(
		third.canvas,
		0,
		0,
		blurred.canvas.width,
		blurred.canvas.height,
	)
	yield

	const { canvas, context } = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	context.scale(pixelRatio, pixelRatio)
	context.imageSmoothingQuality = 'high'
	for (let index = 0; index < 9; index += 1) {
		const angle = (index / 9) * TAU
		context.globalAlpha = 1 / (index + 1)
		context.drawImage(
			blurred.canvas,
			Math.cos(angle) * 15 * unit - 20,
			Math.sin(angle) * 15 * unit - 20,
			width + 40,
			height + 40,
		)
	}
	context.globalAlpha = 1
	yield

	context.globalCompositeOperation = 'lighter'
	const highestLight = isCompact ? 0.89 : 0.72
	for (let index = 0; index < (isCompact ? 12 : 26); index += 1) {
		context.globalAlpha = 0.05 + random() * 0.08
		context.fillStyle = pickRandom(random, [
			'#ffb765',
			'#ff7a5e',
			'#ffdca4',
			'#e87a9c',
		])
		const x = random() * width
		const y = height * lerp(highestLight, 0.98, random())
		fillCircle(context, x, y, (11 + random() * 20) * unit)
	}
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 0.5
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#141823'],
			[0.55, '#262736'],
			[1, '#453a48'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)
	yield

	const clouds = createCloudTexture({
		color: '#dfe4f4',
		cut: 0.32,
		gain: 1.6,
		isRound: false,
		seed: 82,
		size: 256,
	})
	context.globalAlpha = 0.07
	context.drawImage(clouds, 0, 0, width, height)
	yield

	for (let index = 0; index < (width * height) / 150; index += 1) {
		context.globalAlpha = random() * 0.1
		context.fillStyle = random() > 0.45 ? '#eef2ff' : '#05060b'
		const x = random() * width
		const y = random() * height
		fillCircle(context, x, y, 0.3 + random() ** 3)
		if (index % 500 === 499) yield
	}
	return canvas
}

function* paintBuildings({
	context,
	random,
	shoreY,
	stage,
}: {
	context: CanvasRenderingContext2D
	random: () => number
	shoreY: number
	stage: SceneStage
}): Generator<undefined, CityWindow[], undefined> {
	const { unit } = stage
	const windows: CityWindow[] = []
	for (const { heightScale, scale, wallColor } of [
		{ heightScale: 1.15, scale: 0.7, wallColor: '#1a1529' },
		{ heightScale: 0.82, scale: 1, wallColor: '#0b0a12' },
	]) {
		const spacing = 6.6 * scale * unit
		const paneWidth = spacing * 0.5
		const paneHeight = spacing * 0.62
		let left = -30
		while (left < stage.width) {
			const width = (32 + random() * 62) * scale * unit
			const height = (80 + random() ** 1.5 * 190) * unit * heightScale
			const top = shoreY - height
			context.fillStyle = wallColor
			context.fillRect(left, top, width, height + 2)
			if (random() > 0.7) {
				context.fillRect(left + width * 0.45, top - 24 * unit, 2, 25 * unit)
			}
			for (let x = left + 4; x < left + width - 4; x += spacing) {
				for (let y = top + 6; y < shoreY - 6; y += spacing * 1.35) {
					if (random() <= 0.5) continue
					const tint = pickRandom(random, ['#ff8a5c', '#ffe9c4', '#e6eaff'])
					const color = mixColors(toRgb('#ffd08a'), toRgb(tint), random())
					context.fillStyle = toCss(color, 0.45 + random() * 0.55)
					context.fillRect(x, y, paneWidth, paneHeight)
					if (random() <= 0.93) continue
					const phase = random() * 40
					const period = 9 + random() * 22
					windows.push({
						height: paneHeight,
						period,
						phase,
						wallColor,
						width: paneWidth,
						x,
						y,
					})
				}
			}
			left += width + (random() > 0.6 ? 5 * unit : 0)
			yield
		}
	}
	return windows
}

/** Lights along the water's edge, and their broken reflections. */
function* paintWaterfront({
	context,
	random,
	shoreY,
	stage,
}: {
	context: CanvasRenderingContext2D
	random: () => number
	shoreY: number
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const { height, unit, width } = stage
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#2a1a28'],
			[1, '#08070d'],
		],
		top: shoreY,
	})
	context.fillRect(0, shoreY, width, height - shoreY)

	const lights = ['#ffb765', '#ff6f61', '#ffe2b0', '#ff8fa8'].map((color) => ({
		color,
		glow: createGlow(color, 1.4),
	}))
	context.globalCompositeOperation = 'lighter'
	for (let index = 0; index < width / 16; index += 1) {
		const x = random() * width
		const { color, glow } = pickRandom(random, lights)
		const radius = (4 + random() * 6) * unit
		drawGlow(context, glow, { alpha: 0.8, radius, x, y: shoreY - 3 })
		context.globalAlpha = 0.2
		context.fillStyle = color
		for (let ripple = 0; ripple < 9; ripple += 1) {
			context.fillRect(
				x - 3 * unit + Math.sin(ripple * 2 + index) * 2,
				shoreY + 4 + (ripple * (height - shoreY)) / 9,
				(6 - ripple * 0.3) * unit,
				1.6,
			)
		}
		if (index % 20 === 19) yield
	}
}
