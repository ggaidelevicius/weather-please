import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createLunarNewYearScene } from './lunar-new-year-scene'

export const launchLunarNewYearScene = () =>
	launchScene({
		createScene: createLunarNewYearScene,
		eventId: SeasonalEventId.LunarNewYear,
		stillTime: 11,
	})
