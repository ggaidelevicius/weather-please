import type { SceneStage } from './scene'

export type Color = readonly [red: number, green: number, blue: number]

export type ColorStop = readonly [offset: number, color: string]

export type Layer = {
	canvas: HTMLCanvasElement
	context: CanvasRenderingContext2D
}

export type Star = {
	color: string
	phase: number
	radius: number
	x: number
	y: number
}

export const TAU = Math.PI * 2

const GRAIN_SIZE = 160
/** How strongly grain covers a picture, out of 255. */
export const GRAIN_ALPHA = 11

export function bakeLayer({
	height,
	paint,
	stage,
	width,
}: {
	height?: number
	paint: (context: CanvasRenderingContext2D) => void
	stage: SceneStage
	width?: number
}): HTMLCanvasElement {
	const { canvas, context } = createLayer({
		height: (height ?? stage.height) * stage.pixelRatio,
		width: (width ?? stage.width) * stage.pixelRatio,
	})
	context.scale(stage.pixelRatio, stage.pixelRatio)
	paint(context)
	return canvas
}

export function clamp(value: number, min = 0, max = 1): number {
	return Math.min(max, Math.max(min, value))
}

/** Soft fractal texture for haze, powder, and cloud. Only its alpha varies. */
export function createCloudTexture({
	cells = 4,
	color = '#ffffff',
	cut = 0.42,
	gain = 1.9,
	isRound = true,
	octaves = 5,
	seed,
	size,
}: {
	cells?: number
	color?: string
	cut?: number
	gain?: number
	isRound?: boolean
	octaves?: number
	seed: number
	size: number
}): HTMLCanvasElement {
	const sample = createNoise(createRandom(seed))
	const { canvas, context } = createLayer({ height: size, width: size })
	const image = context.createImageData(size, size)
	const rgb = toRgb(color)
	let index = 0
	for (let y = 0; y < size; y += 1) {
		for (let x = 0; x < size; x += 1) {
			let value = 0
			let amplitude = 0.5
			let frequency = cells / size
			for (let octave = 0; octave < octaves; octave += 1) {
				value +=
					amplitude *
					sample(x * frequency + octave * 7.3, y * frequency + octave * 3.1)
				amplitude *= 0.5
				frequency *= 2
			}
			const edge = isRound
				? clamp(1 - Math.hypot(x / size - 0.5, y / size - 0.5) * 2)
				: 1
			const density = value - cut + (isRound ? (edge - 0.5) * 0.5 : 0)
			image.data[index] = rgb[0]
			image.data[index + 1] = rgb[1]
			image.data[index + 2] = rgb[2]
			image.data[index + 3] =
				255 * clamp(density * gain) * smoothstep(edge * 1.6)
			index += 4
		}
	}
	context.putImageData(image, 0, 0)
	return canvas
}

/** A soft round light, to be drawn with `drawGlow`. */
export function createGlow(color: string, power = 1): HTMLCanvasElement {
	const { canvas, context } = createLayer({ height: 128, width: 128 })
	const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
	const rgb = toRgb(color)
	for (let index = 0; index <= 8; index += 1) {
		gradient.addColorStop(
			index / 8,
			toCss(rgb, (1 - index / 8) ** (2.4 / power)),
		)
	}
	context.fillStyle = gradient
	context.fillRect(0, 0, 128, 128)
	return canvas
}

export function createGrainPattern(
	context: CanvasRenderingContext2D,
): CanvasPattern | null {
	return context.createPattern(createGrainTile(GRAIN_ALPHA), 'repeat')
}

/** One repeating square of film grain. */
export function createGrainTile(alpha = 255): HTMLCanvasElement {
	const layer = createLayer({ height: GRAIN_SIZE, width: GRAIN_SIZE })
	const image = layer.context.createImageData(GRAIN_SIZE, GRAIN_SIZE)
	const random = createRandom(4)
	for (let index = 0; index < image.data.length; index += 4) {
		image.data.fill(random() * 255, index, index + 3)
		image.data[index + 3] = alpha
	}
	layer.context.putImageData(image, 0, 0)
	return layer.canvas
}

