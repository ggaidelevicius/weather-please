import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createValentinesScene } from './valentines-scene'

export const launchValentinesScene = () =>
	launchScene({
		createScene: createValentinesScene,
		eventId: SeasonalEventId.ValentinesDay,
		stillTime: 24,
	})
