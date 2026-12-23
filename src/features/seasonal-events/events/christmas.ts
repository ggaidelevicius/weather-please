import { Hemisphere, SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createChristmasBeachScene } from './christmas-beach-scene'
import { createChristmasForestScene } from './christmas-forest-scene'

export const launchChristmasScene = ({
	hemisphere,
}: {
	hemisphere: Hemisphere
}) =>
	launchScene({
		createScene:
			hemisphere === Hemisphere.Southern
				? createChristmasBeachScene
				: createChristmasForestScene,
		eventId: SeasonalEventId.ChristmasDay,
		stillTime: 9,
	})