export function createLayer({
	height,
	width,
}: {
	height: number
	width: number
}): Layer {
	const canvas = document.createElement('canvas')
	canvas.width = Math.max(1, Math.round(width))
	canvas.height = Math.max(1, Math.round(height))
	const context = canvas.getContext('2d')
	if (!context) throw new Error('Unable to create seasonal scene layer')
	return { canvas, context }
}

/** A faint, uneven patch of cloud, to be stretched and drawn a few times. */
export const createMist = ({
	color,
	cut = 0.36,
	seed,
}: {
	color: string
	cut?: number
	seed: number
}) => createCloudTexture({ cells: 3, color, cut, gain: 1.4, seed, size: 256 })

/** Smooth noise from 0 to 1, which repeats every 64 steps. */
export function createNoise(
	random: () => number,
): (x: number, y: number) => number {
	const grid = Float32Array.from({ length: 64 * 64 }, () => random())
	return (x, y) => {
		const column = Math.floor(x)
		const row = Math.floor(y)
		const blendX = smoothstep(x - column)
		const blendY = smoothstep(y - row)
		const at = (right: number, down: number) =>
			grid[((row + down) & 63) * 64 + ((column + right) & 63)] ?? 0
		return lerp(
			lerp(at(0, 0), at(1, 0), blendX),
			lerp(at(0, 1), at(1, 1), blendX),
			blendY,
		)
	}
}

export function createRandom(seed: number): () => number {
	let state = seed
	return () => {
		state = (state + 0x6d2b79f5) | 0
		let value = Math.imul(state ^ (state >>> 15), 1 | state)
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296
	}
}

/** A layer in stage units that can be painted in pieces, between yields. */
export function createStageLayer({
	height,
	pixelRatio,
	width,
}: Pick<SceneStage, 'height' | 'pixelRatio' | 'width'>): Layer {
	const layer = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	layer.context.scale(pixelRatio, pixelRatio)
	return layer
}

/** Positions are fractions of the stage. `depth` is how far down stars reach. */
export function createStars({
	count,
	depth = 0.7,
	seed,
}: {
	count: number
	depth?: number
	seed: number
}): Star[] {
	const random = createRandom(seed)
	return Array.from({ length: count }, () => {
		const x = random()
		const y = random() ** 1.3 * depth
		const radius = 0.4 + random() ** 3 * 1.1
		const phase = random() * TAU
		const color = random() > 0.8 ? '#ffe9d2' : '#dee6ff'
		return { color, phase, radius, x, y }
	})
}

export function createVerticalGradient({
	bottom,
	context,
	stops,
	top,
}: {
	bottom: number
	context: CanvasRenderingContext2D
	stops: readonly ColorStop[]
	top: number
}): CanvasGradient {
	const gradient = context.createLinearGradient(0, top, 0, bottom)
	for (const [offset, color] of stops) gradient.addColorStop(offset, color)
	return gradient
}

/** Leaves `globalAlpha` changed, so many glows can be drawn cheaply in a row. */
export function drawGlow(
	context: CanvasRenderingContext2D,
	glow: HTMLCanvasElement,
	{
		alpha,
		radius,
		x,
		y,
	}: { alpha: number; radius: number; x: number; y: number },
): void {
	if (alpha <= 0.004) return
	context.globalAlpha = Math.min(1, alpha)
	context.drawImage(glow, x - radius, y - radius, radius * 2, radius * 2)
}

export function drawStars({
	alpha,
	context,
	stage,
	stars,
	time,
}: {
	alpha: number
	context: CanvasRenderingContext2D
	stage: SceneStage
	stars: readonly Star[]
	time: number
}): void {
	if (alpha <= 0) return
	for (const star of stars) {
		context.globalAlpha =
			alpha * (0.55 + 0.3 * Math.sin(time * 0.8 + star.phase))
		context.fillStyle = star.color
		fillCircle(
			context,
			star.x * stage.width,
			star.y * stage.height,
			star.radius,
		)
	}
	context.globalAlpha = 1
}

