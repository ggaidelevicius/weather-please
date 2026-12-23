import { Trans } from '@lingui/react/macro'

import type {
	HemisphereOverride,
	SeasonalEventOverride,
} from '../../../seasonal-events/core/types'
import type { SettingsContentProps } from '../settings-types'

import { Select, Switch } from '../../../../shared/ui/input'
import {
	Hemisphere,
	HEMISPHERE_OVERRIDE_NONE,
	SEASONAL_EVENT_OVERRIDE_NONE,
} from '../../../seasonal-events/core/types'
import { hasSouthernBackground } from '../../../seasonal-events/core/utils'
import {
	SEASONAL_EVENT_OPTION_LABELS,
	SEASONAL_EVENT_OPTIONS,
} from './seasonal-settings'
import {
	SETTINGS_FIELD_LAYOUT,
	SettingsSectionLayout,
	SettingsSubsection,
} from './section-layout'

export const getSeasonalEventOverrideOptions = () => [
	{
		label: <Trans>None</Trans>,
		value: SEASONAL_EVENT_OVERRIDE_NONE,
	},
	...SEASONAL_EVENT_OPTIONS.map((eventId) => ({
		label: SEASONAL_EVENT_OPTION_LABELS[eventId],
		value: eventId,
	})),
]

const HEMISPHERE_OVERRIDE_OPTIONS = [
	{ label: <Trans>From location</Trans>, value: HEMISPHERE_OVERRIDE_NONE },
	{ label: <Trans>Northern</Trans>, value: Hemisphere.Northern },
	{ label: <Trans>Southern</Trans>, value: Hemisphere.Southern },
]

export const DeveloperSettingsSection = ({
	handleChange,
	input,
}: Pick<SettingsContentProps, 'handleChange' | 'input'>) => (
	<SettingsSectionLayout>
		<SettingsSubsection
			bodyClassName="space-y-4"
			title={<Trans>Overrides</Trans>}
		>
			<Select
				label={<Trans>Seasonal event override</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				onChange={(e) => {
					handleChange(
						'seasonalEventOverride',
						e.target.value as SeasonalEventOverride,
					)
				}}
				options={getSeasonalEventOverrideOptions()}
				value={input.seasonalEventOverride}
			/>
			{hasSouthernBackground(input.seasonalEventOverride) ? (
				<Select
					label={<Trans>Hemisphere</Trans>}
					layout={SETTINGS_FIELD_LAYOUT}
					onChange={(e) => {
						handleChange(
							'hemisphereOverride',
							e.target.value as HemisphereOverride,
						)
					}}
					options={HEMISPHERE_OVERRIDE_OPTIONS}
					value={input.hemisphereOverride}
				/>
			) : null}
			<Switch
				checked={input.spoofCalendarEvents}
				label={<Trans>Spoof upcoming calendar events</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				onChange={(checked) => handleChange('spoofCalendarEvents', checked)}
			/>
		</SettingsSubsection>
	</SettingsSectionLayout>
)
