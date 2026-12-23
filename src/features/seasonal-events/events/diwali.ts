import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createDiwaliScene } from './diwali-scene'

export const launchDiwaliScene = () =>
	launchScene({
		createScene: createDiwaliScene,
		eventId: SeasonalEventId.Diwali,
		stillTime: 15,
	})
