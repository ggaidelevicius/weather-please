import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	type Color,
	createRandom,
	fillRidge,
	getHillNoise,
	mixColors,
	pickRandom,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

type Painting = Generator<undefined, void, undefined>

type Tree = {
	groundY: number
	/** How far the top leans to one side. */
	lean: number
	width: number
	x: number
}

type Undergrowth = {
	barkLight: number
	/** Ferns across the reference width. */
	fernCount: number
	fernLight: number
	/** How far the ferns' roots sit below the lip of the ground. */
	fernSink: number
	/** Fallen leaves for every unit of width. */
	leafDensity: number
}

type Wood = {
	color: string
	compactGround: number
	/** Fraction of the stage height. */
	ground: number
	size: number
	treeCount: number
	/** Leave out where the fog is too thick to see bark or the forest floor. */
	undergrowth?: Undergrowth
}

type WoodPainting = {
	color: Color
	context: CanvasRenderingContext2D
	getGround: (x: number) => number
	random: () => number
	/** Tree size and stage unit together. */
	scale: number
	stage: SceneStage
	wood: Wood
}

const REFERENCE_WIDTH = 1280
const MAX_TWIG_DEPTH = 4
const FROND_COUNT = 6
const FALLEN_LEAVES = ['#6b5648', '#4c5a60', '#7c5a3e']
const FOGLIT_BARK = toRgb('#5b6e78')
const FOGLIT_FERN = toRgb('#61777a')

/** From the farthest trees to the nearest. */
export const HALLOWEEN_WOODS: readonly Wood[] = [
	{
		color: '#36454f',
		compactGround: 0.925,
		ground: 0.8,
		size: 0.34,
		treeCount: 30,
	},
	{
		color: '#2a363f',
		compactGround: 0.935,
		ground: 0.825,
		size: 0.5,
		treeCount: 19,
	},
	{
		color: '#1d262e',
		compactGround: 0.95,
		ground: 0.86,
		size: 0.74,
		treeCount: 12,
		undergrowth: {
			barkLight: 0.22,
			fernCount: 26,
			fernLight: 0.16,
			fernSink: 5,
			leafDensity: 0.5,
		},
	},
	{
		color: '#11171d',
		compactGround: 0.97,
		ground: 0.91,
		size: 1.15,
		treeCount: 7,
		undergrowth: {
			barkLight: 0.24,
			fernCount: 22,
			fernLight: 0.16,
			fernSink: 5,
			leafDensity: 0.42,
		},
	},
	{
		color: '#07090d',
		compactGround: 1.01,
		ground: 1.01,
		size: 1.9,
		treeCount: 3,
		undergrowth: {
			barkLight: 0.2,
			fernCount: 16,
			fernLight: 0.05,
			fernSink: -2,
			leafDensity: 0.2,
		},
	},
]

const NEAREST_WOOD = HALLOWEEN_WOODS.length - 1
/** The nearest trees frame the view instead of standing in it. */
const NEAREST_TREE_POSITIONS = [0.02, 0.985, 0.31]
const SKIPPED_NEAREST_TREE = 2

export function* paintHalloweenWood({
	context,
	index: woodIndex,
	stage,
}: {
	context: CanvasRenderingContext2D
	index: number
	stage: SceneStage
}): Painting {
	const { height, isCompact, unit, width } = stage
	const wood = HALLOWEEN_WOODS[woodIndex]
	const isNearest = woodIndex === NEAREST_WOOD
	const random = createRandom(200 + woodIndex)
	const groundY = height * (isCompact ? wood.compactGround : wood.ground)
	const getGround = (x: number) =>
		groundY - getHillNoise(x, 1.6, woodIndex * 3 + 1) * 9 * wood.size * unit
	const painting: WoodPainting = {
		color: toRgb(wood.color),
		context,
		getGround,
		random,
		scale: wood.size * unit,
		stage,
		wood,
	}

	context.lineCap = 'round'
	fillRidge({ context, fill: wood.color, getY: getGround, stage })

	const treeCount = Math.round(
		((width / REFERENCE_WIDTH) * wood.treeCount) / (isCompact ? 0.7 : 1),
	)
	for (let index = 0; index < treeCount; index += 1) {
		const scattered = ((index + 0.15 + random() * 0.7) / treeCount) * width
		if (isNearest && index === SKIPPED_NEAREST_TREE) continue
		const x = isNearest
			? NEAREST_TREE_POSITIONS[index % NEAREST_TREE_POSITIONS.length] * width
			: scattered
		const treeWidth =
			(9 + random() * 8) * painting.scale * (isNearest ? 1.5 : 1)
		const lean = (random() - 0.5) * 60 * painting.scale
		const tree = { groundY: groundY + 6, lean, width: treeWidth, x }
		paintTrunk(painting, tree)
		if (wood.undergrowth) {
			yield* paintBark(painting, tree, wood.undergrowth.barkLight)
		}
		paintBranches(painting, tree, isNearest ? 3 : 5)
		yield
	}

	if (wood.undergrowth) {
		paintFallenLeaves(painting, wood.undergrowth)
		yield
		yield* paintFerns(painting, wood.undergrowth)
		paintGrass(painting)
		yield
	}
}

