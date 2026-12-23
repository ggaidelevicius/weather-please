import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createHalloweenScene } from './halloween-scene'

export const launchHalloweenScene = () =>
	launchScene({
		createScene: createHalloweenScene,
		eventId: SeasonalEventId.Halloween,
		stillTime: 11,
	})
