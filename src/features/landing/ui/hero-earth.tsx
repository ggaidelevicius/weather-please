'use client'

import { clsx } from 'clsx'
import Image from 'next/image'
import { useEffect, useRef } from 'react'

import { isLikelySoftwareRenderer } from '../../seasonal-events/core/utils'
import { SoftEdgeMargin } from '../../weather/ui/layouts/soft-edge-forecast'
import heroBackground from '../images/hero.webp'

const PERTH = { latitude: -31.95, longitude: 115.86 }

/**
 * The app's Earth Day background, running live. A picture of its first moment
 * holds the place while it loads, and stays when it cannot run.
 */
export const HeroEarth = ({ isOpen }: Readonly<{ isOpen: boolean }>) => {
	const containerRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const container = containerRef.current
		// Small screens hide the whole browser window, so they never load it.
		if (!isOpen || !container?.clientWidth || isLikelySoftwareRenderer()) return

		let cleanup = () => {}
		let hasCanceled = false

		const launch = async () => {
			try {
				const { launchEarthDayScene } =
					await import('../../seasonal-events/events/earth-day')
				if (hasCanceled) return
				const nextCleanup = await launchEarthDayScene({
					container,
					location: PERTH,
				})
				if (hasCanceled) nextCleanup()
				else cleanup = nextCleanup
			} catch (error) {
				console.error('Failed to load the hero background', error)
			}
		}

		void launch()

		return () => {
			hasCanceled = true
			cleanup()
		}
	}, [isOpen])

	return (
		<>
			<Image
				alt=""
				className={clsx(
					'object-cover transition-opacity duration-700 ease-out',
					!isOpen && 'opacity-0',
				)}
				fill
				quality={85}
				sizes="(min-width: 1088px) 992px, 100vw"
				src={heroBackground}
			/>
			<div className="absolute inset-0" ref={containerRef} />
			<SoftEdgeMargin isVisible={isOpen} />
		</>
	)
}
