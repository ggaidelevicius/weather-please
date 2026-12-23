import type { SceneStage } from '../scene-kit/scene'

import { drawBush } from '../scene-kit/bush'
import {
	clamp,
	createCloudTexture,
	createGlow,
	createLayer,
	createRandom,
	createVerticalGradient,
	drawGlow,
	fillRidge,
	getHillNoise,
	mixColors,
	toHex,
	toRgb,
} from '../scene-kit/drawing'

type BackdropParams = {
	beachUnit: number
	context: CanvasRenderingContext2D
	horizon: number
	random: () => number
	stage: SceneStage
}

type Headland = {
	dark: string
	/** Both ends are parts of the stage width, and may lie outside it. */
	end: number
	fill: string
	height: number
	leafScale: number
	lit: string
	mid: string
	seed: number
	start: number
}

const CLOUD_COUNT = 15
const CLOUD_TEXTURE_SIZE = 256

const FAR_HEADLAND: Headland = {
	dark: '#3f3047',
	end: 0.4,
	fill: '#49364c',
	height: 30,
	leafScale: 0.7,
	lit: '#7a5359',
	mid: '#4c394e',
	seed: 3,
	start: -0.12,
}
const NEAR_HEADLANDS: readonly Headland[] = [
	{
		dark: '#1b1723',
		end: 0.235,
		fill: '#241d2d',
		height: 47,
		leafScale: 1.1,
		lit: '#54383f',
		mid: '#2a2231',
		seed: 8,
		start: -0.2,
	},
	{
		dark: '#231c2a',
		end: 1.24,
		fill: '#2d2433',
		height: 30,
		leafScale: 0.9,
		lit: '#61414a',
		mid: '#33283a',
		seed: 5,
		start: 0.76,
	},
]

/** Dusk over the sea: the last glow, thin cloud, and headlands. */
export function* paintChristmasBeachSky({
	beachUnit,
	context,
	horizon,
	stage,
}: Omit<BackdropParams, 'random'>): Generator<undefined, void, undefined> {
	const { height, unit, width } = stage
	const backdrop = {
		beachUnit,
		context,
		horizon,
		random: createRandom(41),
		stage,
	}
	context.fillStyle = createVerticalGradient({
		bottom: horizon,
		context,
		stops: [
			[0, '#070b17'],
			[0.42, '#111932'],
			[0.7, '#2b2947'],
			[0.87, '#6a4555'],
			[1, '#c07f5e'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)
	context.globalCompositeOperation = 'lighter'
	drawGlow(context, createGlow('#ff9a66', 0.7), {
		alpha: 0.36,
		radius: height * 0.44,
		x: width * 0.4,
		y: horizon,
	})
	context.globalCompositeOperation = 'source-over'
	yield* paintClouds(backdrop)
	yield* paintHeadland({ ...backdrop, headland: FAR_HEADLAND })

	const hazeTop = horizon - 34 * unit
	context.fillStyle = createVerticalGradient({
		bottom: horizon,
		context,
		stops: [
			[0, 'rgba(190,120,96,0)'],
			[1, 'rgba(190,120,96,.24)'],
		],
		top: hazeTop,
	})
	context.fillRect(0, hazeTop, width, 34 * unit)
	for (const headland of NEAR_HEADLANDS) {
		yield* paintHeadland({ ...backdrop, headland })
	}
}

/** Thin bars of cloud, still catching light underneath. */
function* paintClouds({
	context,
	horizon,
	random,
	stage,
}: BackdropParams): Generator<undefined, void, undefined> {
	const { isCompact, unit, width: stageWidth } = stage
	const texture = createCloudTexture({
		cells: 5,
		cut: 0.4,
		gain: 1.7,
		seed: 23,
		size: CLOUD_TEXTURE_SIZE,
	})
	yield
	for (let index = 0; index < CLOUD_COUNT; index += 1) {
		const rise = random()
		const width = (190 + random() * 420) * unit
		const y = horizon - (12 + rise * 118) * unit * (isCompact ? 0.4 : 1)
		const cloud = createLayer({
			height: CLOUD_TEXTURE_SIZE,
			width: CLOUD_TEXTURE_SIZE,
		})
		cloud.context.drawImage(texture, 0, 0)
		cloud.context.globalCompositeOperation = 'source-in'
		cloud.context.fillStyle = createVerticalGradient({
			bottom: 200,
			context: cloud.context,
			stops: [
				[0, '#2a2340'],
				[1, toHex(mixColors(toRgb('#e08d6a'), toRgb('#6f4a63'), rise))],
			],
			top: 60,
		})
		cloud.context.fillRect(0, 0, CLOUD_TEXTURE_SIZE, CLOUD_TEXTURE_SIZE)
		context.globalAlpha = 0.5 - rise * 0.22
		context.drawImage(
			cloud.canvas,
			random() * stageWidth * 1.1 - width * 0.6,
			y - 9 * unit,
			width,
			(13 + rise * 20) * unit,
		)
		yield
	}
	context.globalAlpha = 1
}

/** A headland with bush right down to the rocks. */
function* paintHeadland({
	beachUnit,
	context,
	headland,
	horizon,
	random,
	stage,
}: BackdropParams & { headland: Headland }): Generator<
	undefined,
	void,
	undefined
> {
	const { isCompact, unit, width } = stage
	const { dark, end, fill, leafScale, lit, mid, seed, start } = headland
	const leafUnit = leafScale * unit
	const bushScale = isCompact ? 0.42 ** 0.5 : 1
	const getTop = (x: number) => {
		const along = (x / width - start) / (end - start)
		if (along < 0 || along > 1) return horizon + 3
		return (
			horizon +
			1 -
			Math.sin(Math.PI * clamp(along)) ** 0.7 *
				headland.height *
				beachUnit *
				(1 + getHillNoise(x, 2.6, seed) * 0.35)
		)
	}

	context.save()
	context.beginPath()
	context.rect(0, 0, width, horizon + 1)
	context.clip()
	fillRidge({ context, fill, getY: getTop, stage, step: 2 })
	for (
		let x = start * width;
		x < end * width;
		x += (2.4 + random() * 3) * leafUnit
	) {
		const top = getTop(x)
		const rise = horizon - top
		if (rise < 3 * unit) continue
		for (let layer = 0; layer < rise / (7 * leafUnit) + 1; layer += 1) {
			const size = (6 + random() * 7) * leafUnit * bushScale
			drawBush({
				context,
				dark,
				density: 2.4,
				hasTrunk: false,
				height: size,
				leafSize: 0.75 * unit ** 0.5,
				light: [0.35, -0.9],
				lit,
				mid,
				random,
				width: size * 1.5,
				x,
				y: Math.min(
					horizon - 1.5 * unit,
					top + size * 0.45 + layer * 6 * leafUnit,
				),
			})
		}
		yield
	}
	context.restore()
}