/** Fills the whole stage with one gradient, from top to bottom. */
export function fillBackdrop({
	context,
	stage: { height, width },
	stops,
}: {
	context: CanvasRenderingContext2D
	stage: SceneStage
	stops: readonly ColorStop[]
}): void {
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops,
		top: 0,
	})
	context.fillRect(0, 0, width, height)
}

export function fillCircle(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
): void {
	context.beginPath()
	context.arc(x, y, radius, 0, TAU)
	context.fill()
}

/** Traces and fills everything below the line that `getY` describes. */
export function fillRidge({
	context,
	fill,
	getY,
	stage,
	step = 4,
}: {
	context: CanvasRenderingContext2D
	/** Leave out to only trace the path, for clipping. */
	fill?: CanvasGradient | string
	getY: (x: number) => number
	stage: SceneStage
	step?: number
}): void {
	const { height, width } = stage
	context.beginPath()
	context.moveTo(-6, height + 4)
	for (let x = -6; x <= width + 10; x += step) context.lineTo(x, getY(x))
	context.lineTo(width + 10, height + 4)
	context.closePath()
	if (fill) {
		context.fillStyle = fill
		context.fill()
	}
}

/** A slow wave between -1 and 1 that never quite repeats itself. */
export function getDrift(time: number, seed = 0): number {
	return Math.sin(time + seed) * 0.6 + Math.sin(time * 1.73 + seed * 2.1) * 0.4
}

/** Rolling, hand-drawn-looking noise between about -1 and 1, for hills. */
export function getHillNoise(
	x: number,
	frequency: number,
	seed: number,
): number {
	const along = (x / 1280) * frequency * 5 + seed * 1.7
	return (
		Math.sin(along) * 0.5 +
		Math.sin(along * 2.17 + seed) * 0.27 +
		Math.sin(along * 4.9 + seed * 2) * 0.12 +
		Math.sin(along * 11.3 + seed) * 0.045 +
		Math.sin(along * 27 + seed * 3) * 0.018
	)
}

export function lerp(from: number, to: number, progress: number): number {
	return from + (to - from) * progress
}

export function mixColors(from: Color, to: Color, progress: number): Color {
	return [
		lerp(from[0], to[0], progress),
		lerp(from[1], to[1], progress),
		lerp(from[2], to[2], progress),
	]
}

export function pickRandom<T>(random: () => number, items: readonly T[]): T {
	return items[Math.floor(random() * items.length)]
}

export function smoothstep(value: number): number {
	const progress = clamp(value)
	return progress * progress * (3 - 2 * progress)
}

/** Blurs by shrinking and stretching, which is quick in every browser. */
export function softenCanvas(
	source: HTMLCanvasElement,
	factor: 2 | 4 | 8 | 16,
): HTMLCanvasElement {
	let softened = source
	for (let shrunk = 2; shrunk <= factor; shrunk *= 2) {
		softened = resizeCanvas(softened, 0.5)
	}
	while (softened.width < source.width / 2) {
		softened = resizeCanvas(softened, 2)
	}
	return softened
}

export function toCss(color: Color, alpha = 1): string {
	return `rgba(${Math.round(color[0])},${Math.round(color[1])},${Math.round(color[2])},${alpha})`
}

export function toHex(color: Color): string {
	return `#${color
		.map((channel) =>
			Math.round(clamp(channel, 0, 255))
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')}`
}

/** Reads a six-digit hex color. */
export function toRgb(color: string): Color {
	return [
		Number.parseInt(color.slice(1, 3), 16),
		Number.parseInt(color.slice(3, 5), 16),
		Number.parseInt(color.slice(5, 7), 16),
	]
}

function resizeCanvas(
	source: HTMLCanvasElement,
	scale: number,
): HTMLCanvasElement {
	const { canvas, context } = createLayer({
		height: source.height * scale,
		width: source.width * scale,
	})
	context.imageSmoothingQuality = 'high'
	context.drawImage(source, 0, 0, canvas.width, canvas.height)
	return canvas
}
