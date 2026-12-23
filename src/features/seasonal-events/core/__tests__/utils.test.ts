import { describe, expect, it } from 'vitest'

import {
	Hemisphere,
	HEMISPHERE_OVERRIDE_NONE,
	SEASONAL_EVENT_OVERRIDE_NONE,
	SeasonalEventId,
} from '../types'
import { resolveHemisphere } from '../utils'

const SYDNEY = '-33.87'
const LONDON = '51.51'

describe('resolveHemisphere', () => {
	it('follows the location without an override', () => {
		const settings = {
			hemisphereOverride: HEMISPHERE_OVERRIDE_NONE,
			seasonalEventOverride: SeasonalEventId.ChristmasDay,
		}

		expect(resolveHemisphere({ ...settings, latitude: SYDNEY })).toBe(
			Hemisphere.Southern,
		)
		expect(resolveHemisphere({ ...settings, latitude: LONDON })).toBe(
			Hemisphere.Northern,
		)
	})

	it.each([SeasonalEventId.ChristmasDay, SeasonalEventId.WinterSolstice])(
		'overrides the location for %s',
		(seasonalEventOverride) => {
			expect(
				resolveHemisphere({
					hemisphereOverride: Hemisphere.Southern,
					latitude: LONDON,
					seasonalEventOverride,
				}),
			).toBe(Hemisphere.Southern)
		},
	)

	it.each([SeasonalEventId.SummerSolstice, SEASONAL_EVENT_OVERRIDE_NONE])(
		'ignores a leftover override when the event is %s',
		(seasonalEventOverride) => {
			expect(
				resolveHemisphere({
					hemisphereOverride: Hemisphere.Southern,
					latitude: LONDON,
					seasonalEventOverride,
				}),
			).toBe(Hemisphere.Northern)
		},
	)
})
