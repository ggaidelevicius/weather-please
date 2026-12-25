import type { CSSProperties } from 'react'

import { useEffect, useState } from 'react'

import {
	getWeatherTileColumnCount,
	WEATHER_TILE_MIN_WIDTH_PX,
} from '../model/tile-grid'

// Narrower screens show the calendar events above the tiles instead.
const EVENTS_BESIDE_MIN_VIEWPORT_PX = 1024

const EVENTS_WIDTH_PX = 320

type UseWeatherTileGridParams = {
	hasEventsBeside?: boolean
	horizontalPadding?: number
	tileCount: number
}

type UseWeatherTileGridResult = {
	gridStyle: CSSProperties
}

export const useWeatherTileGrid = ({
	hasEventsBeside = false,
	horizontalPadding = 40,
	tileCount,
}: UseWeatherTileGridParams): UseWeatherTileGridResult => {
	const [columnCount, setColumnCount] = useState(1)

	useEffect(() => {
		const updateColumnCount = () => {
			setColumnCount(
				getWeatherTileColumnCount({
					availableWidth: getAvailableWidth({
						hasEventsBeside,
						horizontalPadding,
					}),
					tileCount,
				}),
			)
		}

		updateColumnCount()

		window.addEventListener('resize', updateColumnCount)
		window.visualViewport?.addEventListener('resize', updateColumnCount)

		return () => {
			window.removeEventListener('resize', updateColumnCount)
			window.visualViewport?.removeEventListener('resize', updateColumnCount)
		}
	}, [hasEventsBeside, horizontalPadding, tileCount])

	return {
		gridStyle: {
			gridTemplateColumns: `repeat(${columnCount}, minmax(${WEATHER_TILE_MIN_WIDTH_PX}px, 1fr))`,
		},
	}
}

type AvailableWidthParams = {
	hasEventsBeside: boolean
	horizontalPadding: number
}

const getAvailableWidth = ({
	hasEventsBeside,
	horizontalPadding,
}: AvailableWidthParams): number => {
	if (typeof window === 'undefined') {
		return 0
	}

	const viewportWidth =
		window.visualViewport?.width ||
		document.documentElement.clientWidth ||
		window.innerWidth

	const eventsWidth =
		hasEventsBeside && viewportWidth >= EVENTS_BESIDE_MIN_VIEWPORT_PX
			? EVENTS_WIDTH_PX
			: 0

	return Math.max(0, viewportWidth - horizontalPadding - eventsWidth)
}
