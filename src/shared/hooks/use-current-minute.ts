import { useEffect, useState } from 'react'

import { getCurrentTimestamp } from '../lib/time'

const MINUTE_MS = 60_000

// Ticks as each minute begins, and catches up when a sleeping tab is reopened.
export const useCurrentMinute = (): number => {
	const [now, setNow] = useState(getCurrentTimestamp)

	useEffect(() => {
		let timeout: ReturnType<typeof setTimeout>

		const scheduleNextMinute = () => {
			timeout = setTimeout(
				handleTick,
				MINUTE_MS - (getCurrentTimestamp() % MINUTE_MS),
			)
		}
		const handleTick = () => {
			clearTimeout(timeout)
			setNow(getCurrentTimestamp())
			scheduleNextMinute()
		}

		scheduleNextMinute()
		document.addEventListener('visibilitychange', handleTick)

		return () => {
			clearTimeout(timeout)
			document.removeEventListener('visibilitychange', handleTick)
		}
	}, [])

	return now
}
