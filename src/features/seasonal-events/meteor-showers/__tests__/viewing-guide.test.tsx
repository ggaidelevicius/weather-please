import type { ReactNode } from 'react'

import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { getMeteorViewingGuide } from '../viewing'

import { SeasonalEventId } from '../../core/types'
import { MeteorViewingGuide } from '../viewing-guide'

const calculation = vi.hoisted(() => ({
	getGuide: vi.fn<typeof getMeteorViewingGuide>(),
	locale: 'en-AU',
}))

vi.mock('@lingui/react', () => ({
	useLingui: () => ({ i18n: { locale: calculation.locale } }),
}))

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

vi.mock('../viewing', () => ({
	getMeteorViewingGuide: calculation.getGuide,
}))

const availableGuide = {
	end: Temporal.Instant.from('2026-12-14T17:00:00Z'),
	hasTwilight: false,
	moonIllumination: 0.42,
	moonVisibility: 'below',
	radiantAltitude: 42.3,
	radiantAzimuth: 72,
	referenceTime: Temporal.Instant.from('2026-12-14T16:00:00Z'),
	start: Temporal.Instant.from('2026-12-14T15:00:00Z'),
	status: 'available',
	timeZone: 'Australia/Perth',
} satisfies ReturnType<typeof getMeteorViewingGuide>

const props = {
	date: Temporal.PlainDate.from('2026-12-14'),
	eventId: SeasonalEventId.Geminids,
	latitude: -31.95,
	longitude: 115.86,
}

beforeEach(() => {
	calculation.getGuide.mockReset()
	calculation.getGuide.mockReturnValue(availableGuide)
	calculation.locale = 'en-AU'
})

describe('MeteorViewingGuide', () => {
	it('shows the window as local times under the selected night', () => {
		render(<MeteorViewingGuide {...props} />)

		expect(
			screen.getByRole('region', { name: 'Viewing from your location' }),
		).toBeInTheDocument()
		expect(calculation.getGuide).toHaveBeenCalledWith(props)
		expect(screen.getByText(/^11:00\spm – 1:00\sam$/)).toBeInTheDocument()
		expect(screen.getByText('Face east')).toBeInTheDocument()
		expect(screen.getByText('42° above the horizon')).toBeInTheDocument()
		expect(screen.getByText('42% lit')).toBeInTheDocument()
	})

	it('writes a window within one day as a range', () => {
		calculation.getGuide.mockReturnValue({
			...availableGuide,
			end: Temporal.Instant.from('2026-12-14T21:50:00Z'),
			start: Temporal.Instant.from('2026-12-14T19:50:00Z'),
		})
		render(<MeteorViewingGuide {...props} />)

		expect(screen.getByText(/^3:50\s–\s5:50\sam$/)).toBeInTheDocument()
	})

	it('names the time zone only when it is not the one on the clock', () => {
		const systemTimeZone = vi
			.spyOn(Temporal.Now, 'timeZoneId')
			.mockReturnValue('Australia/Perth')
		const { rerender } = render(<MeteorViewingGuide {...props} />)
		expect(screen.getByText(/^Night of Mon,? 14 Dec$/)).toBeInTheDocument()

		systemTimeZone.mockReturnValue('Europe/London')
		rerender(
			<MeteorViewingGuide {...props} date={props.date.add({ days: 0 })} />,
		)
		expect(
			screen.getByText(/^Night of Mon,? 14 Dec \(AWST\)$/),
		).toBeInTheDocument()
		systemTimeZone.mockRestore()
	})

	it.each([
		['below', 'Below the horizon'],
		['above', 'Up the whole time'],
		['mixed', 'Up for part of the time'],
	] as const)(
		'explains Moon visibility when it is %s',
		(moonVisibility, text) => {
			calculation.getGuide.mockReturnValue({
				...availableGuide,
				moonVisibility,
			})
			render(<MeteorViewingGuide {...props} />)

			expect(screen.getByText(text)).toBeInTheDocument()
		},
	)

	it('only mentions twilight when it overlaps the calculated window', () => {
		const { rerender } = render(<MeteorViewingGuide {...props} />)
		expect(screen.queryByText(/Twilight overlaps this window/)).toBeNull()

		calculation.getGuide.mockReturnValue({
			...availableGuide,
			hasTwilight: true,
		})
		rerender(<MeteorViewingGuide {...props} />)

		expect(
			screen.getByText(/Twilight overlaps this window/),
		).toBeInTheDocument()
	})

	it('keeps out-of-season previews honest without inventing a viewing night', () => {
		calculation.getGuide.mockReturnValue({ status: 'out-of-season' })
		render(
			<MeteorViewingGuide
				{...props}
				date={Temporal.PlainDate.from('2026-09-21')}
			/>,
		)

		expect(
			screen.getByText(
				'Local viewing guidance appears near this shower’s usual peak.',
			),
		).toBeInTheDocument()
		expect(
			screen.getByText('Usual peak: around 14 December.'),
		).toBeInTheDocument()
		expect(screen.queryByText(/Night of/)).toBeNull()
		expect(screen.queryByText('When')).toBeNull()
	})

	it.each([
		['unavailable', /Check that your selected weather location is correct/],
		['no-darkness', /The sky stays too bright/],
		['radiant-too-low', /radiant stays too low/],
		['no-window', /No useful local viewing window was found/],
	] as const)(
		'explains the %s state without showing a window',
		(status, text) => {
			calculation.getGuide.mockReturnValue({ status })
			render(<MeteorViewingGuide {...props} />)

			expect(screen.getByText(text)).toBeInTheDocument()
			expect(screen.queryByText('When')).toBeNull()
		},
	)

	it('falls back gracefully if a calculation fails', () => {
		calculation.getGuide.mockImplementation(() => {
			throw new Error('Calculation failed')
		})
		render(<MeteorViewingGuide {...props} />)

		expect(
			screen.getByText(/Local viewing guidance isn’t available/),
		).toBeInTheDocument()
	})

	it('falls back gracefully if the returned time zone cannot be formatted', () => {
		calculation.getGuide.mockReturnValue({
			...availableGuide,
			timeZone: 'Invalid/Zone',
		})
		render(<MeteorViewingGuide {...props} />)

		expect(
			screen.getByText(/Local viewing guidance isn’t available/),
		).toBeInTheDocument()
	})

	it('formats dates, times and percentages using the active locale', () => {
		calculation.locale = 'de-DE'
		render(<MeteorViewingGuide {...props} />)

		expect(screen.getByText(/Night of Mo\.?,? 14\. Dez/)).toBeInTheDocument()
		expect(screen.getByText(/^23:00/)).toBeInTheDocument()
		expect(screen.getByText(/42\s% lit/)).toBeInTheDocument()
	})

	it('does not calculate or render guidance for unrelated seasonal events', () => {
		const { container } = render(
			<MeteorViewingGuide {...props} eventId={SeasonalEventId.ChristmasDay} />,
		)

		expect(container).toBeEmptyDOMElement()
		expect(calculation.getGuide).not.toHaveBeenCalled()
	})
})
