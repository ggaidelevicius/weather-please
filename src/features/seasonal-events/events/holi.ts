import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createHoliScene } from './holi-scene'

export const launchHoliScene = () =>
	launchScene({
		createScene: createHoliScene,
		eventId: SeasonalEventId.Holi,
		stillTime: 11,
	})
