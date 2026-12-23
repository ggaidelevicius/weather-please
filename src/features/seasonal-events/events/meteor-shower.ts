import { launchScene } from '../scene-kit/launch-scene'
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
		stillTime: 9.2,
	})
