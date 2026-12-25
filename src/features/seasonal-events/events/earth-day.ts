import type { SeasonalEventLocation } from '../core/types'

import earthLand from '../assets/earth-land.png'
import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createEarthDayScene } from './earth-day-scene'

export const launchEarthDayScene = async ({
	container,
	location,
}: {
	/** Shows the scene inside this element instead of behind the whole page. */
	container?: HTMLElement
	location?: SeasonalEventLocation
}) => {
	const landMap = new Image()
	landMap.src = earthLand.src
	await landMap.decode()

	return launchScene({
		container,
		createScene: ({ stage }) =>
			createEarthDayScene({ landMap, location, stage }),
		eventId: SeasonalEventId.EarthDay,
		// A small picture can afford to be sharper.
		maxDpr: container ? 2 : 1.35,
		stillTime: 12,
	})
}
