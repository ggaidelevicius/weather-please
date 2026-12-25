import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createEasterScene } from './easter-scene'

export const launchEasterScene = () =>
	launchScene({
		createScene: createEasterScene,
		eventId: SeasonalEventId.Easter,
		stillTime: 9,
	})
