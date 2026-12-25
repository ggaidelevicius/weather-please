import type { SeasonalEventId } from '../core/types'

import { launchScene } from '../scene-kit/launch-scene'
import { createSeasonScene, type Season } from './season-scene'

export const launchSeasonScene = ({
	eventId,
	season,
}: {
	eventId: SeasonalEventId
	season: Season
}) =>
	launchScene({
		createScene: ({ stage }) => createSeasonScene({ season, stage }),
		eventId,
		stillTime: 9,
	})
