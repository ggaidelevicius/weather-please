import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'

import type { DailyArtId } from '../../../daily-art/model/daily-art'
import type { SettingsContentProps } from '../settings-types'

import { Select, Slider, Switch } from '../../../../shared/ui/input'
import { DAILY_ART_IDS } from '../../../daily-art/model/daily-art'
import { DailyArtPicker } from '../../../daily-art/ui/daily-art-picker'
import { UpcomingDailyArt } from '../../../daily-art/ui/upcoming-daily-art'
import {
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
} from '../../../seasonal-events/core/types'
import { SETTINGS_FIELD_LAYOUT, SettingsSubsection } from './section-layout'

type DailyArtSettingsProps = Readonly<
	Pick<
		SettingsContentProps,
		'handleChange' | 'hasSoftwareRenderer' | 'input'
	> & {
		/** The settings for what to show instead, while daily art is off. */
		children: ReactNode
	}
>

const SEASONAL_DATES_ART = 'art'
const SEASONAL_DATES_SCENE = 'scene'

export const DailyArtSettings = ({
	children,
	handleChange,
	hasSoftwareRenderer,
	input,
}: DailyArtSettingsProps) => {
	const isOn = input.seasonalBackground === SEASONAL_BACKGROUND_DAILY_ART
	const handleSwitch = (checked: boolean) => {
		// Seasonal scenes were already showing, so daily art should not hide them.
		if (checked && input.seasonalBackground === SEASONAL_BACKGROUND_AUTOMATIC) {
			handleChange('shouldPreferSeasonalBackgrounds', true)
		}
		handleChange(
			'seasonalBackground',
			checked ? SEASONAL_BACKGROUND_DAILY_ART : SEASONAL_BACKGROUND_AUTOMATIC,
		)
	}

	return (
		<SettingsSubsection
			bodyClassName="space-y-4"
			title={<Trans>Daily art</Trans>}
		>
			<Switch
				checked={isOn}
				label={<Trans>Show a new background every day</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				onChange={handleSwitch}
			/>
			{isOn ? (
				<DailyArtFields
					handleChange={handleChange}
					hasSoftwareRenderer={hasSoftwareRenderer}
					input={input}
				/>
			) : (
				<>
					{hasSoftwareRenderer ? null : (
						<UpcomingDailyArt locale={input.lang} settings={input} />
					)}
					{children}
				</>
			)}
		</SettingsSubsection>
	)
}

const DailyArtFields = ({
	handleChange,
	hasSoftwareRenderer,
	input,
}: Omit<DailyArtSettingsProps, 'children'>) => {
	const handleToggle = (id: DailyArtId) => {
		const selection = DAILY_ART_IDS.filter((other) =>
			other === id
				? !input.dailyArtSelection.includes(id)
				: input.dailyArtSelection.includes(other),
		)
		if (selection.length > 0) handleChange('dailyArtSelection', selection)
	}

	return (
		<>
			<Select
				label={<Trans>On seasonal dates</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				onChange={(e) =>
					handleChange(
						'shouldPreferSeasonalBackgrounds',
						e.target.value === SEASONAL_DATES_SCENE,
					)
				}
				options={[
					{
						label: <Trans>Show the seasonal scene</Trans>,
						value: SEASONAL_DATES_SCENE,
					},
					{
						label: <Trans>Keep the daily art</Trans>,
						value: SEASONAL_DATES_ART,
					},
				]}
				value={
					input.shouldPreferSeasonalBackgrounds
						? SEASONAL_DATES_SCENE
						: SEASONAL_DATES_ART
				}
			/>
			<Slider
				label={<Trans>Colour mood</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				max={100}
				maxLabel={<Trans>Vivid</Trans>}
				min={0}
				minLabel={<Trans>Muted</Trans>}
				onChange={(value) => handleChange('dailyArtVividness', value)}
				step={5}
				value={input.dailyArtVividness}
			/>
			<p className="text-sm text-dark-200 opacity-80">
				<Trans>
					Tick the styles you want to see. At least one always stays on.
				</Trans>
			</p>
			<DailyArtPicker
				chosenIds={input.dailyArtSelection}
				hasPreviews={!hasSoftwareRenderer}
				onToggle={handleToggle}
				vividness={input.dailyArtVividness}
			/>
		</>
	)
}
