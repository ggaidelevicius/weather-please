import type { Color } from '../scene-kit/drawing'
import type { SceneStage } from '../scene-kit/scene'
import type {
	Constellation,
	MeteorShower,
	SkyPosition,
} from './meteor-shower-constellations'

import {
	clamp,
	createLayer,
	createMist,
	createNoise,
	createRandom,
	createStageLayer,
	drawGlow,
	fillBackdrop,
	mixColors,
	pickRandom,
	TAU,
	toCss,
	toHex,
	toRgb,
} from '../scene-kit/drawing'

export type MeteorShowerSky = {
	draw: (params: { context: CanvasRenderingContext2D; time: number }) => void
}

/** The Milky Way's middle line, through a point and at an angle. */
type Band = { angle: number; x: number; y: number }

type FieldStar = {
	brightness: number
	phase: number
	sprite: HTMLCanvasElement
	x: number
	y: number
}

const WHITE: Color = [255, 255, 255]
// From cool red stars to hot blue ones.
const FIELD_COLORS = ['#ffcfa4', '#ffe2c6', '#fff2e6', '#ebf2ff', '#c4d8ff']

const GALACTIC_POLE: SkyPosition = [12.857, 27.13]

const CANDIDATES_PER_UNIT = 0.027
const STARS_PER_PIECE = 600
const BAND_WIDTH_DEGREES = 11
const BAND_PATCHES = 40
const DUST_PATCHES = 24

// Every other star stays fainter than the constellation, so that its shape
// always stands out.
const BRIGHTEST_FIELD_STAR = 0.62
const TWINKLING_BRIGHTNESS = 0.5

// Sprites hold this many of a star's radii from their center to their edge.
const CORE_REACH = 2.6
const GLOW_RADIUS = 34
const SPRITE_STOPS = 24

/** Mostly faint pinpoints, which gather along the Milky Way. */
export function* createMeteorShowerSky({
	constellation: { degreeSize, radiant, stars },
	shower,
	stage,
}: {
	constellation: Constellation
	shower: MeteorShower
	stage: SceneStage
}): Generator<undefined, MeteorShowerSky, undefined> {
	const { height, pixelRatio, width } = stage
	const random = createRandom(shower.seed)
	const band = placeMilkyWay({ degreeSize, radiant, shower })
	const { canvas: sky, context } = createStageLayer(stage)
	fillBackdrop({
		context,
		stage,
		stops: [
			[0, '#090b12'],
			[0.55, '#0c1019'],
			[1, '#121926'],
		],
	})
	yield* paintMilkyWay({ band, context, random, stage })

	// Anything smaller than a pixel would shimmer as the picture is scaled.
	const fieldRadius = Math.max(0.5, 0.6 / pixelRatio)
	const sprites = FIELD_COLORS.map((color) => createCore({ color, power: 1 }))
	const crowd = createNoise(random)
	const bandWidth = BAND_WIDTH_DEGREES * degreeSize
	const twinkling: FieldStar[] = []
	const count = Math.round(width * height * CANDIDATES_PER_UNIT)
	context.globalCompositeOperation = 'lighter'
	for (let index = 0; index < count; index += 1) {
		if (index % STARS_PER_PIECE === 0) yield
		const x = random() * width
		const y = random() * height
		const offset =
			(y - band.y) * Math.cos(band.angle) - (x - band.x) * Math.sin(band.angle)
		const density =
			0.1 +
			0.28 * crowd(x / 95, y / 95) ** 2 +
			0.75 * Math.exp(-((offset / bandWidth) ** 2)) * crowd(x / 60 + 9, y / 60)
		if (random() >= density) continue
		const star = {
			brightness:
				0.04 +
				0.12 * random() +
				Math.min(0.016 / (1.004 - random()), BRIGHTEST_FIELD_STAR - 0.16),
			phase: random() * TAU,
			sprite: pickRandom(random, sprites),
			x,
			y,
		}
		if (star.brightness > TWINKLING_BRIGHTNESS) twinkling.push(star)
		else drawCore({ context, radius: fieldRadius, star })
	}
	yield

	const landmarks = stars.map((star, index) => {
		const power = 1.25 + (star.size - 1.1) ** 1.4 * 3.2
		return {
			...star,
			core: createCore({
				color: toHex(mixColors(toRgb(star.color), WHITE, 0.45)),
				power: Math.min(power, 2.4),
			}),
			glow: createHalo(star.color),
			glowStrength: clamp((power - 1) * 0.055),
			phase: index * 2,
			radius: Math.max(0.43 + 0.18 * Math.log2(1 + power), 0.6 / pixelRatio),
		}
	})

	return {
		draw: ({ context: target, time }) => {
			target.drawImage(sky, 0, 0, width, height)
			target.globalCompositeOperation = 'lighter'
			for (const star of twinkling) {
				const twinkle = 0.84 + 0.16 * Math.sin(time * 0.44 + star.phase)
				drawCore({
					context: target,
					radius: fieldRadius * 1.15,
					star: { ...star, brightness: star.brightness * twinkle },
				})
			}
			for (const star of landmarks) {
				const twinkle = 0.9 + 0.1 * Math.sin(time * 0.5 + star.phase)
				drawGlow(target, star.glow, {
					alpha: star.glowStrength * twinkle,
					radius: GLOW_RADIUS,
					x: star.x,
					y: star.y,
				})
				drawCore({
					context: target,
					radius: star.radius,
					star: {
						brightness: twinkle,
						sprite: star.core,
						x: star.x,
						y: star.y,
					},
				})
			}
		},
	}
}

