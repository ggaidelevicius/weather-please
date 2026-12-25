import type { SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createRandom,
	createVerticalGradient,
	fillCircle,
	TAU,
} from '../scene-kit/drawing'

/** In lantern units, with the middle of the paper at the origin. */
export const LANTERN_FRAME = {
	height: 380,
	left: 140,
	/** Where the cord meets the cap. */
	ringY: -97,
	top: 120,
	width: 280,
} as const

const PAPER_RADIUS_X = 98
const PAPER_RADIUS_Y = 76
const RIB_COUNT = 9
const FIBRE_COUNT = 900
const CAP_TOPS = [-82, 70]
const CAP_HEIGHT = 12
const TASSEL_COLORS = ['#6d1c1a', '#4a1216', '#84291f']

/** One round paper lantern, lit from inside. */
export const bakeLantern = ({
	scale,
	stage,
}: {
	scale: number
	stage: SceneStage
}): HTMLCanvasElement =>
	bakeLayer({
		height: LANTERN_FRAME.height * scale,
		paint: (context) => {
			const random = createRandom(6)
			context.scale(scale, scale)
			context.translate(LANTERN_FRAME.left, LANTERN_FRAME.top)
			paintPaper(context, random)
			paintCaps(context)
			paintTassel(context, random)
		},
		stage,
		width: LANTERN_FRAME.width * scale,
	})

function paintCaps(context: CanvasRenderingContext2D) {
	const brass = context.createLinearGradient(-38, 0, 38, 0)
	brass.addColorStop(0, '#241208')
	brass.addColorStop(0.35, '#7c5526')
	brass.addColorStop(0.52, '#a87c40')
	brass.addColorStop(1, '#2a160b')
	for (const top of CAP_TOPS) {
		context.fillStyle = brass
		context.beginPath()
		context.roundRect(-38, top, 76, CAP_HEIGHT, 3)
		context.fill()
		context.fillStyle = 'rgba(16,6,4,.5)'
		for (let x = -34; x < 36; x += 6) {
			context.fillRect(x, top + 3.5, 2.6, CAP_HEIGHT - 7)
		}
	}
	context.strokeStyle = '#3a2412'
	context.lineWidth = 1.6
	context.beginPath()
	context.moveTo(-26, -82)
	context.quadraticCurveTo(0, -112, 26, -82)
	context.stroke()
}

function paintPaper(context: CanvasRenderingContext2D, random: () => number) {
	context.save()
	context.beginPath()
	context.ellipse(0, 0, PAPER_RADIUS_X, PAPER_RADIUS_Y, 0, 0, TAU)
	context.clip()

	const light = context.createRadialGradient(0, 16, 4, 0, 6, 112)
	light.addColorStop(0, '#d9a066')
	light.addColorStop(0.16, '#c9753f')
	light.addColorStop(0.45, '#9c3220')
	light.addColorStop(0.75, '#66161a')
	light.addColorStop(1, '#2f0a10')
	context.fillStyle = light
	context.fillRect(-110, -90, 220, 180)

	for (let rib = -RIB_COUNT; rib <= RIB_COUNT; rib += 1) {
		strokeRib(context, rib + 0.42, { color: 'rgba(255,190,130,.05)', width: 5 })
		strokeRib(context, rib, { color: 'rgba(48,6,12,.3)', width: 2.6 })
		strokeRib(context, rib, { color: 'rgba(36,4,10,.6)', width: 1 })
		strokeRib(context, rib + 0.12, {
			color: 'rgba(255,196,140,.16)',
			width: 0.7,
		})
	}

	context.lineWidth = 0.5
	for (let index = 0; index < FIBRE_COUNT; index += 1) {
		const y = (random() * 2 - 1) * PAPER_RADIUS_Y
		const x = (random() * 2 - 1) * PAPER_RADIUS_X
		context.strokeStyle =
			random() > 0.5 ? 'rgba(255,200,150,.05)' : 'rgba(30,2,8,.09)'
		context.beginPath()
		context.moveTo(x, y)
		context.quadraticCurveTo(x + 9, y + 1.2, x + 18, y)
		context.stroke()
	}

	context.fillStyle = createVerticalGradient({
		bottom: PAPER_RADIUS_Y,
		context,
		stops: [
			[0, 'rgba(20,2,8,.72)'],
			[0.45, 'rgba(20,2,8,0)'],
			[0.85, 'rgba(20,2,8,0)'],
			[1, 'rgba(20,2,8,.4)'],
		],
		top: -PAPER_RADIUS_Y,
	})
	context.fillRect(-110, -90, 220, 180)
	context.restore()
}

function paintTassel(context: CanvasRenderingContext2D, random: () => number) {
	context.fillStyle = '#7d5630'
	fillCircle(context, 0, 92, 5.4)
	context.fillStyle = '#57211a'
	context.beginPath()
	context.roundRect(-5.5, 98, 11, 13, 3)
	context.fill()

	context.lineWidth = 0.9
	for (let thread = -15; thread <= 15; thread += 1) {
		context.strokeStyle = TASSEL_COLORS[(thread + 30) % TASSEL_COLORS.length]
		context.beginPath()
		context.moveTo(thread * 0.33, 110)
		context.quadraticCurveTo(
			thread * 0.62,
			150,
			thread * 0.72,
			206 + ((thread * 7) % 5) + random() * 5,
		)
		context.stroke()
	}
}

/** Strokes half an ellipse, which is how a rib looks on the round paper. */
function strokeRib(
	context: CanvasRenderingContext2D,
	/** From about -9.5 at the left edge to 9.5 at the right. */
	position: number,
	{ color, width }: { color: string; width: number },
) {
	const offset =
		PAPER_RADIUS_X * Math.sin((position / (RIB_COUNT + 0.5)) * (Math.PI / 2))
	const start = offset < 0 ? Math.PI / 2 : -Math.PI / 2
	context.strokeStyle = color
	context.lineWidth = width
	context.beginPath()
	context.ellipse(
		0,
		0,
		Math.abs(offset) + 0.01,
		PAPER_RADIUS_Y,
		0,
		start,
		start + Math.PI,
	)
	context.stroke()
}
