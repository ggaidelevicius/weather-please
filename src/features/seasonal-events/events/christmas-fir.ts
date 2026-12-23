import { clamp, mixColors, TAU, toCss, toRgb } from '../scene-kit/drawing'

export type FirBulb = {
	/** From 0 at the back of the tree to 1 at the front. */
	nearness: number
	/** From 0 to 1: which bulbs come on first. */
	order: number
	phase: number
	x: number
	y: number
}

export type FirColors = {
	dark: string
	mid: string
	snowHigh: string
	snowLow: string
	tip: string
}

type Bough = {
	/** Sideways reach, from -1 at the left to 1 at the right. */
	across: number
	/** From -1 pointing away from the viewer to 1 pointing at them. */
	forward: number
	length: number
	/** From 0 at the top of the tree to 1 at the bottom. */
	level: number
}

type Fir = {
	colors: FirColors
	context: CanvasRenderingContext2D
	/** Brightens the needles near the trunk, as if lit from inside. */
	hasInnerLight: boolean
	height: number
	random: () => number
	/** The share of possible snow lumps that are there. */
	snow: number
	snowLumpSize: number
	x: number
	/** Where it meets the ground. */
	y: number
}

type PointOnBough = (along: number) => { x: number; y: number }

const BOUGHS_PER_SLICE = 6
const NEEDLE_DIRECTIONS = [-1, 0.2, 1]

/**
 * Grows a fir bough by bough, with its needles and snow. Pauses now and then,
 * so that a large tree does not hold up the page. Returns the spots for bulbs,
 * which are only chosen when `hasBulbs` is set.
 */
export function* growFir({
	hasBulbs = false,
	hasInnerLight = false,
	snowLumpSize = 1,
	spread,
	...rest
}: Omit<Fir, 'hasInnerLight' | 'snowLumpSize'> & {
	hasBulbs?: boolean
	hasInnerLight?: boolean
	snowLumpSize?: number
	/** The reach of the lowest boughs, as a share of the height. */
	spread: number
}): Generator<undefined, FirBulb[], undefined> {
	const fir: Fir = { ...rest, hasInnerLight, snowLumpSize }
	const { random } = fir
	const bulbs: FirBulb[] = []

	paintTrunk(fir)
	const boughs = createBoughs({ height: fir.height, random, spread })
	for (const [index, bough] of boughs.entries()) {
		if (index % BOUGHS_PER_SLICE === 0) yield
		const getPoint = traceBough(fir, bough)
		paintNeedles(fir, bough, getPoint)
		if (bough.level > 0.03) paintSnow(fir, bough, getPoint)
		if (hasBulbs && bough.forward > -0.25 && random() > 0.42) {
			const { x, y } = getPoint(0.55 + random() * 0.42)
			const phase = random() * TAU
			const order = random()
			bulbs.push({ nearness: getNearness(bough), order, phase, x, y: y + 1 })
		}
	}
	return bulbs
}

function createBoughs({
	height,
	random,
	spread,
}: {
	height: number
	random: () => number
	spread: number
}): Bough[] {
	const levelCount = Math.round(clamp(height / 9, 12, 34))
	const boughs: Bough[] = []
	for (let index = 0; index < levelCount; index += 1) {
		const level = (index + 0.3) / levelCount
		const reach = height * spread * level ** 0.82 + height * 0.012
		const count = Math.round(5 + level * 9)
		for (let spoke = 0; spoke < count; spoke += 1) {
			const angle = ((spoke + random()) / count) * TAU
			const boughLevel = level + (random() - 0.5) * 0.02
			const length = reach * (0.78 + random() * 0.34)
			boughs.push({
				across: Math.cos(angle),
				forward: Math.sin(angle),
				length,
				level: boughLevel,
			})
		}
	}
	// Back to front, and from the ground up, so upper boughs lie over lower ones.
	return boughs.sort(
		(first, second) => getPaintOrder(first) - getPaintOrder(second),
	)
}

function getNearness({ forward }: Bough): number {
	return (forward + 1) / 2
}

