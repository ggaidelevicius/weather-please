import {
	createLayer,
	createRandom,
	fillCircle,
	mixColors,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

type LeafTone = { color: string; vein: string }

const SPRITE_SIZE = 96
const PETAL_COUNT = 5
const STAMEN_COUNT = 15
const PETAL_VEINS = [-5, 0, 5]
const PEACH_FLECKS = 260
const LEAF_VEIN_COUNT = 7
const LEAF_SPOT_COUNT = 14
const SIDES = [-1, 1]

const AUTUMN_TONES: readonly LeafTone[] = [
	{ color: '#7d4320', vein: '#c98a4a' },
	{ color: '#96602a', vein: '#d6a35a' },
	{ color: '#5f2e1c', vein: '#a4623c' },
	{ color: '#8a5526', vein: '#c9924c' },
]
const SUMMER_TONES: readonly LeafTone[] = [
	{ color: '#182a29', vein: '#857a4c' },
	{ color: '#20332d', vein: '#a08a50' },
	{ color: '#132222', vein: '#5c6548' },
	{ color: '#2a3a2e', vein: '#b8964f' },
]

export const createAutumnLeaves = () => createLeaves(AUTUMN_TONES)

export const createBlossoms = () =>
	[1, 2, 3, 4].map((seed) =>
		createBlossom({ openness: 0.7 + seed * 0.08, seed }),
	)

export const createBud = () =>
	createSprite((context) => {
		const shade = context.createRadialGradient(-6, -10, 2, 0, 0, 26)
		shade.addColorStop(0, '#bb7f8f')
		shade.addColorStop(1, '#5d2f42')
		context.fillStyle = shade
		context.beginPath()
		context.moveTo(0, -24)
		context.bezierCurveTo(18, -14, 15, 14, 0, 18)
		context.bezierCurveTo(-15, 14, -18, -14, 0, -24)
		context.fill()

		context.fillStyle = '#34252c'
		context.beginPath()
		context.moveTo(-11, 8)
		context.quadraticCurveTo(0, 0, 11, 8)
		context.quadraticCurveTo(6, 24, 0, 24)
		context.quadraticCurveTo(-6, 24, -11, 8)
		context.fill()
	})

export const createLoosePetal = () =>
	createSprite((context) => {
		context.fillStyle = '#b78b98'
		context.beginPath()
		context.moveTo(0, 30)
		context.bezierCurveTo(-30, 10, -26, -28, 0, -26)
		context.bezierCurveTo(26, -28, 30, 10, 0, 30)
		context.fill()
	})

/** Two ripe peaches, that hang from the top of their sprites. */
export const createPeaches = () =>
	[1, 2].map((seed) =>
		createSprite((context) => paintPeach(context, createRandom(seed))),
	)

export const createSummerLeaves = () => createLeaves(SUMMER_TONES)

export function drawFoliage({
	alpha = 1,
	angle,
	context,
	isMirrored = false,
	size,
	sprite,
	x,
	y,
}: {
	alpha?: number
	angle: number
	context: CanvasRenderingContext2D
	isMirrored?: boolean
	size: number
	sprite: HTMLCanvasElement
	x: number
	y: number
}): void {
	context.save()
	context.translate(x, y)
	context.rotate(angle)
	if (isMirrored) context.scale(-1, 1)
	context.globalAlpha = alpha
	context.drawImage(sprite, -size / 2, -size / 2, size, size)
	context.restore()
}

const createBlossom = ({
	openness,
	seed,
}: {
	openness: number
	seed: number
}) =>
	createSprite((context) => {
		const random = createRandom(seed)
		const turn = random() * TAU
		for (let index = 0; index < PETAL_COUNT; index += 1) {
			context.save()
			context.rotate(
				turn + (index / PETAL_COUNT) * TAU + (random() - 0.5) * 0.14,
			)
			const breadth = (0.86 + random() * 0.2) * (0.62 + 0.38 * openness)
			context.scale(breadth, 0.94 + random() * 0.14)
			paintPetal(context, 0.84 + random() * 0.2)
			context.restore()
		}
		paintStamens(context, random)
	})

/** A leaf that hangs from the top of its sprite. */
const createLeaf = ({ color, vein }: LeafTone, seed: number) =>
	createSprite((context) => {
		const random = createRandom(seed)
		const curl = (random() - 0.5) * 9
		const baseColor = toRgb(color)
		const veinColor = toRgb(vein)
		context.translate(0, -40)
		context.strokeStyle = toCss(mixColors(baseColor, veinColor, 0.4))
		context.lineWidth = 1.6
		context.beginPath()
		context.moveTo(0, -7)
		context.lineTo(0, 12)
		context.stroke()

		for (const side of SIDES) {
			const isLit = side < 0
			const shade = context.createLinearGradient(side * 24, 10, 0, 70)
			shade.addColorStop(
				0,
				toCss(mixColors(baseColor, veinColor, isLit ? 0.32 : 0.05)),
			)
			shade.addColorStop(
				1,
				toCss(mixColors(baseColor, [8, 8, 12], isLit ? 0.18 : 0.42)),
			)
			context.save()
			traceHalfLeaf({ context, curl, side })
			context.fillStyle = shade
			context.fill()
			context.clip()
			context.lineWidth = 0.8
			context.strokeStyle = toCss(veinColor, 0.3)
			for (let index = 0; index < LEAF_VEIN_COUNT; index += 1) {
				const y = 16 + index * 8
				context.beginPath()
				context.moveTo(curl * (index / 9), y)
				context.quadraticCurveTo(side * 10, y + 4, side * 24, y + 11)
				context.stroke()
			}
			for (let index = 0; index < LEAF_SPOT_COUNT; index += 1) {
				context.fillStyle = toCss([20, 12, 12], 0.16 * random())
				const x = side * random() * 20
				const y = 14 + random() * 60
				fillCircle(context, x, y, 0.8 + random() * 2.6)
			}
			context.restore()
		}

		context.strokeStyle = toCss(veinColor, 0.5)
		context.lineWidth = 1.1
		context.beginPath()
		context.moveTo(0, 6)
		context.quadraticCurveTo(curl * 0.4, 46, curl, 82)
		context.stroke()
	})

const createLeaves = (tones: readonly LeafTone[]) =>
	tones.map((tone, index) => createLeaf(tone, index + 1))

/** Sprites are drawn around their middle, and scaled as they are used. */
const createSprite = (paint: (context: CanvasRenderingContext2D) => void) => {
	const { canvas, context } = createLayer({
		height: SPRITE_SIZE,
		width: SPRITE_SIZE,
	})
	context.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2)
	paint(context)
	return canvas
}

