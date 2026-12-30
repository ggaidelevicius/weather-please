'use client'

import type { StaticImageData } from 'next/image'

import { clsx } from 'clsx'
import Image from 'next/image'
import { useState } from 'react'

import { DashboardLayout } from '../../settings/model/dashboard-layout'
import layoutBackground from '../images/layout-background.webp'
import captionLayout from '../images/layout-caption.webp'
import clockLayout from '../images/layout-clock.webp'
import dockLayout from '../images/layout-dock.webp'
import softEdgeLayout from '../images/layout-soft-edge.webp'
import tilesLayout from '../images/layout-tiles.webp'

export const LayoutsVisual = () => {
	const [chosenLayout, setChosenLayout] = useState(DashboardLayout.Caption)

	return (
		<fieldset className="w-full">
			<legend className="sr-only">Preview a layout</legend>
			<div className="relative aspect-8/5 overflow-hidden rounded-2xl bg-dark-900">
				{/* Every preview has this same background, so a solid copy behind them
			    keeps it steady while they fade. */}
				<Image
					alt=""
					className="object-cover"
					fill
					quality={85}
					sizes={PICTURE_SIZES}
					src={layoutBackground}
				/>
				{LAYOUTS.map(({ id, label, picture }) => (
					<Image
						alt={
							id === chosenLayout
								? `A new tab with the forecast in the ${label} layout`
								: ''
						}
						className={clsx(
							'object-cover transition-opacity duration-500 ease-out motion-reduce:transition-none',
							id !== chosenLayout && 'opacity-0',
						)}
						fill
						key={id}
						quality={85}
						sizes={PICTURE_SIZES}
						src={picture}
					/>
				))}
				<div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/10 ring-inset" />
			</div>
			<div className="mt-4 flex flex-wrap justify-center sm:gap-1">
				{LAYOUTS.map(({ id, label }) => (
					<label className="cursor-pointer select-none" key={id}>
						<input
							checked={id === chosenLayout}
							className="peer sr-only"
							name="layout-preview"
							onChange={() => setChosenLayout(id)}
							type="radio"
							value={id}
						/>
						<span className="inline-flex min-h-11 items-center rounded-full px-2.5 text-sm font-medium whitespace-nowrap text-dark-200 transition-colors peer-checked:bg-white/10 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white hover:text-white sm:min-h-8 sm:px-3.5 sm:text-[13px]">
							{label}
						</span>
					</label>
				))}
			</div>
		</fieldset>
	)
}

const PICTURE_SIZES =
	'(min-width: 1280px) 688px, (min-width: 1024px) 55vw, 100vw'

const LAYOUTS: ReadonlyArray<{
	id: DashboardLayout
	label: string
	picture: StaticImageData
}> = [
	{ id: DashboardLayout.Caption, label: 'Caption', picture: captionLayout },
	{ id: DashboardLayout.Clock, label: 'Clock', picture: clockLayout },
	{ id: DashboardLayout.Dock, label: 'Dock', picture: dockLayout },
	{ id: DashboardLayout.SoftEdge, label: 'Soft edge', picture: softEdgeLayout },
	{ id: DashboardLayout.Tiles, label: 'Tiles', picture: tilesLayout },
]
