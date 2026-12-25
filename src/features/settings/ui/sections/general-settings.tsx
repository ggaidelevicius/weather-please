import type { I18n, MessageDescriptor } from '@lingui/core'

import { msg } from '@lingui/core/macro'
import { useLingui } from '@lingui/react'
import { Trans } from '@lingui/react/macro'
import { IconAlertTriangle } from '@tabler/icons-react'

import type { SeasonalBackground } from '../../../seasonal-events/core/types'
import type { SettingsContentProps } from '../settings-types'

import { locales } from '../../../../shared/lib/i18n'
import { Alert } from '../../../../shared/ui/alert'
import { AlertVariant } from '../../../../shared/ui/alert-variant'
import { Select, Switch } from '../../../../shared/ui/input'
import { SEASONAL_BACKGROUND_AUTOMATIC } from '../../../seasonal-events/core/types'
import { DashboardLayout } from '../../model/dashboard-layout'
import { TemperatureUnit, UnitSystem } from '../../model/unit-system'
import { DailyArtSettings } from './daily-art-settings'
import {
	SEASONAL_EVENT_OPTION_LABELS,
	SEASONAL_EVENT_OPTIONS,
} from './seasonal-settings'
import {
	SETTINGS_FIELD_LAYOUT,
	SettingsSectionLayout,
	SettingsSubsection,
} from './section-layout'

export const getTemperatureUnitOptions = () => [
	{
		label: <Trans>Celsius (°C)</Trans>,
		value: TemperatureUnit.Celsius,
	},
	{
		label: <Trans>Fahrenheit (°F)</Trans>,
		value: TemperatureUnit.Fahrenheit,
	},
]

export const getUnitSystemOptions = () => [
	{
		label: <Trans>Metric (km/h, mm)</Trans>,
		value: UnitSystem.Metric,
	},
	{
		label: <Trans>Imperial (mph, in)</Trans>,
		value: UnitSystem.Imperial,
	},
]

const DASHBOARD_LAYOUT_LABELS = {
	[DashboardLayout.Caption]: msg`Caption`,
	[DashboardLayout.Clock]: msg`Clock`,
	[DashboardLayout.Dock]: msg`Dock`,
	[DashboardLayout.SoftEdge]: msg`Soft edge`,
	[DashboardLayout.Tiles]: msg`Tiles`,
} as const satisfies Record<DashboardLayout, MessageDescriptor>

/** In alphabetical order, whichever language they are shown in. */
const getDashboardLayoutOptions = (i18n: I18n) =>
	Object.values(DashboardLayout)
		.map((value) => ({ label: i18n._(DASHBOARD_LAYOUT_LABELS[value]), value }))
		.toSorted((left, right) =>
			left.label.localeCompare(right.label, i18n.locale || undefined),
		)

export const getSeasonalBackgroundOptions = () => [
	{
		label: <Trans>Automatic (seasonal)</Trans>,
		value: SEASONAL_BACKGROUND_AUTOMATIC,
	},
	...SEASONAL_EVENT_OPTIONS.toSorted().map((eventId) => ({
		label: SEASONAL_EVENT_OPTION_LABELS[eventId],
		value: eventId,
	})),
]

export const GeneralSettingsSection = ({
	handleChange,
	hasSoftwareRenderer,
	input,
	localeKeys,
}: Pick<
	SettingsContentProps,
	'handleChange' | 'hasSoftwareRenderer' | 'input' | 'localeKeys'
>) => {
	const { i18n } = useLingui()

	return (
		<SettingsSectionLayout>
			<SettingsSubsection
				bodyClassName="space-y-4"
				title={<Trans>Appearance</Trans>}
			>
				<Select
					label={<Trans>Layout</Trans>}
					layout={SETTINGS_FIELD_LAYOUT}
					onChange={(e) => {
						handleChange('dashboardLayout', e.target.value as DashboardLayout)
					}}
					options={getDashboardLayoutOptions(i18n)}
					value={input.dashboardLayout}
				/>
				{hasSoftwareRenderer &&
				(input.showSeasonalEvents ||
					input.seasonalBackground !== SEASONAL_BACKGROUND_AUTOMATIC) ? (
					<Alert icon={IconAlertTriangle} variant={AlertVariant.InfoRed}>
						<Trans>
							Seasonal effects are disabled because your browser appears to be
							using a software renderer. Enable hardware acceleration to see
							these effects.
						</Trans>
					</Alert>
				) : null}
			</SettingsSubsection>
			<DailyArtSettings
				handleChange={handleChange}
				hasSoftwareRenderer={hasSoftwareRenderer}
				input={input}
			>
				<Select
					label={<Trans>Background style</Trans>}
					layout={SETTINGS_FIELD_LAYOUT}
					onChange={(e) => {
						handleChange(
							'seasonalBackground',
							e.target.value as SeasonalBackground,
						)
					}}
					options={getSeasonalBackgroundOptions()}
					value={input.seasonalBackground}
				/>
				{input.seasonalBackground !== SEASONAL_BACKGROUND_AUTOMATIC ? (
					<div className="space-y-2">
						<Switch
							checked={input.shouldPreferSeasonalBackgrounds}
							label={<Trans>Switch to seasonal backgrounds</Trans>}
							layout={SETTINGS_FIELD_LAYOUT}
							onChange={(checked) =>
								handleChange('shouldPreferSeasonalBackgrounds', checked)
							}
						/>
						<p className="text-sm text-dark-200 opacity-80">
							<Trans>
								Use enabled seasonal backgrounds on their dates, then return to
								your chosen style. Turn this off to always use your chosen
								background.
							</Trans>
						</p>
					</div>
				) : null}
			</DailyArtSettings>
			<SettingsSubsection
				bodyClassName="space-y-4"
				title={<Trans>Locale</Trans>}
			>
				<Select
					label={<Trans>Language</Trans>}
					layout={SETTINGS_FIELD_LAYOUT}
					onChange={(e) => {
						handleChange('lang', e.target.value)
					}}
					options={localeKeys.map((key) => ({
						label: locales[key].label,
						value: key,
					}))}
					value={input.lang}
				/>
				<Select
					label={<Trans>Temperature</Trans>}
					layout={SETTINGS_FIELD_LAYOUT}
					onChange={(e) => {
						handleChange('temperatureUnit', e.target.value as TemperatureUnit)
					}}
					options={getTemperatureUnitOptions()}
					value={input.temperatureUnit}
				/>
				<Select
					label={<Trans>Other units</Trans>}
					layout={SETTINGS_FIELD_LAYOUT}
					onChange={(e) => {
						handleChange('unitSystem', e.target.value as UnitSystem)
					}}
					options={getUnitSystemOptions()}
					value={input.unitSystem}
				/>
			</SettingsSubsection>
		</SettingsSectionLayout>
	)
}
