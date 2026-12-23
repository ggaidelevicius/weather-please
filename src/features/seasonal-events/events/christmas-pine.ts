import {
	clamp,
	type Color,
	lerp,
	mixColors,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

export type PineBulb = {
	/** Bottom bulbs come on first. From 0 to 1. */
	delay: number
	/** 1 for bulbs that face the viewer, falling to 0 behind the tree. */
	nearness: number
	phase: number
	x: number
	y: number
}

type Fan = {
	/** Sideways and towards the viewer, as parts of a unit circle. */
	directionX: number
	directionZ: number
	reach: number
}

type Tones = { dark: Color; mid: Color; tip: Color }

const TRUNK_PIECES = 40
const FANS_PER_TIER = 8
const LAMPLIGHT: Color = [150, 108, 58]

/**
 * A Norfolk pine: level tiers of branches, each a flat fan of cords that turn up
 * at the ends. Returns where its bulbs hang, if it has any.
 */
export function* growChristmasPine({
	bark,
	context,
	dark,
	hasBulbs = false,
	height,
	lamplight = 0,
	mid,
	random,
	spread = 0.19,
	tip,
	x,
	y,
}: {
	bark?: string
	context: CanvasRenderingContext2D
	dark: string
	hasBulbs?: boolean
	height: number
	/** How strongly the tree is lit from within, from 0 to 1. */
	lamplight?: number
	mid: string
	random: () => number
	/** Reach of the longest branches, as a part of the height. */
	spread?: number
	tip: string
	x: number
	/** Where it meets the ground. */
	y: number
}): Generator<undefined, PineBulb[], undefined> {
	const tones = { dark: toRgb(dark), mid: toRgb(mid), tip: toRgb(tip) }
	const bulbs: PineBulb[] = []
	context.lineCap = 'round'
	drawTrunk({
		bark: bark ? toRgb(bark) : null,
		context,
		height,
		random,
		tones,
		x,
		y,
	})

	// Bottom to top, and back to front within each tier.
	const tierCount = Math.round(clamp(height / 10.5, 9, 25))
	for (let tier = tierCount - 1; tier >= 0; tier -= 1) {
		const fall = (tier + 0.35) / tierCount
		const tierY = y - height * (0.985 - fall * 0.86)
		const reach =
			height *
			spread *
			(0.07 + fall ** 0.8) *
			(fall > 0.86 ? 1 - (fall - 0.86) * 1.6 : 1)
		for (const fan of createFans({ random, reach, tier })) {
			drawFan({
				context,
				fan,
				lamplight,
				random,
				tones,
				treeHeight: height,
				x,
				y: tierY,
			})
			if (hasBulbs) {
				bulbs.push(
					...hangBulbs({ fall, fan, random, treeHeight: height, x, y: tierY }),
				)
			}
		}
		yield
	}
	return bulbs
}

function createFans({
	random,
	reach,
	tier,
}: {
	random: () => number
	reach: number
	tier: number
}): Fan[] {
	return Array.from({ length: FANS_PER_TIER }, (_, index) => {
		const angle =
			((index + (tier % 2) * 0.5 + (random() - 0.5) * 0.35) / FANS_PER_TIER) *
			TAU
		return {
			directionX: Math.cos(angle),
			directionZ: Math.sin(angle),
			reach: reach * (0.84 + random() * 0.26),
		}
	}).sort((first, second) => first.directionZ - second.directionZ)
}

function drawFan({
	context,
	fan,
	lamplight,
	random,
	tones,
	treeHeight,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	fan: Fan
	lamplight: number
	random: () => number
	tones: Tones
	treeHeight: number
	x: number
	y: number
}) {
	const { directionX, reach } = fan
	const nearness = getNearness(fan)
	const base = mixColors(tones.dark, tones.mid, 0.12 + nearness * 0.8)
	const cordCount = Math.max(
		5,
		Math.round(reach / clamp(treeHeight * 0.0125, 1.3, 3.6)),
	)
	const side = Math.sign(directionX) || 1
	const sideways = Math.abs(directionX)
	for (let cord = 1; cord <= cordCount; cord += 1) {
		const along = cord / cordCount
		const root = getBranchPoint({ along, fan, x, y })
		const length = reach * 0.27 * (1.12 - along * 0.62)
		const heat = clamp(
			lamplight * (0.35 + nearness * 0.65) * (0.35 + random() * 0.75),
		)
		const tipBlend = clamp(
			along ** 2 * 0.5 * (0.3 + nearness) + random() * 0.13,
		)
		context.strokeStyle = toCss(
			mixColors(mixColors(base, tones.tip, tipBlend), LAMPLIGHT, heat * 0.42),
		)
		context.lineWidth =
			clamp(treeHeight * 0.0056, 0.6, 1.9) * (1.1 - along * 0.35)
		for (const direction of [-1, 1]) {
			// Cords seen side-on splay left and right; seen end-on they fan out.
			const tipX =
				(side * 0.52 * sideways + direction * 0.62 * (1 - sideways * 0.7)) *
				length
			const tipY =
				-length * (0.34 + random() * 0.2) +
				direction * directionX * length * 0.1
			context.beginPath()
			context.moveTo(root.x, root.y)
			context.quadraticCurveTo(
				root.x + tipX * 0.75,
				root.y + length * 0.06,
				root.x + tipX,
				root.y + tipY,
			)
			context.stroke()
		}
	}
}

function drawTrunk({
	bark,
	context,
	height,
	random,
	tones,
	x,
	y,
}: {
	bark: Color | null
	context: CanvasRenderingContext2D
	height: number
	random: () => number
	tones: Tones
	x: number
	y: number
}) {
	for (let piece = 0; piece < TRUNK_PIECES; piece += 1) {
		const rise = piece / TRUNK_PIECES
		context.strokeStyle = toCss(
			bark
				? mixColors(bark, tones.dark, random() * 0.6)
				: mixColors(tones.dark, tones.mid, random() * 0.7),
		)
		context.lineWidth = height * lerp(0.0215, 0.004, rise)
		context.beginPath()
		context.moveTo(x, y - height * rise)
		context.lineTo(x, y - height * (rise + 0.028))
		context.stroke()
	}
}

/** Branches sag a little, then lift towards their tips. */
const getBranchPoint = ({
	along,
	fan,
	x,
	y,
}: {
	along: number
	fan: Fan
	x: number
	y: number
}) => ({
	x: x + fan.directionX * fan.reach * along,
	y:
		y +
		fan.directionZ * fan.reach * 0.13 * along +
		fan.reach * (0.16 * along - 0.25 * along ** 3),
})

const getNearness = (fan: Fan) => (fan.directionZ + 1) / 2

function hangBulbs({
	fall,
	fan,
	random,
	treeHeight,
	x,
	y,
}: {
	fall: number
	fan: Fan
	random: () => number
	treeHeight: number
	x: number
	y: number
}): PineBulb[] {
	const isHidden = fan.directionZ <= -0.3
	if (isHidden || random() <= 0.12) return []
	const positions =
		fan.reach > treeHeight * 0.1 ? [0.55 + random() * 0.12, 0.93] : [0.9]
	return positions.map((along) => {
		const point = getBranchPoint({ along, fan, x, y })
		const phase = random() * TAU
		const delay = clamp(1 - fall + random() * 0.1)
		return {
			delay,
			nearness: getNearness(fan),
			phase,
			x: point.x,
			y: point.y - fan.reach * 0.03,
		}
	})
}
