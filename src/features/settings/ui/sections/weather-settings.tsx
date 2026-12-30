import { Trans } from '@lingui/react/macro'

import type { SettingsContentProps, SwitchDefinition } from '../settings-types'

import { HelpPopover } from '../../../../shared/ui/help-popover'
import { Input, Segments, Stepper, Switch } from '../../../../shared/ui/input'
import { TileIdentifier } from '../../model/tile-identifier'
import { UnitFields } from '../unit-fields'
import {
	SecurelyStored,
	SETTINGS_FIELD_LAYOUT,
	SettingsSectionLayout,
	SettingsSubsection,
} from './section-layout'

const MAXIMUM_DAYS = 9

export const ALERT_DETAIL_SWITCHES = [
	{ key: 'useCompactAlerts', label: <Trans>Compact weather alerts</Trans> },
	{ key: 'showUvAlerts', label: <Trans>Show extreme UV alerts</Trans> },
	{
		key: 'showPrecipitationAlerts',
		label: <Trans>Show high precipitation alerts</Trans>,
	},
	{ key: 'showWindAlerts', label: <Trans>Show strong wind alerts</Trans> },
	{
		key: 'showVisibilityAlerts',
		label: <Trans>Show low visibility alerts</Trans>,
	},
] as const satisfies ReadonlyArray<SwitchDefinition>

export const WeatherSettingsSection = ({
	handleChange,
	input,
}: Pick<SettingsContentProps, 'handleChange' | 'input'>) => (
	<SettingsSectionLayout>
		<SettingsSubsection
			headerAccessory={<SecurelyStored />}
			title={<Trans>Location</Trans>}
		>
			<Input
				label={<Trans>Latitude</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				onChange={(e) => {
					handleChange('lat', e.target.value)
				}}
				validation={/^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?)$/.test(input.lat)}
				value={input.lat}
			/>
			<Input
				label={<Trans>Longitude</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				onChange={(e) => {
					handleChange('lon', e.target.value)
				}}
				validation={/^[-+]?((1[0-7]\d(\.\d+)?)|(180(\.0+)?|((\d{1,2}(\.\d+)?))))$/.test(
					input.lon,
				)}
				value={input.lon}
			/>
			<Switch
				checked={input.periodicLocationUpdate}
				label={<Trans>Periodically update location automatically</Trans>}
				onChange={(checked) => handleChange('periodicLocationUpdate', checked)}
			/>
		</SettingsSubsection>
		<SettingsSubsection title={<Trans>Forecast</Trans>}>
			<Stepper
				decreaseLabel={<Trans>Fewer days</Trans>}
				increaseLabel={<Trans>More days</Trans>}
				label={<Trans>Number of days to forecast</Trans>}
				max={MAXIMUM_DAYS}
				min={1}
				onChange={(days) => handleChange('daysToRetrieve', String(days))}
				value={Number(input.daysToRetrieve)}
			/>
			<Segments
				label={<Trans>Identifier</Trans>}
				onChange={(identifier) => handleChange('identifier', identifier)}
				options={[
					{ label: <Trans>Day</Trans>, value: TileIdentifier.Day },
					{ label: <Trans>Date</Trans>, value: TileIdentifier.Date },
				]}
				value={input.identifier}
			/>
			<UnitFields handleChange={handleChange} input={input} />
		</SettingsSubsection>
		<SettingsSubsection title={<Trans>Data & alerts</Trans>}>
			<Switch
				checked={input.useAirQualityUvOverride}
				label={<Trans>Use Global Chemistry Models (CAMS)</Trans>}
				labelAccessory={
					<HelpPopover label="Why use Global Chemistry Models (CAMS)?">
						<Trans>
							Turn this on if Weather Please&apos;s reported UV index is
							consistently lower than local sources.
						</Trans>
					</HelpPopover>
				}
				onChange={(checked) => handleChange('useAirQualityUvOverride', checked)}
			/>
			<Switch
				checked={input.showAlerts}
				label={<Trans>Show weather alerts</Trans>}
				onChange={(checked) => handleChange('showAlerts', checked)}
			/>
			{input.showAlerts
				? ALERT_DETAIL_SWITCHES.map((switchDefinition) => (
						<Switch
							checked={input[switchDefinition.key]}
							key={switchDefinition.key}
							label={switchDefinition.label}
							onChange={(checked) =>
								handleChange(switchDefinition.key, checked)
							}
						/>
					))
				: null}
		</SettingsSubsection>
	</SettingsSectionLayout>
)
