import {
	GLASS_BLUR,
	GLASS_SATURATION,
	GLASS_TINT_COLOR,
} from '../lib/glass-look'
import { getNoiseImage } from './noise-image'

/** From 0 to 1. Fade glass with this, as an opacity fade would stop its blur. */
export const GLASS_PRESENCE = '--glass-presence'
/** How strongly the glass is tinted, from 0 to 1. It has to be set. */
export const GLASS_TINT = '--glass-tint'

const BACKDROP_FILTER = `blur(calc(${GLASS_BLUR}px * var(${GLASS_PRESENCE}, 1))) saturate(calc(1 + ${(GLASS_SATURATION - 1).toFixed(2)} * var(${GLASS_PRESENCE}, 1)))`

export const GLASS_STYLE = {
	backdropFilter: BACKDROP_FILTER,
	backgroundColor: `rgb(${GLASS_TINT_COLOR.join(' ')} / calc(var(${GLASS_TINT}) * var(${GLASS_PRESENCE}, 1)))`,
	// Too faint to see, and just strong enough to hide steps between the colours
	// of the blurred background.
	backgroundImage: getNoiseImage([
		{
			colors: '0 0 0 0 0.118 0 0 0 0 0.122 0 0 0 0 0.141 0 0.12 0 0 -0.04',
			seed: 1,
		},
	]),
	WebkitBackdropFilter: BACKDROP_FILTER,
}

/** A line of light around the glass, brightest along the top, and its shadow. */
export const GLASS_EDGE_CLASS_NAME =
	'pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),inset_0_1px_0_0_rgb(255_255_255/0.24),0_12px_40px_rgb(0_0_0/0.24)]'
