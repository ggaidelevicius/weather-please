import type { ReactElement } from 'react'

import { Trans } from '@lingui/react/macro'

import { TemperatureUnit } from '../../settings/model/unit-system'

interface TemperatureDescriptionProps {
	temperature: number
	temperatureUnit: TemperatureUnit
}

export const getConditionLabel = (code: number): ReactElement =>
	DESCRIPTION_BY_CODE[code] ?? <Trans>unknown conditions</Trans>

// Full sentences for screen readers, where the visible forecast is abbreviated.
export const ConditionDescription = ({ code }: Readonly<{ code: number }>) => (
	<Trans>The expected type of weather is {getConditionLabel(code)}.</Trans>
)

export const MaximumTemperatureDescription = ({
	temperature,
	temperatureUnit,
}: Readonly<TemperatureDescriptionProps>) =>
	temperatureUnit === TemperatureUnit.Celsius ? (
		<Trans>
			The maximum temperature will be {Math.round(temperature)} degrees celsius.
		</Trans>
	) : (
		<Trans>
			The maximum temperature will be {Math.round((temperature * 9) / 5 + 32)}{' '}
			degrees fahrenheit.
		</Trans>
	)

export const MinimumTemperatureDescription = ({
	temperature,
	temperatureUnit,
}: Readonly<TemperatureDescriptionProps>) =>
	temperatureUnit === TemperatureUnit.Celsius ? (
		<Trans>
			The minimum temperature will be {Math.round(temperature)} degrees celsius.
		</Trans>
	) : (
		<Trans>
			The minimum temperature will be {Math.round((temperature * 9) / 5 + 32)}{' '}
			degrees fahrenheit.
		</Trans>
	)

const DESCRIPTION_BY_CODE: Record<number, ReactElement> = {
	0: <Trans>clear sky</Trans>,
	1: <Trans>mainly clear</Trans>,
	2: <Trans>partly cloudy</Trans>,
	3: <Trans>overcast</Trans>,
	45: <Trans>mainly clear</Trans>, // though this should be fog, fog appears way too often and is not at all accurate
	48: <Trans>depositing rime fog</Trans>,
	51: <Trans>light drizzle</Trans>,
	53: <Trans>moderate drizzle</Trans>,
	55: <Trans>dense drizzle</Trans>,
	56: <Trans>light freezing drizzle</Trans>,
	57: <Trans>dense freezing drizzle</Trans>,
	61: <Trans>slight rain</Trans>,
	63: <Trans>moderate rain</Trans>,
	65: <Trans>heavy rain</Trans>,
	66: <Trans>light freezing rain</Trans>,
	67: <Trans>heavy freezing rain</Trans>,
	71: <Trans>slight snowfall</Trans>,
	73: <Trans>moderate snowfall</Trans>,
	75: <Trans>heavy snowfall</Trans>,
	77: <Trans>snow grains</Trans>,
	80: <Trans>slight rain showers</Trans>,
	81: <Trans>moderate rain showers</Trans>,
	82: <Trans>violent rain showers</Trans>,
	85: <Trans>slight snow showers</Trans>,
	86: <Trans>heavy snow showers</Trans>,
	95: <Trans>thunderstorm</Trans>,
	96: <Trans>thunderstorm with slight hail</Trans>,
	99: <Trans>thunderstorm with heavy hail</Trans>,
}
