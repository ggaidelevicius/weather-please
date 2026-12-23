import {
	type ColorStop,
	createVerticalGradient,
	fillCircle,
} from '../scene-kit/drawing'

/** A light in the town that comes on as evening falls. */
export type EidLamp = {
	color: string
	/** Light spilling from an arch of the mosque, not a window. */
	isArch: boolean
	/** Seconds after the scene starts. */
	litAt: number
	size: number
	x: number
	y: number
}

/** Sizes are in multiples of `scale`. Heights are measured up from the ground. */
export type MosquePlan = {
	arch: {
		/** How far the arch reaches below the ground line. */
		footing: number
		halfWidth: number
		shoulder: number
		spacing: number
		spring: number
		tip: number
	}
	balconies: {
		flare: number
		heights: readonly number[]
		lampReach: number
		lampRise: number
		lampSpacing: number
		lipHeight: number
		lipRise: number
	}
	dome: Dome
	drum: Block
	finial: {
		ballRadius: number
		ballRise: number
		halfWidth: number
		height: number
	}
	gallery: Block
	hall: Block & { hasBattlements: boolean }
	minaret: Block & { distance: number }
	shade: { halfWidth: number; stops: readonly ColorStop[] }
	sideDomes: Dome & { distance: number }
	spire: {
		bottom: number
		halfWidth: number
		tip: number
		waist: number
		waistHalfWidth: number
	}
	turret: Block
}

type Block = { halfWidth: number; height: number; top: number }

type Dome = { bottom: number; radius: number }

type MosquePlace = {
	context: CanvasRenderingContext2D
	plan: MosquePlan
	scale: number
	x: number
	y: number
}

const SIDES = [-1, 1]
const ARCH_INDEXES = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
/** The lamps along the balconies of both minarets. */
export function createBalconyLamps({
	color,
	getLitAt,
	plan,
	scale,
	size,
	x,
	y,
}: {
	color: string
	getLitAt: (height: number) => number
	plan: MosquePlan
	scale: number
	size: number
	x: number
	y: number
}): EidLamp[] {
	const { balconies } = plan
	const lamps: EidLamp[] = []
	for (const side of SIDES) {
		for (const balconyHeight of balconies.heights) {
			const height = balconyHeight + balconies.lampRise
			for (
				let index = -balconies.lampReach;
				index <= balconies.lampReach;
				index += 1
			) {
				lamps.push({
					color,
					isArch: false,
					litAt: getLitAt(height),
					size,
					x:
						x +
						side * plan.minaret.distance * scale +
						index * balconies.lampSpacing * scale,
					y: y - height * scale,
				})
			}
		}
	}
	return lamps
}

/** Fills the arcade, and returns where each arch stands. */
export function paintArcade({
	context,
	fill,
	plan,
	scale,
	x,
	y,
}: MosquePlace & { fill: CanvasGradient | string }): number[] {
	const { arch } = plan
	const halfWidth = arch.halfWidth * scale
	const bottom = y + arch.footing * scale
	const spring = y - arch.spring * scale
	const shoulder = y - arch.shoulder * scale
	context.fillStyle = fill
	return ARCH_INDEXES.map((index) => {
		const center = x + index * arch.spacing * scale
		context.beginPath()
		context.moveTo(center - halfWidth, bottom)
		context.lineTo(center - halfWidth, spring)
		context.quadraticCurveTo(
			center - halfWidth,
			shoulder,
			center,
			y - arch.tip * scale,
		)
		context.quadraticCurveTo(
			center + halfWidth,
			shoulder,
			center + halfWidth,
			spring,
		)
		context.lineTo(center + halfWidth, bottom)
		context.fill()
		return center
	})
}

/** A band of warm or cool air that thickens towards the ground. */
export function paintGroundHaze({
	bottom,
	color,
	context,
	height,
	width,
}: {
	bottom: number
	/** Red, green, and blue, separated by commas. */
	color: string
	context: CanvasRenderingContext2D
	height: number
	width: number
}): void {
	context.fillStyle = createVerticalGradient({
		bottom,
		context,
		stops: [
			[0, `rgba(${color},0)`],
			[1, `rgba(${color},.2)`],
		],
		top: bottom - height,
	})
	context.fillRect(0, bottom - height, width, height)
}