function getPaintOrder({ forward, level }: Bough): number {
	return forward + (1 - level) * 1.1
}

function getSide({ across }: Bough): number {
	return Math.sign(across) || 1
}

function getStepCount({ length }: Bough): number {
	return Math.max(4, Math.round(length / 2.6))
}

function paintNeedles(
	{ colors, context, hasInnerLight, height, random }: Fir,
	bough: Bough,
	getPoint: PointOnBough,
) {
	const nearness = getNearness(bough)
	const side = getSide(bough)
	const stepCount = getStepCount(bough)
	const baseColor = mixColors(toRgb(colors.dark), toRgb(colors.mid), nearness)
	const tipColor = toRgb(colors.tip)
	const needleLength = clamp(height * 0.03, 2.4, 10)
	// Boughs that point at the viewer show their needles foreshortened.
	const foreshortening = 0.45 + 0.55 * Math.abs(bough.across)

	context.lineWidth = clamp(height * 0.0052, 0.7, 1.7)
	for (let step = 1; step <= stepCount; step += 1) {
		const along = step / stepCount
		const { x, y } = getPoint(along)
		const innerLight = hasInnerLight ? (1 - along) * 0.2 : 0
		const brightness = clamp(
			along ** 2 * 0.55 * nearness + random() * 0.14 + innerLight,
		)
		context.strokeStyle = toCss(mixColors(baseColor, tipColor, brightness))
		for (const direction of NEEDLE_DIRECTIONS) {
			const angle =
				(side > 0 ? 0 : Math.PI) +
				direction * side * (0.75 + random() * 0.35) * (1 - along * 0.4) +
				side * 0.18
			const length = needleLength * (0.7 + random() * 0.6) * (1 - along * 0.35)
			context.beginPath()
			context.moveTo(x, y)
			context.lineTo(
				x + Math.cos(angle) * length * foreshortening,
				y + Math.sin(angle) * length * 0.8 + length * 0.2,
			)
			context.stroke()
		}
	}
}

/** Snow sits on the outer half of each bough, in broken lumps. */
function paintSnow(
	{ colors, context, height, random, snow, snowLumpSize }: Fir,
	bough: Bough,
	getPoint: PointOnBough,
) {
	const nearness = getNearness(bough)
	const tilt = getSide(bough) * 0.24
	const lowColor = toRgb(colors.snowLow)
	const highColor = toRgb(colors.snowHigh)
	const lumpCount = (getStepCount(bough) * 0.8) / snowLumpSize

	for (let index = 0; index < lumpCount; index += 1) {
		const along = 0.32 + random() * 0.66
		if (random() > snow) continue
		const { x, y } = getPoint(along)
		const size =
			clamp(height * 0.0075, 0.8, 2.8) *
			snowLumpSize *
			(0.55 + random() * 0.8) *
			(0.55 + nearness * 0.6)
		const brightness = clamp(nearness * 0.6 + random() * 0.42)
		context.fillStyle = toCss(mixColors(lowColor, highColor, brightness), 0.92)
		context.beginPath()
		context.ellipse(x, y - size * 0.6, size * 1.5, size * 0.72, tilt, 0, TAU)
		context.fill()
	}
}

function paintTrunk({ colors, context, height, x, y }: Fir) {
	context.lineCap = 'round'
	context.strokeStyle = colors.dark
	context.lineWidth = height * 0.022
	context.beginPath()
	context.moveTo(x, y)
	context.lineTo(x, y - height * 0.97)
	context.stroke()
}

/** A bough leaves the trunk, sags under its own weight, and lifts at the tip. */
function traceBough(
	fir: Fir,
	{ across, forward, length, level }: Bough,
): PointOnBough {
	const rootY = fir.y - fir.height * (0.975 - level * 0.84)
	const reach = length * across
	const drop = length * (0.2 + 0.24 * level) + forward * length * 0.22
	return (along) => ({
		x: fir.x + reach * along,
		y:
			rootY +
			drop * along * along -
			length * 0.1 * Math.sin(along * Math.PI * 0.9) -
			Math.max(0, along - 0.8) * length * 0.22,
	})
}
