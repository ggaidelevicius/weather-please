import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createEidAlAdhaScene } from './eid-al-adha-scene'

export const launchEidAlAdhaScene = () =>
	launchScene({
		createScene: createEidAlAdhaScene,
		eventId: SeasonalEventId.EidAlAdha,
		stillTime: 12,
	})
