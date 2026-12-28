type Noise = {
	/** The values of the `feColorMatrix` that turns the noise into colours. */
	colors: string
	seed: number
}

/**
 * A repeating image of fine noise. Translucent dark areas over a blur show steps
 * between neighbouring colours. Noise in their opacity hides them, because
 * neighbouring pixels then round to different colours. It has to share a layer
 * with the area's own colour: noise on top cannot undo the rounding.
 */
export const getNoiseImage = (noises: readonly Noise[]): string =>
	`url("data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">${noises.map(getNoise).join('')}</svg>`,
	)}")`

const getNoise = ({ colors, seed }: Noise): string =>
	`<filter id="noise-${seed}" color-interpolation-filters="sRGB"><feTurbulence baseFrequency="0.55" numOctaves="2" seed="${seed}" stitchTiles="stitch" type="fractalNoise"/><feColorMatrix values="${colors}"/></filter><rect width="160" height="160" filter="url(#noise-${seed})"/>`
