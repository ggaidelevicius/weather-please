import { Trans } from '@lingui/react/macro'
import { IconAlertTriangle } from '@tabler/icons-react'

import type { SeasonalBackground } from '../../../seasonal-events/core/types'
import type { SettingsContentProps } from '../settings-types'

import { getCurrentDate } from '../../../../shared/lib/time'
import { Alert } from '../../../../shared/ui/alert'
import { AlertVariant } from '../../../../shared/ui/alert-variant'
import { Select, Switch } from '../../../../shared/ui/input'
import { getDailyArt, getDailyArtDay } from '../../../daily-art/model/daily-art'
import { DailyArtPicture } from '../../../daily-art/ui/daily-art-picture'
import {
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
} from '../../../seasonal-events/core/types'
import { DailyArtSettings } from './daily-art-settings'
import { LayoutPicker } from './layout-picker'
import {
	SEASONAL_EVENT_OPTION_LABELS,
	SEASONAL_EVENT_OPTIONS,
} from './seasonal-settings'
import {
	SETTINGS_FIELD_LAYOUT,
	SettingsNote,
	SettingsSectionLayout,
	SettingsSubsection,
} from './section-layout'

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

export const AppearanceSettingsSection = ({
	handleChange,
	hasSoftwareRenderer,
	input,
}: Pick<
	SettingsContentProps,
	'handleChange' | 'hasSoftwareRenderer' | 'input'
>) => (
	<SettingsSectionLayout>
		<SettingsSubsection title={<Trans>Layout</Trans>}>
			<LayoutPicker
				background={
					input.seasonalBackground === SEASONAL_BACKGROUND_DAILY_ART ? (
						<DailyArtPicture
							id={
								getDailyArt({
									dailyArtSelection: input.dailyArtSelection,
									day: getDailyArtDay(getCurrentDate()),
								}).id
							}
							vividness={input.dailyArtVividness}
						/>
					) : null
				}
				onChange={(layout) => handleChange('dashboardLayout', layout)}
				value={input.dashboardLayout}
			/>
			{hasSoftwareRenderer &&
			(input.showSeasonalEvents ||
				input.seasonalBackground !== SEASONAL_BACKGROUND_AUTOMATIC) ? (
				<Alert icon={IconAlertTriangle} variant={AlertVariant.InfoRed}>
					<Trans>
						Seasonal effects are disabled because your browser appears to be
						using a software renderer. Enable hardware acceleration to see these
						effects.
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
				<>
					<Switch
						checked={input.shouldPreferSeasonalBackgrounds}
						label={<Trans>Switch to seasonal backgrounds</Trans>}
						onChange={(checked) =>
							handleChange('shouldPreferSeasonalBackgrounds', checked)
						}
					/>
					<SettingsNote>
						<Trans>
							Use enabled seasonal backgrounds on their dates, then return to
							your chosen style. Turn this off to always use your chosen
							background.
						</Trans>
					</SettingsNote>
				</>
			) : null}
		</DailyArtSettings>
	</SettingsSectionLayout>
)