function* paintBark(
	{ color, context, random, scale, stage, wood }: WoodPainting,
	{ groundY, lean, width, x }: Tree,
	light: number,
): Painting {
	const { size } = wood
	const pale = mixColors(color, FOGLIT_BARK, light)
	// A little lighter on the side that faces the fog.
	const litSide = x / stage.width < 0.55 ? 1 : -1
	const strokeCount = (width * 34) / size ** 0.5
	for (let index = 0; index < strokeCount; index += 1) {
		if (index % 300 === 299) yield
		const rise = random() ** 0.8
		const y = groundY - rise * groundY
		// The trunk narrows as it rises and flares at the roots.
		const halfWidth =
			width *
			(0.34 + 0.16 * (1 - rise) + 0.75 * Math.exp((y - groundY) / (22 * scale)))
		const across = (random() * 2 - 1) * 0.92
		const length = (5 + random() * 17) * scale
		const barkX = x + lean * rise * rise * 0.95 + across * halfWidth
		const isLit = across * litSide > -0.1 && random() > 0.35
		context.strokeStyle = isLit
			? toCss(pale, 0.25 + 0.55 * clamp(across * litSide))
			: 'rgba(3,4,6,.4)'
		context.lineWidth = (0.5 + random() * 0.7) * size ** 0.5
		context.beginPath()
		context.moveTo(barkX, y)
		context.quadraticCurveTo(
			barkX + (random() - 0.5) * 2 * size,
			y - length * 0.5,
			barkX + (random() - 0.5) * 2.4 * size,
			y - length,
		)
		context.stroke()
	}
}

function paintBranches(
	{ context, random, scale, wood }: WoodPainting,
	{ groundY, lean, width, x }: Tree,
	count: number,
) {
	context.strokeStyle = wood.color
	for (let index = 0; index < count; index += 1) {
		const rise = 0.3 + random() * 0.66
		const isFacingRight = random() > 0.5
		paintTwig({
			angle: isFacingRight
				? -0.2 - random() * 0.8
				: Math.PI + 0.2 + random() * 0.8,
			context,
			depth: 0,
			length: (36 + random() * 60) * scale,
			random,
			thickness: width * 0.3,
			x: x + lean * rise * rise,
			y: groundY * (1 - rise),
		})
	}
}

/** Leaves that came down weeks ago. */
function paintFallenLeaves(
	{ color, context, getGround, random, scale, stage }: WoodPainting,
	{ leafDensity }: Undergrowth,
) {
	for (let index = 0; index < stage.width * leafDensity; index += 1) {
		const x = random() * stage.width
		const leafColor = toRgb(pickRandom(random, FALLEN_LEAVES))
		context.fillStyle = toCss(
			mixColors(color, leafColor, 0.12 + random() * 0.3),
			0.9,
		)
		context.beginPath()
		context.ellipse(
			x,
			getGround(x) + 2 + random() ** 1.4 * 46 * scale,
			(1 + random() * 1.4) * scale,
			(0.4 + random() * 0.5) * scale,
			random() * 3,
			0,
			TAU,
		)
		context.fill()
	}
}

