import type { Data } from './types'

import { getDateTime } from '../../../shared/lib/time'

/** Until its weather arrives, only the date of a day is known. */
export type ForecastDay = Data[number] | PendingDay

export const hasWeather = (day: ForecastDay): day is Data[number] =>
	'max' in day

export const createPendingDays = ({
	count,
	now,
}: Readonly<{ count: number; now: number }>): PendingDay[] => {
	const today = getDateTime({ timestamp: now }).startOfDay()

	return Array.from({ length: count }, (_, index) => ({
		day: today.add({ days: index }).epochMilliseconds / 1000,
	}))
}

type PendingDay = Pick<Data[number], 'day'>
