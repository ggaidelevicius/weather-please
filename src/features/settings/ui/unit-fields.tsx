import { Trans } from '@lingui/react/macro'

import type { SettingsContentProps } from './settings-types'

import { Segments } from '../../../shared/ui/input'
import { TemperatureUnit, UnitSystem } from '../model/unit-system'

export const UnitFields = ({
	handleChange,
	input,
}: Readonly<Pick<SettingsContentProps, 'handleChange' | 'input'>>) => (
	<>
		<Segments
			label={<Trans>Temperature</Trans>}
			onChange={(unit) => handleChange('temperatureUnit', unit)}
			options={[
				{ label: '°C', value: TemperatureUnit.Celsius },
				{ label: '°F', value: TemperatureUnit.Fahrenheit },
			]}
			value={input.temperatureUnit}
		/>
		<Segments
			label={<Trans>Other units</Trans>}
			onChange={(unitSystem) => handleChange('unitSystem', unitSystem)}
			options={[
				{ label: 'km/h, mm', value: UnitSystem.Metric },
				{ label: 'mph, in', value: UnitSystem.Imperial },
			]}
			value={input.unitSystem}
		/>
	</>
)
