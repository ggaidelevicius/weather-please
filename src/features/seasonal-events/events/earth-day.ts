import type { SeasonalEventLocation } from '../core/types'

import earthLand from '../assets/earth-land.png'
import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createEarthDayScene } from './earth-day-scene'

export const launchEarthDayScene = async ({
	location,
}: {
	location?: SeasonalEventLocation
}) => {
	const landMap = new Image()
	landMap.src = earthLand.src
	await landMap.decode()

	return launchScene({
		createScene: ({ stage }) =>
			createEarthDayScene({ landMap, location, stage }),
		eventId: SeasonalEventId.EarthDay,
		maxDpr: 1.35,
		stillTime: 12,
	})
}
