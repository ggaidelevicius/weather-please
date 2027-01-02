import type { ReactNode } from 'react'

import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import {
	act,
	cleanup,
	fireEvent,
	render as renderWithoutProvider,
	screen,
	waitFor,
	within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type {
	CalendarAccountSummary,
	CalendarConnection,
} from '../../../integrations/hooks/use-calendar-connection'
import type { Config } from '../../model/config'

import { AsyncStatus } from '../../../../shared/hooks/async-status'
import { DailyArtId } from '../../../daily-art/model/daily-art'
import { CalendarAccountCategory } from '../../../integrations/model/account-category'
import { CalendarProvider } from '../../../integrations/model/calendar-provider'
import {
	Hemisphere,
	HEMISPHERE_OVERRIDE_NONE,
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
	SEASONAL_EVENT_OVERRIDE_NONE,
	SeasonalEventId,
} from '../../../seasonal-events/core/types'
import { BOOLEAN_CONFIG_DEFAULTS } from '../../model/boolean-settings'
import { DashboardLayout } from '../../model/dashboard-layout'
import { TileIdentifier } from '../../model/tile-identifier'
import { TemperatureUnit, UnitSystem } from '../../model/unit-system'
import { AppearanceSettingsSection } from '../sections/appearance-settings'
import { Settings } from '../settings'

vi.mock('../../../location/hooks/use-identified-location', () => ({
	useIdentifiedLocation: () => ({ label: 'Perth, Australia' }),
}))

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

beforeEach(() => {
	i18n.loadAndActivate({ locale: 'en', messages: {} })
	vi.stubGlobal('matchMedia', () =>
		Object.assign(new EventTarget(), { matches: false }),
	)
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect() {}
			observe() {}
		},
	)
})

const render = (ui: ReactNode) =>
	renderWithoutProvider(ui, {
		wrapper: ({ children }: { children: ReactNode }) => (
			<I18nProvider i18n={i18n}>{children}</I18nProvider>
		),
	})

const renderSettings = ({
	calendarConnection = createCalendarConnection(),
	handleChange = vi.fn(),
	input = createConfig(),
	onOpen = vi.fn(),
}: {
	calendarConnection?: CalendarConnection
	handleChange?: (k: keyof Config, v: Config[keyof Config]) => void
	input?: Config
	onOpen?: () => void
} = {}) =>
	render(
		<Settings
			calendarConnection={calendarConnection}
			handleChange={handleChange}
			input={input}
			onOpen={onOpen}
		/>,
	)

afterEach(() => {
	vi.unstubAllEnvs()
	vi.unstubAllGlobals()
})

const openSettings = () =>
	fireEvent.click(screen.getByRole('button', { name: 'Settings' }))

const openSettingsSection = (name: string) =>
	fireEvent.click(screen.getByRole('button', { name }))

