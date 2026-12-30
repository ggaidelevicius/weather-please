'use client'

import { clsx } from 'clsx'
import Image from 'next/image'
import { useEffect, useRef } from 'react'

import { BlurredMargin } from '../../../shared/ui/blurred-margin'
import { DailyArtId, MIDDLE_VIVIDNESS } from '../../daily-art/model/daily-art'
import { isLikelySoftwareRenderer } from '../../seasonal-events/core/utils'
import inkPicture from '../images/hero-ink.webp'

/**
 * The app's ink in water, running live, with the soft edge behind the calendar.
 * A picture of its first moment holds the place while it loads, and stays when
 * it cannot run.
 */
export const HeroBackground = ({ isOpen }: Readonly<{ isOpen: boolean }>) => {
	const containerRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const container = containerRef.current
		// Small screens hide the whole browser window, so they never load it.
		if (!isOpen || !container?.clientWidth || isLikelySoftwareRenderer()) return

		let cleanup = () => {}
		let hasCanceled = false

		const launch = async () => {
			try {
				const { launchDailyArt } =
					await import('../../daily-art/render/launch-daily-art')
				if (hasCanceled) return
				cleanup = launchDailyArt({
					art: HERO_INK,
					container,
					vividness: MIDDLE_VIVIDNESS,
				}).dispose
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
				src={inkPicture}
			/>
			<div className="absolute inset-0" ref={containerRef} />
			{/* The same edge as in the app, scaled down with the window. */}
			<BlurredMargin
				className="inset-y-0 right-0 w-[calc(55rem*var(--hero-scale))] [--edge-direction:to_left] [--edge-scale:var(--hero-scale)] [--edge-size:calc(600px*var(--hero-scale))] [--edge-start:calc(280px*var(--hero-scale))] [--trim-left:1]"
				isVisible={isOpen}
			/>
		</>
	)
}

// The ribbon from 30 December 2026.
const HERO_INK = { composition: 2, day: 20_817, id: DailyArtId.InkInWater }
