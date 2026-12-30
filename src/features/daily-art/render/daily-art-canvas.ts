import type { DailyArt } from '../model/daily-art'
import type { DailyArtRecipe } from '../model/daily-art-recipe'

import { createShaderCanvas } from '../../seasonal-events/scene-kit/shader'
import { MIDDLE_VIVIDNESS } from '../model/daily-art'
import { getDailyArtRecipe } from '../model/daily-art-recipe'
import { getDailyArtShader } from '../shaders/daily-art-shaders'

export type DailyArtCanvas = {
	canvas: HTMLCanvasElement
	dispose: () => void
	/**
	 * Draws the picture at a moment in seconds. Later passes shift it by part of a
	 * pixel and average it in, which smooths the edges of small previews.
	 */
	render: (params: {
		height: number
		pass?: number
		time: number
		vividness: number
		width: number
	}) => HTMLCanvasElement | null
}

type Grain = {
	/** How many pixels wide each grain is. */
	size: number
	/** From 0 to 1. */
	strength: number
	tile: HTMLCanvasElement
}

/** Null when WebGL 2 is unavailable. */
export function createDailyArtCanvas({
	composition,
	day,
	grain,
	id,
}: Readonly<DailyArt & { grain?: Grain }>): DailyArtCanvas | null {
	const shader = createShaderCanvas({
		...getDailyArtShader({ composition, id }),
		grain: grain?.tile,
		isWebGl2: true,
	})
	if (!shader) return null
	const getRecipe = (vividness: number) => ({
		uniforms: getRecipeUniforms(getDailyArtRecipe({ day, id, vividness })),
		vividness,
	})
	let recipe = getRecipe(MIDDLE_VIVIDNESS)

	return {
		canvas: shader.canvas,
		dispose: shader.dispose,
		render: ({ height, pass = 0, time, vividness, width }) => {
			if (vividness !== recipe.vividness) recipe = getRecipe(vividness)
			return shader.render({
				height,
				opacity: 1 / (pass + 1),
				uniforms: {
					...recipe.uniforms,
					G: grain ? [grain.strength, grain.size] : [0, 1],
					J: pass === 0 ? [0, 0] : getPixelShift(pass),
					R: [width, height],
					T: time,
					V: vividness / MIDDLE_VIVIDNESS - 1,
				},
				width,
			})
		},
	}
}

const getRecipeUniforms = ({ colors, seeds }: DailyArtRecipe) => ({
	a: colors[0],
	b: colors[1],
	c: colors[2],
	d: colors[3],
	s0: seeds.slice(0, 4),
	s1: seeds.slice(4, 8),
})

/** Spreads the passes evenly over one pixel. */
const getPixelShift = (pass: number) => [
	((pass * 0.7549) % 1) - 0.5,
	((pass * 0.5698) % 1) - 0.5,
]