describe('Settings', () => {
	it('lists every section with what it is set to', () => {
		renderSettings({
			calendarConnection: createCalendarConnection({
				accounts: [createCalendarAccount()],
			}),
			input: { ...createConfig(), showEasterEvent: false },
		})
		openSettings()

		for (const [name, description] of [
			['Appearance', 'Tiles, Automatic (seasonal)'],
			['Weather', '3 days, °C, Perth, Australia'],
			['Seasonal events', /^Showing 27 of 28$/],
			['Calendar', 'Microsoft Outlook'],
			['About and language', 'English'],
		] as const) {
			expect(
				screen.getByRole('button', { description, name }),
			).toBeInTheDocument()
		}
	})

	it('steps into a section and back, taking the keyboard along', async () => {
		renderSettings()
		openSettings()
		expect(screen.queryByLabelText('Latitude')).not.toBeInTheDocument()

		openSettingsSection('Weather')
		expect(screen.getByLabelText('Latitude')).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Back' })).toHaveFocus()
		await waitFor(() =>
			expect(
				screen.queryByRole('button', { name: 'Appearance' }),
			).not.toBeInTheDocument(),
		)

		fireEvent.click(screen.getByRole('button', { name: 'Back' }))
		expect(screen.getByRole('button', { name: 'Weather' })).toHaveFocus()
		await waitFor(() =>
			expect(screen.queryByLabelText('Latitude')).not.toBeInTheDocument(),
		)

		openSettingsSection('About and language')
		expect(screen.getByLabelText('Language')).toBeInTheDocument()
		expect(
			screen.getByRole('link', { name: 'Leave a review' }),
		).toHaveAttribute(
			'href',
			'https://chromewebstore.google.com/detail/weather-please/pgpheojdhgdjjahjpacijmgenmegnchn/reviews',
		)
	})

	it('closes, and starts from the list the next time', async () => {
		renderSettings()
		openSettings()
		openSettingsSection('Weather')
		fireEvent.click(screen.getByRole('button', { name: 'Close' }))
		await waitFor(() =>
			expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
		)

		openSettings()
		expect(
			screen.getByRole('button', { name: 'Appearance' }),
		).toBeInTheDocument()
		expect(screen.queryByLabelText('Latitude')).not.toBeInTheDocument()
	})

	it('sets tile glow per event, and only while the event is shown', () => {
		const handleChange = vi.fn()
		renderSettings({
			handleChange,
			input: { ...createConfig(), showEasterEvent: false },
		})
		openSettings()
		openSettingsSection('Seasonal events')
		const getSwitch = (event: string, name: string) =>
			within(screen.getByRole('group', { name: event })).getByRole('switch', {
				name,
			})

		fireEvent.click(getSwitch('Christmas Day', 'Tile glow'))
		expect(handleChange).toHaveBeenLastCalledWith(
			'showChristmasEventTileGlow',
			false,
		)
		expect(getSwitch('Easter', 'Tile glow')).toBeDisabled()
		expect(getSwitch('Easter', 'Background')).toBeDisabled()
		expect(getSwitch('Easter', 'Show this event')).toBeEnabled()
	})

	it('offers tile glow only for the layout that has tiles', () => {
		renderSettings({
			input: { ...createConfig(), dashboardLayout: DashboardLayout.Clock },
		})
		openSettings()
		openSettingsSection('Seasonal events')

		expect(screen.queryByText('Tile glow')).not.toBeInTheDocument()
		expect(
			screen.getAllByRole('switch', { name: 'Background' }).length,
		).toBeGreaterThan(0)
	})

	it('steps through the days of calendar events, up to a week', () => {
		const handleChange = vi.fn()
		renderSettings({
			calendarConnection: createCalendarConnection({
				accounts: [createCalendarAccount()],
			}),
			handleChange,
		})
		openSettings()
		openSettingsSection('Calendar')

		expect(
			screen.getByRole('group', { name: 'Number of days to show' }),
		).toBeVisible()
		expect(screen.getByRole('button', { name: 'More days' })).toBeDisabled()
		fireEvent.click(screen.getByRole('button', { name: 'Fewer days' }))
		expect(handleChange).toHaveBeenLastCalledWith('calendarDaysToShow', 6)
	})

	it('hides the calendar days while calendar events are off', () => {
		renderSettings({
			calendarConnection: createCalendarConnection({
				accounts: [createCalendarAccount()],
			}),
			input: { ...createConfig(), showCalendarEvents: false },
		})
		openSettings()
		openSettingsSection('Calendar')

		expect(
			screen.queryByRole('group', { name: 'Number of days to show' }),
		).not.toBeInTheDocument()
	})

	it('steps through the days to forecast, from one to nine', () => {
		const handleChange = vi.fn()
		renderSettings({
			handleChange,
			input: { ...createConfig(), daysToRetrieve: '9' },
		})
		openSettings()
		openSettingsSection('Weather')

		expect(screen.getByRole('button', { name: 'More days' })).toBeDisabled()
		fireEvent.click(screen.getByRole('button', { name: 'Fewer days' }))
		expect(handleChange).toHaveBeenLastCalledWith('daysToRetrieve', '8')
		fireEvent.click(screen.getByRole('radio', { name: '°F' }))
		expect(handleChange).toHaveBeenLastCalledWith(
			'temperatureUnit',
			TemperatureUnit.Fahrenheit,
		)
	})

	it('only shows the developer section in development mode', () => {
		renderSettings()

		openSettings()

		expect(
			screen.queryByRole('button', { name: 'Developer' }),
		).not.toBeInTheDocument()

		cleanup()
		vi.stubEnv('NODE_ENV', 'development')
		renderSettings()

		openSettings()

		expect(
			screen.getByRole('button', { name: 'Developer' }),
		).toBeInTheDocument()
	})

	it('updates the seasonal event override from the developer section', () => {
		vi.stubEnv('NODE_ENV', 'development')
		const handleChange = vi.fn()

		renderSettings({ handleChange })

		openSettings()
		openSettingsSection('Developer')
		fireEvent.change(screen.getByLabelText('Seasonal event override'), {
			target: { value: SeasonalEventId.ChristmasDay },
		})

		expect(handleChange).toHaveBeenCalledWith(
			'seasonalEventOverride',
			SeasonalEventId.ChristmasDay,
		)
	})

	it('offers a hemisphere only for events that look different in each', () => {
		vi.stubEnv('NODE_ENV', 'development')
		const handleChange = vi.fn()
		const openDeveloperSettings = (seasonalEventOverride: SeasonalEventId) => {
			renderSettings({
				handleChange,
				input: { ...createConfig(), seasonalEventOverride },
			})
			openSettings()
			openSettingsSection('Developer')
		}

		openDeveloperSettings(SeasonalEventId.SummerSolstice)
		expect(screen.queryByLabelText('Hemisphere')).not.toBeInTheDocument()

		cleanup()
		openDeveloperSettings(SeasonalEventId.WinterSolstice)
		fireEvent.change(screen.getByLabelText('Hemisphere'), {
			target: { value: Hemisphere.Southern },
		})

		expect(handleChange).toHaveBeenCalledWith(
			'hemisphereOverride',
			Hemisphere.Southern,
		)
	})

	it('keeps background styles in Appearance and event controls in Seasonal events', () => {
		const handleChange = vi.fn()

		renderSettings({
			handleChange,
			input: { ...createConfig(), seasonalBackground: SeasonalEventId.Holi },
		})

		openSettings()
		openSettingsSection('Appearance')
		expect(screen.getByLabelText('Background style')).toHaveValue(
			SeasonalEventId.Holi,
		)
		expect(
			screen.getByLabelText('Switch to seasonal backgrounds'),
		).toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'Back' }))
		openSettingsSection('Seasonal events')
		expect(screen.getByLabelText('Show seasonal events')).toBeInTheDocument()
		const christmasSettings = screen.getByRole('group', {
			name: 'Christmas Day',
		})

		fireEvent.click(
			within(christmasSettings).getByRole('switch', { name: 'Background' }),
		)
		fireEvent.click(
			within(christmasSettings).getByRole('switch', {
				name: 'Show this event',
			}),
		)

		expect(handleChange).toHaveBeenCalledWith(
			'showChristmasEventBackground',
			false,
		)
		expect(handleChange).toHaveBeenCalledWith('showChristmasEvent', false)
	})

	it('offers automatic and every seasonal effect alphabetically as background styles in Appearance', () => {
		const handleChange = vi.fn()
		renderSettings({ handleChange })

		openSettings()
		openSettingsSection('Appearance')
		const backgroundStyle = screen.getByLabelText('Background style')
		const options = within(backgroundStyle).getAllByRole('option')
		const expectedValues = [
			...Object.values(SeasonalEventId),
			SEASONAL_BACKGROUND_AUTOMATIC,
		]

		expect(backgroundStyle).toHaveValue(SEASONAL_BACKGROUND_AUTOMATIC)
		expect(
			within(backgroundStyle).getByRole('option', {
				name: 'Automatic (seasonal)',
			}),
		).toHaveValue(SEASONAL_BACKGROUND_AUTOMATIC)
		expect(options).toHaveLength(expectedValues.length)
		const labels = options.map((option) => option.textContent)
		expect(labels.shift()).toBe('Automatic (seasonal)')
		expect(labels).toEqual(
			labels.toSorted((left, right) => (left ?? '').localeCompare(right ?? '')),
		)
		expect(
			new Set(options.map((option) => option.getAttribute('value'))),
		).toEqual(new Set(expectedValues))

		for (const value of expectedValues) {
			fireEvent.change(backgroundStyle, { target: { value } })
			expect(handleChange).toHaveBeenLastCalledWith('seasonalBackground', value)
		}
		expect(handleChange).toHaveBeenCalledTimes(expectedValues.length)
	})

	it('only offers seasonal background switching for a chosen background style', () => {
		const handleChange = vi.fn()
		const props = {
			handleChange,
			hasSoftwareRenderer: false,
			input: createConfig(),
		}
		const { rerender } = render(<AppearanceSettingsSection {...props} />)
		const switchLabel = 'Switch to seasonal backgrounds'

		expect(screen.queryByLabelText(switchLabel)).not.toBeInTheDocument()
		rerender(
			<AppearanceSettingsSection
				{...props}
				input={{ ...props.input, seasonalBackground: SeasonalEventId.Holi }}
			/>,
		)

		expect(screen.getByLabelText(switchLabel)).not.toBeChecked()
		expect(
			screen.getByText(
				'Use enabled seasonal backgrounds on their dates, then return to your chosen style. Turn this off to always use your chosen background.',
			),
		).toBeInTheDocument()
		fireEvent.click(screen.getByLabelText(switchLabel))
		expect(handleChange).toHaveBeenLastCalledWith(
			'shouldPreferSeasonalBackgrounds',
			true,
		)

		rerender(
			<AppearanceSettingsSection
				{...props}
				input={{
					...props.input,
					seasonalBackground: SeasonalEventId.Holi,
					shouldPreferSeasonalBackgrounds: true,
				}}
			/>,
		)
		expect(screen.getByLabelText(switchLabel)).toBeChecked()
		fireEvent.click(screen.getByLabelText(switchLabel))
		expect(handleChange).toHaveBeenLastCalledWith(
			'shouldPreferSeasonalBackgrounds',
			false,
		)

		rerender(<AppearanceSettingsSection {...props} />)
		expect(screen.queryByLabelText(switchLabel)).not.toBeInTheDocument()
	})

	it('lists layouts alphabetically in whichever language is shown', () => {
		const getLayouts = () =>
			within(screen.getByRole('group', { name: 'Layout' }))
				.getAllByRole('radio')
				.map((radio) => radio.closest('label')?.textContent)
		render(
			<AppearanceSettingsSection
				handleChange={vi.fn()}
				hasSoftwareRenderer={true}
				input={createConfig()}
			/>,
		)
		expect(getLayouts()).toEqual([
			'Caption',
			'Clock',
			'Dock',
			'Soft edge',
			'Tiles',
		])

		act(() =>
			i18n.loadAndActivate({
				locale: 'de',
				messages: { Caption: 'Textzeile', Clock: 'Uhr', Tiles: 'Kacheln' },
			}),
		)
		expect(getLayouts()).toEqual([
			'Dock',
			'Kacheln',
			'Soft edge',
			'Textzeile',
			'Uhr',
		])
	})

	it('switches daily art on and off from its own section', () => {
		const handleChange = vi.fn()
		const props = {
			handleChange,
			hasSoftwareRenderer: true,
			input: createConfig(),
		}
		const { rerender } = render(<AppearanceSettingsSection {...props} />)
		const switchLabel = 'Show a new background every day'

		expect(screen.getByLabelText(switchLabel)).not.toBeChecked()
		expect(
			screen.queryByRole('checkbox', { name: 'Silk' }),
		).not.toBeInTheDocument()
		fireEvent.click(screen.getByLabelText(switchLabel))
		// Seasonal scenes were showing, so they carry on.
		expect(handleChange).toHaveBeenCalledWith(
			'shouldPreferSeasonalBackgrounds',
			true,
		)
		expect(handleChange).toHaveBeenLastCalledWith(
			'seasonalBackground',
			SEASONAL_BACKGROUND_DAILY_ART,
		)

		rerender(
			<AppearanceSettingsSection
				{...props}
				input={{
					...props.input,
					seasonalBackground: SEASONAL_BACKGROUND_DAILY_ART,
				}}
			/>,
		)
		expect(screen.getByLabelText(switchLabel)).toBeChecked()
		expect(screen.queryByLabelText('Background style')).not.toBeInTheDocument()
		fireEvent.click(screen.getByLabelText(switchLabel))
		expect(handleChange).toHaveBeenLastCalledWith(
			'seasonalBackground',
			SEASONAL_BACKGROUND_AUTOMATIC,
		)
	})

	it('lets people tick the daily art styles they want', () => {
		const handleChange = vi.fn()
		const props = {
			handleChange,
			hasSoftwareRenderer: true,
			input: {
				...createConfig(),
				seasonalBackground: SEASONAL_BACKGROUND_DAILY_ART,
			},
		}
		const { rerender } = render(<AppearanceSettingsSection {...props} />)
		const styles = screen.getAllByRole('checkbox', {
			name: /^(?!Show a new background)/,
		})
		expect(styles).toHaveLength(Object.values(DailyArtId).length)
		for (const style of styles) expect(style).toBeChecked()

		rerender(
			<AppearanceSettingsSection
				{...props}
				input={{ ...props.input, dailyArtSelection: [DailyArtId.Silk] }}
			/>,
		)
		fireEvent.click(screen.getByRole('checkbox', { name: 'Agate' }))
		expect(handleChange).toHaveBeenLastCalledWith('dailyArtSelection', [
			DailyArtId.Agate,
			DailyArtId.Silk,
		])
		handleChange.mockClear()
		// At least one style always stays chosen.
		fireEvent.click(screen.getByRole('checkbox', { name: 'Silk' }))
		expect(handleChange).not.toHaveBeenCalled()

		// Dragging a picture would otherwise swallow the click.
		const pictures = screen
			.getByRole('group', { name: 'Art styles' })
			.querySelectorAll('img')
		expect(pictures.length).toBeGreaterThan(0)
		for (const picture of pictures) {
			expect(picture).toHaveAttribute('draggable', 'false')
		}
	})

	it('scales daily art from dark to vivid', () => {
		const handleChange = vi.fn()
		render(
			<AppearanceSettingsSection
				handleChange={handleChange}
				hasSoftwareRenderer={true}
				input={{
					...createConfig(),
					seasonalBackground: SEASONAL_BACKGROUND_DAILY_ART,
				}}
			/>,
		)

		const slider = screen.getByRole('slider', { name: 'Colour mood' })
		expect(slider).toHaveValue('50')
		fireEvent.change(slider, { target: { value: '80' } })
		expect(handleChange).toHaveBeenLastCalledWith('dailyArtVividness', 80)
	})

	it('shows ready-made pictures that follow the colour mood', () => {
		const props = {
			handleChange: vi.fn(),
			hasSoftwareRenderer: false,
			input: {
				...createConfig(),
				seasonalBackground: SEASONAL_BACKGROUND_DAILY_ART,
			},
		}
		const { container, rerender } = render(
			<AppearanceSettingsSection {...props} />,
		)
		const getSilkPictures = () =>
			[...container.querySelectorAll('img')]
				.filter(({ src }) => src.includes('silk'))
				.map(({ src, style }) => [
					/silk-(\w+)/.exec(src)?.[1],
					style.opacity || '1',
				])

		expect(container.querySelector('canvas')).not.toBeInTheDocument()
		expect(getSilkPictures()).toEqual([['middle', '1']])

		for (const [dailyArtVividness, tinted] of [
			[25, ['dark', '0.75']],
			[100, ['vivid', '1']],
		] as const) {
			rerender(
				<AppearanceSettingsSection
					{...props}
					input={{ ...props.input, dailyArtVividness }}
				/>,
			)
			expect(getSilkPictures()).toEqual([['middle', '1'], tinted])
		}
	})

	it('chooses between daily art and the seasonal scene on seasonal dates', () => {
		const handleChange = vi.fn()
		render(
			<AppearanceSettingsSection
				handleChange={handleChange}
				hasSoftwareRenderer={true}
				input={{
					...createConfig(),
					seasonalBackground: SEASONAL_BACKGROUND_DAILY_ART,
				}}
			/>,
		)

		const seasonalDates = screen.getByLabelText('On seasonal dates')
		expect(seasonalDates).toHaveDisplayValue('Keep the daily art')
		fireEvent.change(seasonalDates, { target: { value: 'scene' } })
		expect(handleChange).toHaveBeenLastCalledWith(
			'shouldPreferSeasonalBackgrounds',
			true,
		)
	})

	it('keeps background controls available when seasonal events are disabled', () => {
		const handleChange = vi.fn()
		renderSettings({
			handleChange,
			input: {
				...createConfig(),
				seasonalBackground: SeasonalEventId.Holi,
				showSeasonalEvents: false,
			},
		})

		openSettings()
		openSettingsSection('Appearance')
		const backgroundStyle = screen.getByLabelText('Background style')

		expect(backgroundStyle).toHaveValue(SeasonalEventId.Holi)
		expect(backgroundStyle).toBeEnabled()
		expect(
			screen.getByLabelText('Switch to seasonal backgrounds'),
		).toBeEnabled()
		expect(
			screen.queryByRole('group', { name: 'Holi' }),
		).not.toBeInTheDocument()
		fireEvent.change(backgroundStyle, {
			target: { value: SeasonalEventId.ChristmasDay },
		})
		expect(handleChange).toHaveBeenCalledWith(
			'seasonalBackground',
			SeasonalEventId.ChristmasDay,
		)
	})

	it('explains unavailable fixed backgrounds in Appearance when hardware acceleration is disabled', () => {
		const props = {
			handleChange: vi.fn(),
			hasSoftwareRenderer: true,
			input: { ...createConfig(), showSeasonalEvents: false },
		}
		const { rerender } = render(<AppearanceSettingsSection {...props} />)

		expect(
			screen.queryByText(/using a software renderer/),
		).not.toBeInTheDocument()

		rerender(
			<AppearanceSettingsSection
				{...props}
				input={{ ...props.input, seasonalBackground: SeasonalEventId.Holi }}
			/>,
		)

		expect(screen.getByText(/using a software renderer/)).toBeInTheDocument()

		rerender(
			<AppearanceSettingsSection
				{...props}
				input={{ ...props.input, showSeasonalEvents: true }}
			/>,
		)

		expect(screen.getByText(/using a software renderer/)).toBeInTheDocument()
	})

	it('offers a connect button per configured provider in the integrations section', () => {
		const calendarConnection = createCalendarConnection({
			configuredProviders: [
				CalendarProvider.Google,
				CalendarProvider.Microsoft,
			],
		})

		renderSettings({ calendarConnection })

		openSettings()
		openSettingsSection('Calendar')

		expect(screen.getByText('Google Calendar')).toBeInTheDocument()
		expect(screen.getByText('Microsoft Outlook')).toBeInTheDocument()

		fireEvent.click(screen.getAllByRole('button', { name: 'Connect' })[0]!)

		expect(calendarConnection.connect).toHaveBeenCalledWith(
			CalendarProvider.Google,
		)
	})

	it('says Google Calendar only works in Chrome, and links to Firefox reviews, in Firefox', () => {
		vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
			'Mozilla/5.0 (Macintosh; rv:148.0) Gecko/20100101 Firefox/148.0',
		)
		renderSettings({
			calendarConnection: createCalendarConnection({
				configuredProviders: [CalendarProvider.Microsoft],
			}),
		})

		openSettings()
		openSettingsSection('Calendar')

		const google = within(
			screen.getByRole('region', { name: 'Google Calendar' }),
		)
		expect(
			google.getByText('Google Calendar now only works in Chrome.'),
		).toBeInTheDocument()
		expect(google.queryByRole('button')).not.toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'Back' }))
		openSettingsSection('About and language')

		expect(
			screen.getByRole('link', { name: /Leave a review/i }),
		).toHaveAttribute(
			'href',
			'https://addons.mozilla.org/firefox/addon/weather-please/reviews',
		)
	})

	it('lists connected accounts with per-account category and disconnect controls', () => {
		const calendarConnection = createCalendarConnection({
			accounts: [
				createCalendarAccount({
					accountId: 'personal-account',
					accountLabel: 'gus@gmail.com',
					provider: CalendarProvider.Google,
				}),
				createCalendarAccount({
					accountId: 'work-account',
					accountLabel: 'gus@work.example',
					category: CalendarAccountCategory.Work,
				}),
			],
			configuredProviders: [
				CalendarProvider.Google,
				CalendarProvider.Microsoft,
			],
		})

		renderSettings({ calendarConnection })

		openSettings()
		openSettingsSection('Calendar')

		expect(screen.getByText('gus@gmail.com')).toBeInTheDocument()
		expect(screen.getByText('gus@work.example')).toBeInTheDocument()
		expect(screen.getByText('Google Calendar')).toBeInTheDocument()
		expect(
			within(
				screen.getByRole('region', { name: 'Microsoft Outlook' }),
			).getByRole('button', { name: 'Add account' }),
		).toBeInTheDocument()
		expect(
			within(
				screen.getByRole('region', { name: 'Google Calendar' }),
			).queryByRole('button', { name: 'Add account' }),
		).not.toBeInTheDocument()
		expect(screen.getByLabelText('Show calendar events')).toBeInTheDocument()
		expect(
			within(screen.getByRole('region', { name: 'Google Calendar' })).getByText(
				'gus@gmail.com',
			),
		).toBeInTheDocument()

		fireEvent.change(
			within(
				screen.getByRole('article', { name: 'gus@gmail.com' }),
			).getByLabelText('Category'),
			{
				target: { value: CalendarAccountCategory.School },
			},
		)

		expect(calendarConnection.setAccountCategory).toHaveBeenCalledWith(
			'personal-account',
			CalendarAccountCategory.School,
		)

		fireEvent.click(
			within(
				screen.getByRole('article', { name: 'gus@work.example' }),
			).getByRole('button', { name: 'Disconnect' }),
		)

		expect(calendarConnection.disconnect).toHaveBeenCalledWith('work-account')
	})

	it('allows disconnecting an expired account when its provider is unavailable', () => {
		const calendarConnection = createCalendarConnection({
			accounts: [
				createCalendarAccount({
					isSessionExpired: true,
					provider: CalendarProvider.Google,
				}),
			],
		})

		renderSettings({ calendarConnection })
		openSettings()
		openSettingsSection('Calendar')

		expect(
			screen.queryByRole('button', { name: 'Reconnect' }),
		).not.toBeInTheDocument()
		fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }))
		expect(calendarConnection.disconnect).toHaveBeenCalledWith('account-1')
	})

	it('prompts to reconnect an account whose session expired', () => {
		const calendarConnection = createCalendarConnection({
			accounts: [
				createCalendarAccount({
					accountLabel: 'gus@gmail.com',
					isSessionExpired: true,
					provider: CalendarProvider.Google,
				}),
			],
			configuredProviders: [CalendarProvider.Google],
		})

		renderSettings({ calendarConnection })

		openSettings()
		openSettingsSection('Calendar')

		fireEvent.click(screen.getByRole('button', { name: 'Reconnect' }))

		expect(calendarConnection.connect).toHaveBeenCalledWith(
			CalendarProvider.Google,
		)
	})

	it('reports when settings opens', () => {
		const onOpen = vi.fn()

		renderSettings({ onOpen })

		expect(onOpen).not.toHaveBeenCalled()

		openSettings()

		expect(onOpen).toHaveBeenCalledOnce()
	})

	it('shows the CAMS explainer in a help popover', () => {
		renderSettings()

		openSettings()
		openSettingsSection('Weather')

		expect(
			screen.queryByText(/reported UV index is consistently lower/i),
		).not.toBeInTheDocument()

		fireEvent.click(
			screen.getByRole('button', {
				name: 'Why use Global Chemistry Models (CAMS)?',
			}),
		)

		expect(
			screen.getByText(/reported UV index is consistently lower/i),
		).toBeInTheDocument()
	})
})

