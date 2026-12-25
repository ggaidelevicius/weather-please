import Image from 'next/image'

import agate from '../images/art-agate.webp'
import aperture from '../images/art-aperture.webp'
import aurora from '../images/art-aurora.webp'
import contours from '../images/art-contours.webp'
import currents from '../images/art-currents.webp'
import cutPaper from '../images/art-cut-paper.webp'
import inkInWater from '../images/art-ink-in-water.webp'
import nebula from '../images/art-nebula.webp'
import silk from '../images/art-silk.webp'

export const DailyArtVisual = () => (
	<div
		aria-label="Nine styles of daily art"
		className="grid w-full grid-cols-3 gap-2 sm:gap-3"
		role="img"
	>
		{ART.map((picture) => (
			<Image
				alt=""
				className="aspect-8/5 w-full rounded-lg object-cover sm:rounded-xl"
				key={picture.src}
				quality={85}
				sizes="(min-width: 1280px) 224px, (min-width: 1024px) 18vw, 33vw"
				src={picture}
			/>
		))}
	</div>
)

const ART = [
	aurora,
	silk,
	inkInWater,
	cutPaper,
	nebula,
	contours,
	agate,
	currents,
	aperture,
]
