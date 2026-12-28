import type { ReactNode } from 'react'

import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { UnitSystem } from '../../../settings/model/unit-system'
import { WeatherAlert } from '../weather-alert'

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

let observers: { callback: () => void; targets: Element[] }[] = []
let textWidth = 0

beforeEach(() => {
	observers = []
	localStorage.setItem('compactAlertExpandedKeys', '["uvAlert"]')
	vi.stubGlobal(
		'ResizeObserver',
		class {
			targets: Element[] = []
			constructor(callback: () => void) {
				observers.push({ callback, targets: this.targets })
			}
			disconnect() {}
			observe(target: Element) {
				this.targets.push(target)
			}
			unobserve() {}
		},
	)
	vi.spyOn(
		HTMLSpanElement.prototype,
		'getBoundingClientRect',
	).mockImplementation(() => new DOMRect(0, 0, textWidth, 20))
})

afterEach(() => {
	localStorage.clear()
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

it('widens an open alert when its text gets longer, such as in another language', async () => {
	textWidth = 200
	render(
		<WeatherAlert
			hoursOfExtremeUv={[false, true]}
			hoursOfLowVisibility={[]}
			hoursOfStrongWind={[]}
			hoursOfStrongWindGusts={[]}
			showPrecipitationAlerts={false}
			showUvAlerts
			showVisibilityAlerts={false}
			showWindAlerts={false}
			totalPrecipitation={{
				duration: [],
				precipitation: { flag: false, value: 0, zeroCount: 0 },
			}}
			unitSystem={UnitSystem.Metric}
			useCompactAlerts
		/>,
	)
	const button = screen.getByRole('button', { name: /Extreme UV/ })
	const getWidth = () => Number.parseFloat(button.style.width)
	await vi.waitFor(() => expect(getWidth()).toBe(286), { timeout: 3000 })

	textWidth = 300
	act(() => {
		for (const { callback, targets } of observers) {
			if (targets.some((target) => button.contains(target))) callback()
		}
	})
	await vi.waitFor(() => expect(getWidth()).toBe(386), { timeout: 3000 })
})