function* paintFerns(
	{ color, context, getGround, random, stage, wood }: WoodPainting,
	{ fernCount, fernLight, fernSink }: Undergrowth,
): Painting {
	const { unit, width } = stage
	const count = Math.round((width / REFERENCE_WIDTH) * fernCount)
	context.strokeStyle = toCss(mixColors(color, FOGLIT_FERN, fernLight))
	context.lineWidth = 0.75 * wood.size ** 0.5
	for (let index = 0; index < count; index += 1) {
		const x = random() * width
		const y = getGround(x) + fernSink * unit
		for (let frond = 0; frond < FROND_COUNT; frond += 1) {
			const angle =
				-Math.PI / 2 +
				((frond / (FROND_COUNT - 1)) * 2 - 1) * 1.15 +
				(random() - 0.5) * 0.2
			const length = (15 + random() * 15) * wood.size ** 0.8 * unit
			paintFrond({ angle, context, length, x, y })
		}
		yield
	}
}

/** Pairs of leaflets along a stem that bends under its own weight. */
function paintFrond({
	angle,
	context,
	length,
	x,
	y,
}: {
	angle: number
	context: CanvasRenderingContext2D
	length: number
	x: number
	y: number
}) {
	for (let along = 0.12; along < 1; along += 0.075) {
		const stemX = x + Math.cos(angle) * length * along
		const stemY =
			y + Math.sin(angle) * length * along + length * 0.42 * along * along
		const leaflet = length * 0.2 * Math.sin(Math.PI * (0.16 + along * 0.84))
		for (const side of [-1, 1]) {
			context.beginPath()
			context.moveTo(stemX, stemY)
			context.lineTo(
				stemX + Math.cos(angle + side * 1.05) * leaflet,
				stemY + Math.sin(angle + side * 1.05) * leaflet + leaflet * 0.35,
			)
			context.stroke()
		}
	}
}

function paintGrass({
	context,
	getGround,
	random,
	scale,
	stage,
	wood,
}: WoodPainting) {
	context.strokeStyle = wood.color
	context.lineWidth = 0.7 * wood.size
	for (let index = 0; index < stage.width * 0.3; index += 1) {
		const x = random() * stage.width
		const y = getGround(x) + 2
		context.beginPath()
		context.moveTo(x, y)
		context.quadraticCurveTo(
			x,
			y - 6 * scale,
			x + (random() - 0.5) * 16 * scale,
			y - (4 + random() * 11) * scale,
		)
		context.stroke()
	}
}

function paintTrunk(
	{ context, scale, stage, wood }: WoodPainting,
	{ groundY, lean, width, x }: Tree,
) {
	const bendY = stage.height * 0.35
	context.fillStyle = wood.color
	context.beginPath()
	context.moveTo(x - width * 1.7, groundY + 4)
	context.quadraticCurveTo(
		x - width * 0.62,
		groundY - 16 * scale,
		x - width * 0.5,
		groundY - 60 * scale,
	)
	context.quadraticCurveTo(
		x - width * 0.45 + lean * 0.3,
		bendY,
		x - width * 0.3 + lean,
		-10,
	)
	context.lineTo(x + width * 0.3 + lean, -10)
	context.quadraticCurveTo(
		x + width * 0.45 + lean * 0.3,
		bendY,
		x + width * 0.5,
		groundY - 60 * scale,
	)
	context.quadraticCurveTo(
		x + width * 0.7,
		groundY - 14 * scale,
		x + width * 1.9,
		groundY + 4,
	)
	context.fill()
}

function paintTwig({
	angle,
	context,
	depth,
	length,
	random,
	thickness,
	x,
	y,
}: {
	angle: number
	context: CanvasRenderingContext2D
	depth: number
	length: number
	random: () => number
	thickness: number
	x: number
	y: number
}) {
	const endX = x + Math.cos(angle) * length
	const endY = y + Math.sin(angle) * length
	context.lineWidth = thickness
	context.beginPath()
	context.moveTo(x, y)
	context.quadraticCurveTo(
		x + Math.cos(angle + 0.3) * length * 0.5,
		y + Math.sin(angle + 0.3) * length * 0.5,
		endX,
		endY,
	)
	context.stroke()
	if (depth >= MAX_TWIG_DEPTH) return
	for (const side of [-1, 1]) {
		if (random() <= 0.2) continue
		// The angle draws its random number before the length does.
		paintTwig({
			angle: angle + side * (0.3 + random() * 0.5),
			context,
			depth: depth + 1,
			length: length * (0.55 + random() * 0.25),
			random,
			thickness: thickness * 0.58,
			x: endX,
			y: endY,
		})
	}
}
