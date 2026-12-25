import type { CSSProperties } from 'react'

import { clsx } from 'clsx'
import { motion } from 'framer-motion'

// Each layer is masked on its own, so the blur builds up gradually instead of
// starting at a visible line. The layers also fade in one by one: a fade on
// their parent would make it a backdrop root and hide the scene from the blur.
// Place it with `--edge-direction`, `--edge-start`, and `--edge-size`.
export const BlurredMargin = ({
	className,
	isVisible,
}: Readonly<{ className: string; isVisible: boolean }>) => (
	<div aria-hidden className={clsx('pointer-events-none absolute', className)}>
		{MARGIN_LAYERS.map((style, index) => (
			<motion.div
				animate={{ opacity: isVisible ? 1 : 0 }}
				className="absolute inset-0"
				initial={{ opacity: 0 }}
				key={index}
				style={style}
				transition={{ duration: 0.4, ease: 'easeOut' }}
			/>
		))}
	</div>
)

// An S-shaped fade between two points of the edge, where 0 is the solid side.
const getEasedGradient = ({
	alpha = 1,
	color = '0 0 0',
	end = 1,
	start = 0,
}: Readonly<{
	alpha?: number
	color?: string
	end?: number
	start?: number
}>): string => {
	const stops = Array.from({ length: 9 }, (_, index) => {
		const progress = index / 8
		const eased = progress ** 3 * (progress * (progress * 6 - 15) + 10)
		const position = start + (end - start) * progress

		return `rgb(${color} / ${(alpha * (1 - eased)).toFixed(3)}) calc(var(--edge-start) + var(--edge-size) * ${position.toFixed(3)})`
	})

	return `linear-gradient(var(--edge-direction), ${stops.join(', ')})`
}

const GRAIN_IMAGE = `url("data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="grain" color-interpolation-filters="sRGB"><feTurbulence baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" type="fractalNoise"/><feColorMatrix values="3 0 0 0 -1.2 3 0 0 0 -1.2 3 0 0 0 -1.2 0 0 0 0 0.04"/></filter><rect width="160" height="160" filter="url(#grain)"/></svg>',
)}")`

const MARGIN_LAYERS: CSSProperties[] = [
	...[
		{ blur: 2, end: 1, start: 0.72 },
		{ blur: 5, end: 0.82, start: 0.56 },
		{ blur: 12, end: 0.66, start: 0.4 },
		{ blur: 26, end: 0.5, start: 0.22 },
		{ blur: 56, end: 0.36, start: 0 },
	].map(({ blur, end, start }) => ({
		backdropFilter: `blur(calc(${blur}px * var(--edge-scale, 1)))`,
		maskImage: getEasedGradient({ end, start }),
	})),
	{ backgroundImage: getEasedGradient({ alpha: 0.57, color: '7 8 10' }) },
	// The blur also removes the scene's grain, which leaves visible colour bands in
	// dark scenes, so the margin gets its own.
	{ backgroundImage: GRAIN_IMAGE, maskImage: getEasedGradient({}) },
]