/** Golden towards the sunset below, and blushed where the day has caught it. */
function paintPeach(context: CanvasRenderingContext2D, random: () => number) {
	context.strokeStyle = '#4a3a28'
	context.lineCap = 'round'
	context.lineWidth = 3
	context.beginPath()
	context.moveTo(0, -46)
	context.lineTo(1, -26)
	context.stroke()

	context.beginPath()
	context.moveTo(0, -26)
	context.bezierCurveTo(16, -36, 34, -22, 32, 4)
	context.bezierCurveTo(30, 26, 14, 36, 1, 37)
	context.bezierCurveTo(-14, 36, -30, 26, -32, 4)
	context.bezierCurveTo(-34, -22, -16, -36, 0, -26)
	context.clip()
	const skin = context.createRadialGradient(-10, 16, 3, 0, 2, 40)
	skin.addColorStop(0, '#b67d45')
	skin.addColorStop(0.4, '#9f5e3a')
	skin.addColorStop(0.75, '#773830')
	skin.addColorStop(1, '#3c1c22')
	context.fillStyle = skin
	context.fillRect(-48, -48, 96, 96)

	// Fine flecks look like down on the skin.
	for (let index = 0; index < PEACH_FLECKS; index += 1) {
		context.fillStyle =
			random() > 0.5 ? 'rgba(240,190,130,.07)' : 'rgba(80,20,26,.1)'
		const x = (random() - 0.5) * 68
		const y = (random() - 0.5) * 72
		fillCircle(context, x, y, 0.8 + random() * 2)
	}

	context.strokeStyle = 'rgba(70,22,26,.55)'
	context.lineWidth = 2
	context.beginPath()
	context.moveTo(0, -26)
	context.bezierCurveTo(13, -12, 13, 14, 2, 36)
	context.stroke()
	context.strokeStyle = 'rgba(236,176,112,.2)'
	context.lineWidth = 1.6
	context.beginPath()
	context.moveTo(-2.4, -25)
	context.bezierCurveTo(10.6, -12, 10.6, 14, -0.4, 36)
	context.stroke()
}

function paintPetal(context: CanvasRenderingContext2D, brightness: number) {
	const shade = context.createLinearGradient(0, 0, 0, -38)
	const shadeTo = (offset: number, [red, green, blue]: readonly number[]) =>
		shade.addColorStop(
			offset,
			toCss([red * brightness, green * brightness, blue * brightness]),
		)
	shadeTo(0, [120, 58, 78])
	shadeTo(0.35, [176, 118, 134])
	shadeTo(1, [206, 168, 176])
	context.fillStyle = shade
	context.beginPath()
	context.moveTo(0, 0)
	context.bezierCurveTo(-15, -8, -23, -28, -9, -38)
	// Cherry petals have a small notch at the tip.
	context.quadraticCurveTo(-3, -40, 0, -34)
	context.quadraticCurveTo(3, -40, 9, -38)
	context.bezierCurveTo(23, -28, 15, -8, 0, 0)
	context.fill()

	context.strokeStyle = 'rgba(92,40,60,.22)'
	context.lineWidth = 0.9
	for (const offset of PETAL_VEINS) {
		context.beginPath()
		context.moveTo(0, -4)
		context.quadraticCurveTo(offset * 0.8, -18, offset * 1.3, -30)
		context.stroke()
	}
}

function paintStamens(context: CanvasRenderingContext2D, random: () => number) {
	context.lineWidth = 0.9
	for (let index = 0; index < STAMEN_COUNT; index += 1) {
		const angle = random() * TAU
		const length = 7 + random() * 9
		const x = Math.cos(angle) * length
		const y = Math.sin(angle) * length
		context.strokeStyle = 'rgba(214,168,170,.7)'
		context.beginPath()
		context.moveTo(0, 0)
		context.lineTo(x, y)
		context.stroke()
		context.fillStyle = '#c99a62'
		fillCircle(context, x, y, 1.5)
	}
	context.fillStyle = 'rgba(98,34,56,.8)'
	fillCircle(context, 0, 0, 4)
}

function traceHalfLeaf({
	context,
	curl,
	side,
}: {
	context: CanvasRenderingContext2D
	curl: number
	side: number
}) {
	context.beginPath()
	context.moveTo(0, 8)
	context.bezierCurveTo(side * 20, 16, side * 26, 42, curl, 84)
	context.quadraticCurveTo(curl * 0.4, 46, 0, 8)
	context.closePath()
}
