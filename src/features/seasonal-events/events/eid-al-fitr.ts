import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createEidAlFitrScene } from './eid-al-fitr-scene'

export const launchEidAlFitrScene = () =>
	launchScene({
		createScene: createEidAlFitrScene,
		eventId: SeasonalEventId.EidAlFitr,
		stillTime: 15,
	})