/**
 * Finds the real Milky Way from the shower's radiant, laid flat around it like
 * the constellation is.
 */
export function placeMilkyWay({
	degreeSize,
	radiant,
	shower,
}: Pick<Constellation, 'degreeSize' | 'radiant'> & {
	shower: Pick<MeteorShower, 'radiant'>
}): Band {
	const [hours, degrees] = shower.radiant
	const latitude = getGalacticLatitude(shower.radiant)
	const step = 0.01
	const perHour = 15 * Math.cos(toRadians(degrees))
	const east = getGalacticLatitude([hours + step / perHour, degrees]) - latitude
	const north = getGalacticLatitude([hours, degrees + step]) - latitude
	// On the page, east is to the left and north is up.
	const away = Math.atan2(-north, -east)
	const distance = latitude * degreeSize
	return {
		angle: away + Math.PI / 2,
		x: radiant.x - Math.cos(away) * distance,
		y: radiant.y - Math.sin(away) * distance,
	}
}

/** How many degrees a place in the sky is from the middle of the Milky Way. */
const getGalacticLatitude = ([hours, degrees]: SkyPosition): number => {
	const [poleHours, poleDegrees] = GALACTIC_POLE
	const sine =
		Math.sin(toRadians(degrees)) * Math.sin(toRadians(poleDegrees)) +
		Math.cos(toRadians(degrees)) *
			Math.cos(toRadians(poleDegrees)) *
			Math.cos(toRadians((hours - poleHours) * 15))
	return (Math.asin(clamp(sine, -1, 1)) * 180) / Math.PI
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

function drawCore({
	context,
	radius,
	star: { brightness, sprite, x, y },
}: {
	context: CanvasRenderingContext2D
	radius: number
	star: Omit<FieldStar, 'phase'>
}) {
	drawGlow(context, sprite, {
		alpha: brightness,
		radius: radius * CORE_REACH,
		x,
		y,
	})
}

/** A faint band of light, split by darker dust through the middle. */
function* paintMilkyWay({
	band,
	context,
	random,
	stage: { height, unit, width },
}: {
	band: Band
	context: CanvasRenderingContext2D
	random: () => number
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const cool = createMist({ color: '#5d6c92', seed: 12 })
	yield
	const warm = createMist({ color: '#8a7a78', seed: 5 })
	yield
	const dust = createMist({ color: '#07090f', seed: 29 })
	yield
	// Starts from the part of the band nearest the middle of the page.
	const middle =
		(width / 2 - band.x) * Math.cos(band.angle) +
		(height / 2 - band.y) * Math.sin(band.angle)
	const length = Math.hypot(width, height) * 1.3
	const place = (index: number, count: number) =>
		middle + (index / (count - 1) - 0.5) * length
	context.save()
	context.translate(band.x, band.y)
	context.rotate(band.angle)
	context.globalAlpha = 0.06
	for (let index = 0; index < BAND_PATCHES; index += 1) {
		const size = (260 + random() * 260) * unit
		context.drawImage(
			index % 4 === 0 ? warm : cool,
			place(index, BAND_PATCHES) - size / 2,
			(random() - 0.5) * 120 * unit - size * 0.22,
			size,
			size * 0.44,
		)
	}
	context.globalAlpha = 0.3
	for (let index = 0; index < DUST_PATCHES; index += 1) {
		const size = (150 + random() * 220) * unit
		context.drawImage(
			dust,
			place(index, DUST_PATCHES) - size / 2,
			(random() - 0.5) * 46 * unit - size * 0.09,
			size,
			size * 0.18,
		)
	}
	context.restore()
}

/** A crisp point. More power fills its middle with solid light. */
const createCore = ({ color, power }: { color: string; power: number }) =>
	createSprite({
		color,
		getAlpha: (distance) => power * Math.exp(-((distance * CORE_REACH) ** 2)),
		size: 24,
	})

/** Light scattered around a bright star, falling away quickly. */
const createHalo = (color: string) =>
	createSprite({
		color,
		getAlpha: (distance) =>
			(1 - distance) ** 2 / (1 + 0.16 * (distance * GLOW_RADIUS) ** 2),
		size: 136,
	})

const createSprite = ({
	color,
	getAlpha,
	size,
}: {
	color: string
	getAlpha: (distance: number) => number
	size: number
}): HTMLCanvasElement => {
	const { canvas, context } = createLayer({ height: size, width: size })
	const middle = size / 2
	const gradient = context.createRadialGradient(
		middle,
		middle,
		0,
		middle,
		middle,
		middle,
	)
	const rgb = toRgb(color)
	for (let index = 0; index <= SPRITE_STOPS; index += 1) {
		// Closer together in the middle, where the light changes fastest.
		const distance = (index / SPRITE_STOPS) ** 2
		const alpha = index === SPRITE_STOPS ? 0 : clamp(getAlpha(distance))
		gradient.addColorStop(distance, toCss(rgb, alpha))
	}
	context.fillStyle = gradient
	context.fillRect(0, 0, size, size)
	return canvas
}