const createCalendarAccount = (
	overrides: Partial<CalendarAccountSummary> = {},
): CalendarAccountSummary => ({
	accountId: 'account-1',
	accountLabel: 'gus@example.com',
	category: CalendarAccountCategory.Personal,
	isSessionExpired: false,
	provider: CalendarProvider.Microsoft,
	...overrides,
})

const createCalendarConnection = (
	overrides: Partial<CalendarConnection> = {},
): CalendarConnection => ({
	accounts: [],
	configuredProviders: [],
	connect: vi.fn(async () => {}),
	disconnect: vi.fn(),
	dismissGoogleReconnectNotice: vi.fn(),
	error: null,
	events: [],
	eventsStatus: AsyncStatus.Idle,
	isConnecting: false,
	isLoadingFirstEvents: false,
	retryEvents: vi.fn(),
	setAccountCategory: vi.fn(),
	shouldShowGoogleReconnectNotice: false,
	...overrides,
})

const createConfig = (): Config => ({
	...BOOLEAN_CONFIG_DEFAULTS,
	calendarDaysToShow: 7,
	dailyArtSelection: Object.values(DailyArtId),
	dailyArtVividness: 50,
	dashboardLayout: DashboardLayout.Tiles,
	daysToRetrieve: '3',
	hemisphereOverride: HEMISPHERE_OVERRIDE_NONE,
	identifier: TileIdentifier.Day,
	installed: 0,
	lang: 'en' as const,
	lat: '-31.9523',
	lon: '115.8613',
	seasonalBackground: SEASONAL_BACKGROUND_AUTOMATIC,
	seasonalEventOverride: SEASONAL_EVENT_OVERRIDE_NONE,
	shouldPreferSeasonalBackgrounds: false,
	temperatureUnit: TemperatureUnit.Celsius,
	unitSystem: UnitSystem.Metric,
})
