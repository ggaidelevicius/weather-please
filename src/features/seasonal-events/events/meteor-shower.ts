import { launchScene } from '../scene-kit/launch-scene'
import { METEOR_SHOWERS } from './meteor-shower-constellations'
import { getMeteorStillTime } from './meteor-shower-meteors'
import {
	createMeteorShowerScene,
	type MeteorShowerId,
} from './meteor-shower-scene'

export const launchMeteorShowerScene = ({
	eventId,
}: {
	eventId: MeteorShowerId
}) =>
	launchScene({
		createScene: ({ stage }) =>
			createMeteorShowerScene({ shower: eventId, stage }),
		eventId,
		stillTime: getMeteorStillTime(METEOR_SHOWERS[eventId]),
	})
