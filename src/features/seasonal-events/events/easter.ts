import { SeasonalEventId } from '../core/types'
import { launchScene } from '../scene-kit/launch-scene'
import { createEasterScene, EASTER_HIDING_PLACES } from './easter-scene'

export const launchEasterScene = () => {
	// Every tab hides the eggs somewhere else, and resizing keeps them there.
	const hidingPlace =
		EASTER_HIDING_PLACES[
			Math.floor(Math.random() * EASTER_HIDING_PLACES.length)
		]
	return launchScene({
		createScene: ({ stage }) => createEasterScene({ hidingPlace, stage }),
		eventId: SeasonalEventId.Easter,
		stillTime: 6,
	})
}
