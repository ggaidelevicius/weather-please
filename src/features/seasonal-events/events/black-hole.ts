import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createBlackHoleScene } from './black-hole-scene'

export const launchBlackHoleScene = () =>
	launchScene({
		createScene: createBlackHoleScene,
		// Its white-hot band would drown the chart labels.
		detailBrightness: 0.25,
		eventId: SeasonalEventId.EventHorizonDay,
		// The gas is soft, and every extra pixel costs a walk through it.
		maxDpr: 1,
		maxPixels: 2_100_000,
		stillTime: 12,
	})
