import type { StaticImageData } from 'next/image'
import type { ReactNode } from 'react'

import { clsx } from 'clsx'
import Image from 'next/image'

/** Shows a piece of the app over one of its backgrounds. */
export const ArtFrame = ({
	alt = '',
	children,
	className,
	picture,
	pictureClassName,
}: Readonly<{
	alt?: string
	children?: ReactNode
	className?: string
	picture: StaticImageData
	pictureClassName?: string
}>) => (
	<div
		className={clsx(
			'relative isolate w-full overflow-hidden rounded-2xl bg-dark-900',
			className,
		)}
	>
		<Image
			alt={alt}
			className={clsx('-z-10 object-cover', pictureClassName)}
			fill
			quality={85}
			sizes="(min-width: 1280px) 688px, (min-width: 1024px) 56vw, 100vw"
			src={picture}
		/>
		{children}
		<div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/10 ring-inset" />
	</div>
)
