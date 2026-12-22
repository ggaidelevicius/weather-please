import { randomInRange } from '../core/utils'
import { clamp } from './new-year-bay-clock'

export type NewYearBayFirework = {
	age: number
	colorIndex: number
	/** Height above the waterline. */
	elevation: number
	radius: number
	sparks: Spark[]
	x: number
}

type Spark = {
	directionX: number
	directionY: number
	lifetime: number
	phase: number
}

const COLORS = [
	{ core: '#fff0d0', glow: '#ffd08a' },
	{ core: '#ffe0cf', glow: '#ff9c8a' },
	{ core: '#eaf4ff', glow: '#9cc9ff' },
	{ core: '#f3ecff', glow: '#c9b2ff' },
]
const SPARK_COUNT = 76
const GOLDEN_ANGLE = 2.39996
const ASCENT_SECONDS = 1
const BURST_SECONDS = 3
const TRAIL_SECONDS = 0.36

export const NEW_YEAR_BAY_FIREWORK_GLOWS = COLORS.map(({ glow }) => glow)

export function createNewYearBayFirework({
	canRiseAboveTiles,
	height,
	isFinale,
}: {
	canRiseAboveTiles: boolean
	height: number
	isFinale: boolean
}): NewYearBayFirework {
	const isHigh = canRiseAboveTiles && Math.random() < (isFinale ? 0.6 : 0.34)

	return {
		age: -ASCENT_SECONDS,
		colorIndex: isFinale ? 0 : Math.floor(Math.random() * COLORS.length),
		elevation: isHigh
			? height * randomInRange({ max: 0.7, min: 0.57 })
			: randomInRange({ max: 172, min: 112 }),
		radius: isHigh
			? randomInRange({ max: 122, min: 78 })
			: randomInRange({ max: 90, min: 50 }),
		sparks: Array.from({ length: SPARK_COUNT }, (_, index) => {
			// Even points on a sphere make a round shell from any angle.
			const vertical = 1 - (2 * (index + 0.5)) / SPARK_COUNT
			const ring = Math.sqrt(1 - vertical * vertical)
			return {
				directionX:
					Math.cos(index * GOLDEN_ANGLE) *
					ring *
					randomInRange({ max: 1.04, min: 0.94 }),
				directionY: vertical * randomInRange({ max: 1.04, min: 0.94 }),
				lifetime: randomInRange({ max: 2.9, min: 2.1 }),
				phase: Math.random() * Math.PI * 2,
			}
		}),
		x: randomInRange({ max: 0.92, min: 0.08 }),
	}
}

/** A frozen volley for people who prefer reduced motion. */
export function createStillNewYearBayFireworks({
	canRiseAboveTiles,
	height,
}: {
	canRiseAboveTiles: boolean
	height: number
}): NewYearBayFirework[] {
	return [0.14, 0.38, 0.64, 0.88].map((x, index) => ({
		...createNewYearBayFirework({
			canRiseAboveTiles,
			height,
			isFinale: false,
		}),
		age: 0.7 + index * 0.2,
		x,
	}))
}

export function drawNewYearBayFirework({
	context,
	firework,
	glows,
	horizon,
	width,
}: {
	context: CanvasRenderingContext2D
	firework: NewYearBayFirework
	glows: HTMLCanvasElement[]
	horizon: number
	width: number
}): void {
	const { age, colorIndex, radius, sparks } = firework
	const x = firework.x * width
	const y = horizon - firework.elevation

	if (age < 0) {
		const progress = 1 - clamp(-age / ASCENT_SECONDS) ** 1.7
		const launchY = horizon - 8
		const headY = launchY + (y - launchY) * progress
		context.globalAlpha = 0.5
		context.strokeStyle = '#ffdcae'
		context.lineWidth = 1
		context.beginPath()
		context.moveTo(x, Math.min(launchY, headY + 16 * (1 - progress) + 2))
		context.lineTo(x, headY)
		context.stroke()
		return
	}

	const color = COLORS[colorIndex]
	const glowRadius = radius * 4
	context.globalAlpha = Math.exp(-age * 2.1) * 0.5
	context.drawImage(
		glows[colorIndex],
		x - glowRadius,
		y - glowRadius,
		glowRadius * 2,
		glowRadius * 2,
	)

	const tailAge = Math.max(0, age - TRAIL_SECONDS)
	const headReach = (1 - Math.exp(-age * 2.5)) * radius
	const tailReach = (1 - Math.exp(-tailAge * 2.5)) * radius
	const gravity = 4.2 * Math.max(1, radius / 60)
	const headFall = age * age * gravity
	const tailFall = tailAge * tailAge * gravity
	context.strokeStyle = age < 0.5 ? color.core : color.glow
	context.fillStyle = color.core
	context.lineWidth = 1.1

	for (const { directionX, directionY, lifetime, phase } of sparks) {
		if (age > lifetime) continue
		const shimmer = age > 1.2 ? 0.7 + 0.3 * Math.sin(age * 21 + phase) : 1
		const opacity = clamp((1 - age / lifetime) * 1.7) * shimmer
		const headX = x + headReach * directionX
		const headY = y + headReach * directionY + headFall
		context.globalAlpha = opacity * 0.62
		context.beginPath()
		context.moveTo(
			x + tailReach * directionX,
			y + tailReach * directionY + tailFall,
		)
		context.lineTo(headX, headY)
		context.stroke()
		context.globalAlpha = opacity
		context.fillRect(headX - 0.75, headY - 0.75, 1.5, 1.5)
	}
}

/** Seconds until the next launch, from the opening volley to the finale. */
export function getNextFireworkDelay({
	secondsAfterMidnight,
}: {
	secondsAfterMidnight: number
}): number {
	if (isNewYearBayFinale({ secondsAfterMidnight })) return 0.15
	if (secondsAfterMidnight < 90) {
		return randomInRange({ max: 0.45, min: 0.2 })
	}
	return randomInRange({ max: 1.5, min: 0.4 })
}

export function isNewYearBayFinale({
	secondsAfterMidnight,
}: {
	secondsAfterMidnight: number
}): boolean {
	return secondsAfterMidnight >= 3480 && secondsAfterMidnight < 3600
}

export function isNewYearBayFireworkAlive({
	age,
}: NewYearBayFirework): boolean {
	return age < BURST_SECONDS
}
