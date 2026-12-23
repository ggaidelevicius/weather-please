import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { SeasonalEvent } from '../../core/types'

import { setSettingsModalOpenState } from '../../../../shared/lib/settings-modal-state'
import { Hemisphere, SeasonalEventId } from '../../core/types'
import { autumnEquinoxEvent } from '../../definitions/autumn-equinox'
import { christmasEvent } from '../../definitions/christmas'
import { diwaliEvent } from '../../definitions/diwali'
import { earthDayEvent } from '../../definitions/earth-day'
import { easterEvent } from '../../definitions/easter'
import { eidAlAdhaEvent } from '../../definitions/eid-al-adha'
import { eidAlFitrEvent } from '../../definitions/eid-al-fitr'
import { etaAquariidsEvent } from '../../definitions/eta-aquariids'
import { geminidsEvent } from '../../definitions/geminids'
import { halloweenEvent } from '../../definitions/halloween'
import { holiEvent } from '../../definitions/holi'
import { leonidsEvent } from '../../definitions/leonids'
import { lunarNewYearEvent } from '../../definitions/lunar-new-year'
import { lyridsEvent } from '../../definitions/lyrids'
import { orionidsEvent } from '../../definitions/orionids'
import { perseidsEvent } from '../../definitions/perseids'
import { quadrantidsEvent } from '../../definitions/quadrantids'
import { springEquinoxEvent } from '../../definitions/spring-equinox'
import { summerSolsticeEvent } from '../../definitions/summer-solstice'
import { valentinesEvent } from '../../definitions/valentines'
import { winterSolsticeEvent } from '../../definitions/winter-solstice'
import {
	mockAnimationFrames,
	mockCanvasContext,
	mockMotionPreference,
} from '../../scene-kit/__tests__/scene-test-kit'

// Black hole needs WebGL 2, so it only runs in a real browser.
const EVENTS: SeasonalEvent[] = [
	autumnEquinoxEvent,
	christmasEvent,
	diwaliEvent,
	earthDayEvent,
	easterEvent,
	eidAlAdhaEvent,
	eidAlFitrEvent,
	etaAquariidsEvent,
	geminidsEvent,
	halloweenEvent,
	holiEvent,
	leonidsEvent,
	lunarNewYearEvent,
	lyridsEvent,
	orionidsEvent,
	perseidsEvent,
	quadrantidsEvent,
	springEquinoxEvent,
	summerSolsticeEvent,
	valentinesEvent,
	winterSolsticeEvent,
]

let cleanupScene = () => {}

beforeEach(() => {
	vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
	vi.stubGlobal('innerWidth', 1280)
	vi.stubGlobal('innerHeight', 764)
	vi.stubGlobal('devicePixelRatio', 1)
	Object.defineProperty(HTMLImageElement.prototype, 'decode', {
		configurable: true,
		value: () => Promise.resolve(),
	})
	setSettingsModalOpenState(false)
	mockMotionPreference()
})

afterEach(() => {
	cleanupScene()
	cleanupScene = () => {}
	document.body.innerHTML = ''
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe.each(EVENTS.map((event) => ({ event, id: event.id })))(
	'$id scene',
	({ event, id }) => {
		it.each([Hemisphere.Northern, Hemisphere.Southern])(
			'runs, resizes to a phone, and cleans up in the %s hemisphere without WebGL',
			async (hemisphere) => {
				const logError = vi.spyOn(console, 'error')
				const animation = mockAnimationFrames()
				const context = mockCanvasContext()
				cleanupScene = await event.run({
					hemisphere,
					location: { latitude: -33.87, longitude: 151.21 },
				})
				const canvas = await findRunningScene({ animation, id })
				animation.runSeconds(20)
				expect(canvas.style.opacity).toBe('1')
				expect(hasInvalidCoordinates(context)).toBe(false)

				vi.stubGlobal('innerWidth', 390)
				vi.stubGlobal('innerHeight', 844)
				window.dispatchEvent(new Event('resize'))
				await vi.waitFor(() => expect(canvas.width).toBe(390), {
					timeout: 10_000,
				})
				animation.runSeconds(1)

				cleanupScene()
				expect(canvas.isConnected).toBe(false)
				expect(animation.pending.size).toBe(0)
				expect(logError).not.toHaveBeenCalled()
			},
			20_000,
		)
	},
)

const findRunningScene = async ({
	animation,
	id,
}: {
	animation: ReturnType<typeof mockAnimationFrames>
	id: SeasonalEventId
}) => {
	const canvas = document.querySelector<HTMLCanvasElement>(
		`canvas[data-seasonal-scene="${id}"]`,
	)
	if (!canvas) throw new Error('Expected the scene canvas to mount')
	await vi.waitFor(() => expect(animation.pending.size).toBe(1), {
		timeout: 10_000,
	})
	return canvas
}

const hasInvalidCoordinates = (context: ReturnType<typeof mockCanvasContext>) =>
	[...context.drawImage.mock.calls, ...context.fillRect.mock.calls].some(
		(call) =>
			call.some(
				(value: unknown) => typeof value === 'number' && Number.isNaN(value),
			),
	)
