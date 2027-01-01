import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	METEOR_SHOWERS,
	type MeteorShowerId,
	placeConstellation,
} from './meteor-shower-constellations'
import { createMeteors } from './meteor-shower-meteors'
import { createMeteorShowerSky } from './meteor-shower-sky'

export type { MeteorShowerId }

/** The night sky by itself. Now and then, something crosses it. */
export function* createMeteorShowerScene({
	shower: showerId,
	stage,
}: {
	shower: MeteorShowerId
	stage: SceneStage
}): SceneSetup {
	const shower = METEOR_SHOWERS[showerId]
	const constellation = placeConstellation({ shower, stage })
	const sky = yield* createMeteorShowerSky({ constellation, shower, stage })
	const meteors = createMeteors({
		radiant: constellation.radiant,
		shower,
		stage,
	})

	return {
		draw: ({ context, time }) => {
			sky.draw({ context, time })
			meteors.draw({ context, time })
		},
	}
}
