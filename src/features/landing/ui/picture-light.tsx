import { clsx } from 'clsx'

import { getNoiseImage } from '../../../shared/ui/noise-image'

export type Light = Readonly<{ color: string; strength: number }>

/** The faint light that a picture casts onto the page around it. */
export const PictureLight = ({
	className,
	light: { color, strength },
}: Readonly<{ className: string; light: Light }>) => (
	<div
		aria-hidden
		className={clsx('pointer-events-none absolute -z-10', className)}
		style={{
			backgroundImage: `radial-gradient(closest-side, ${FALLOFF.map(
				(amount, index) =>
					`rgb(${color} / ${(amount * strength).toFixed(3)}) ${Math.round((index / (FALLOFF.length - 1)) * 100)}%`,
			).join(', ')})`,
		}}
	/>
)

/** Hides the colour bands in the light. Place it after every light. */
export const PictureLightGrain = () => (
	<div
		aria-hidden
		className="pointer-events-none absolute inset-0 -z-10"
		style={{ backgroundImage: GRAIN_IMAGE }}
	/>
)

const FALLOFF = [1, 0.93, 0.76, 0.53, 0.3, 0.12, 0.03, 0]

const GRAIN_IMAGE = getNoiseImage([
	{
		colors: '0 0 0 0 0.03 0 0 0 0 0.03 0 0 0 0 0.04 0 0.25 0 0 -0.07',
		seed: 1,
	},
	{
		colors: '2 0 0 0 -0.7 2 0 0 0 -0.7 2 0 0 0 -0.7 0 0 0 0 0.012',
		seed: 0,
	},
])
