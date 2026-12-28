import type { CSSProperties } from 'react'

import { clsx } from 'clsx'
import { motion } from 'framer-motion'

import { LAYOUT_FADE } from './layout-fade'

// Each layer is masked on its own, so the blur builds up gradually instead of
// starting at a visible line. The layers also fade in one by one: a fade on
// their parent would make it a backdrop root and hide the scene from the blur.
// Place it with `--edge-start` and `--edge-size`, and with `--edge-direction` for
// a straight edge or `--edge-shape` for a rounded one. Blurring is expensive on
// large displays, so set `--trim-top`, `--trim-right`, `--trim-bottom`, or
// `--trim-left` to 1 for the side a straight edge fades towards: each blur then
// stops where it can no longer be seen. Trimming changes what a percentage
// means, so use `cqh` or `cqw` instead.
export const BlurredMargin = ({
	className,
	isRounded = false,
	isVisible,
}: Readonly<{
	className: string
	isRounded?: boolean
	isVisible: boolean
}>) => (
	<div
		aria-hidden
		className={clsx(
			'pointer-events-none absolute',
			!isRounded && '[container-type:size]',
			className,
		)}
	>
		{(isRounded ? ROUNDED_LAYERS : STRAIGHT_LAYERS).map((style, index) => (
			<motion.div
				animate={{ opacity: isVisible ? 1 : 0 }}
				className="absolute inset-0"
				exit={{ opacity: 0 }}
				initial={{ opacity: 0 }}
				key={index}
				style={style}
				transition={
					isRounded
						? { duration: 0.4, ease: 'easeOut' }
						: LAYOUT_FADE.transition
				}
			/>
		))}
	</div>
)

// An S-shaped fade between two points of the edge, where 0 is the solid side.
const getEasedGradient = ({
	alpha = 1,
	color = '0 0 0',
	end = 1,
	isRounded,
	start = 0,
}: Readonly<{
	alpha?: number
	color?: string
	end?: number
	isRounded: boolean
	start?: number
}>): string => {
	const stops = Array.from({ length: 9 }, (_, index) => {
		const progress = index / 8
		const eased = progress ** 3 * (progress * (progress * 6 - 15) + 10)
		const position = start + (end - start) * progress

		return `rgb(${color} / ${(alpha * (1 - eased)).toFixed(3)}) calc(var(--edge-start) + var(--edge-size) * ${position.toFixed(3)})`
	})

	return isRounded
		? `radial-gradient(var(--edge-shape), ${stops.join(', ')})`
		: `linear-gradient(var(--edge-direction), ${stops.join(', ')})`
}

// A blur reads pixels up to about three times its radius away, so its box keeps
// that much room beyond the end of its mask.
const getTrimmedInset = ({
	blur,
	end,
}: Readonly<{ blur: number; end: number }>): string => {
	const reach = `(var(--edge-start) + var(--edge-size) * ${end} + ${blur * 3}px * var(--edge-scale, 1))`

	return ['top', 'right', 'bottom', 'left']
		.map((side) => `max(0px, (100% - ${reach}) * var(--trim-${side}, 0))`)
		.join(' ')
}

const getNoise = ({
	colors,
	seed,
}: Readonly<{ colors: string; seed: number }>): string =>
	`<filter id="noise-${seed}" color-interpolation-filters="sRGB"><feTurbulence baseFrequency="0.55" numOctaves="2" seed="${seed}" stitchTiles="stitch" type="fractalNoise"/><feColorMatrix values="${colors}"/></filter><rect width="160" height="160" filter="url(#noise-${seed})"/>`

// The first noise varies how strongly the margin darkens, so neighbouring pixels
// round to different shades and leave no colour bands. The second is as coarse
// and as strong as the grain that `launchScene` draws over scenes.
const GRAIN_IMAGE = `url("data:image/svg+xml,${encodeURIComponent(
	`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">${getNoise({
		colors: '0 0 0 0 0.03 0 0 0 0 0.03 0 0 0 0 0.04 0 0.25 0 0 -0.07',
		seed: 1,
	})}${getNoise({
		colors: '2 0 0 0 -0.7 2 0 0 0 -0.7 2 0 0 0 -0.7 0 0 0 0 0.035',
		seed: 0,
	})}</svg>`,
)}")`

const LIGHTEST_BLUR = { blur: 2, end: 1, start: 0.72 }

const getLayers = (isRounded: boolean): CSSProperties[] => [
	...[
		LIGHTEST_BLUR,
		{ blur: 5, end: 0.82, start: 0.56 },
		{ blur: 12, end: 0.66, start: 0.4 },
		{ blur: 26, end: 0.5, start: 0.22 },
		{ blur: 56, end: 0.36, start: 0 },
	].map(({ blur, end, start }) => ({
		backdropFilter: `blur(calc(${blur}px * var(--edge-scale, 1)))`,
		inset: isRounded ? 0 : getTrimmedInset({ blur, end }),
		maskImage: getEasedGradient({ end, isRounded, start }),
	})),
	// Even the lightest blur removes the scene's grain, which leaves a hard line
	// and colour bands in dark scenes. So the margin's own grain appears exactly
	// where the scene's disappears. It shares a layer with the darkening because
	// noise added after the darkening cannot undo its rounding.
	{
		backgroundImage: `${GRAIN_IMAGE}, ${getEasedGradient({
			alpha: 0.55,
			color: '7 8 10',
			isRounded,
		})}`,
		maskImage: getEasedGradient({
			end: LIGHTEST_BLUR.end,
			isRounded,
			start: LIGHTEST_BLUR.start,
		}),
	},
]

const ROUNDED_LAYERS = getLayers(true)

const STRAIGHT_LAYERS = getLayers(false)
