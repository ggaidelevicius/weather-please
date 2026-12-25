import { beforeEach, expect, it } from 'vitest'

import {
	getHasDismissedLayoutPromo,
	persistLayoutPromoDismissed,
} from '../layout-promo'

beforeEach(() => {
	localStorage.clear()
	localStorage.setItem('config', '{}')
})

it('stays dismissed once dismissed', () => {
	expect(getHasDismissedLayoutPromo()).toBe(false)

	persistLayoutPromoDismissed()

	expect(getHasDismissedLayoutPromo()).toBe(true)
})

it('shows again when the stored value is unreadable', () => {
	localStorage.setItem('weather-please:layout-promo-dismissed', '{broken')

	expect(getHasDismissedLayoutPromo()).toBe(false)
})

it('stays hidden on a new install, which has no saved settings', () => {
	localStorage.removeItem('config')

	expect(getHasDismissedLayoutPromo()).toBe(true)
})
