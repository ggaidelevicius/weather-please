import { useEffect, useState } from 'react'

import { followClock } from '../lib/follow-clock'
import { getCurrentTimestamp } from '../lib/time'

const MINUTE_MS = 60_000

// Changes as each minute begins, and catches up after the computer sleeps.
export const useCurrentMinute = (): number => {
	const [now, setNow] = useState(getCurrentTimestamp)

	useEffect(
		() =>
			followClock(() => {
				const next = getCurrentTimestamp()
				setNow((previous) =>
					getMinute(previous) === getMinute(next) ? previous : next,
				)
			}),
		[],
	)

	return now
}

const getMinute = (timestamp: number) => Math.floor(timestamp / MINUTE_MS)