export function paintMosque({ context, plan, scale, x, y }: MosquePlace): void {
	const shadeWidth = plan.shade.halfWidth * scale
	const shade = context.createLinearGradient(
		x - shadeWidth,
		0,
		x + shadeWidth,
		0,
	)
	for (const [offset, color] of plan.shade.stops) {
		shade.addColorStop(offset, color)
	}
	context.fillStyle = shade

	const place = { context, plan, scale, x, y }
	fillBlock(place, plan.hall)
	if (plan.hall.hasBattlements) {
		for (let index = -11; index <= 11; index += 1) {
			context.fillRect(
				x + index * 4 * scale - 1.2 * scale,
				y - 29.4 * scale,
				2.4 * scale,
				3 * scale,
			)
		}
	}
	fillBlock(place, plan.gallery)
	fillBlock(place, plan.drum)
	fillDome(place, plan.dome)
	for (const side of SIDES) {
		fillDome(
			{ ...place, x: x + side * plan.sideDomes.distance * scale },
			plan.sideDomes,
		)
	}
	for (const side of SIDES) {
		paintMinaret({ ...place, x: x + side * plan.minaret.distance * scale })
	}
}

function fillBlock(
	{ context, scale, x, y }: MosquePlace,
	{ halfWidth, height, top }: Block,
) {
	context.fillRect(
		x - halfWidth * scale,
		y - top * scale,
		halfWidth * 2 * scale,
		height * scale,
	)
}

function fillDome({ context, plan, scale, x, y }: MosquePlace, dome: Dome) {
	const { finial } = plan
	const bottom = y - dome.bottom * scale
	const radius = dome.radius * scale
	const top = bottom - radius * 1.4
	context.beginPath()
	context.moveTo(x - radius, bottom)
	context.bezierCurveTo(
		x - radius * 1.14,
		bottom - radius * 0.78,
		x - radius * 0.46,
		bottom - radius * 1.08,
		x,
		top,
	)
	context.bezierCurveTo(
		x + radius * 0.46,
		bottom - radius * 1.08,
		x + radius * 1.14,
		bottom - radius * 0.78,
		x + radius,
		bottom,
	)
	context.fill()
	context.fillRect(
		x - finial.halfWidth * scale,
		top - finial.height * scale,
		finial.halfWidth * 2 * scale,
		(finial.height + 1) * scale,
	)
	fillCircle(
		context,
		x,
		top - finial.ballRise * scale,
		finial.ballRadius * scale,
	)
}

function paintMinaret(place: MosquePlace) {
	const { context, plan, scale, x, y } = place
	const { balconies, minaret, spire, turret } = plan
	const halfWidth = minaret.halfWidth * scale
	const flare = balconies.flare * scale
	fillBlock(place, minaret)
	for (const height of balconies.heights) {
		const top = y - height * scale
		const bottom = y - (height - 4) * scale
		context.beginPath()
		context.moveTo(x - halfWidth, bottom)
		context.lineTo(x - flare, top)
		context.lineTo(x + flare, top)
		context.lineTo(x + halfWidth, bottom)
		context.fill()
		fillBlock(place, {
			halfWidth: balconies.flare,
			height: balconies.lipHeight,
			top: height + balconies.lipRise,
		})
	}
	fillBlock(place, turret)
	const bottom = y - spire.bottom * scale
	const waist = y - spire.waist * scale
	context.beginPath()
	context.moveTo(x - spire.halfWidth * scale, bottom)
	context.quadraticCurveTo(
		x - spire.waistHalfWidth * scale,
		waist,
		x,
		y - spire.tip * scale,
	)
	context.quadraticCurveTo(
		x + spire.waistHalfWidth * scale,
		waist,
		x + spire.halfWidth * scale,
		bottom,
	)
	context.fill()
}
