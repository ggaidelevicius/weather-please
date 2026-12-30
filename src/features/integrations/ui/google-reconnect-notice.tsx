import { Trans } from '@lingui/react/macro'
import { IconCalendarRepeat } from '@tabler/icons-react'
import { useId } from 'react'

import type { CalendarConnection } from '../hooks/use-calendar-connection'

import { isFirefox } from '../../../shared/lib/browser'
import { CalendarConnectionError } from '../hooks/use-calendar-connection'
import { CalendarProvider } from '../model/calendar-provider'

export const GoogleReconnectNotice = ({
	calendarConnection,
}: Readonly<{ calendarConnection: CalendarConnection }>) => {
	const titleId = useId()
	const canReconnect = !isFirefox()
	const hasFailed =
		calendarConnection.error === CalendarConnectionError.AuthFailed

	const handleReconnect = () => {
		void calendarConnection.connect(CalendarProvider.Google)
	}

	return (
		<aside aria-labelledby={titleId} className="w-83 max-w-full">
			<div
				className="overflow-hidden rounded-xl border border-white/10 bg-dark-950/85 text-white shadow-sm backdrop-blur-xl"
				data-recedes
			>
				<div className="flex items-start gap-3 px-3 pt-3 pb-2">
					<span
						aria-hidden
						className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-300/12 text-blue-300"
					>
						<IconCalendarRepeat size={18} strokeWidth={1.75} />
					</span>
					<div className="min-w-0 flex-1">
						<h2 className="text-sm font-semibold" id={titleId}>
							<Trans>Google Calendar is disconnected</Trans>
						</h2>
						<p className="mt-0.5 text-xs/[17px] text-dark-200">
							{canReconnect ? (
								<Trans>
									We’ve moved Google sign-in to Chrome, which is more secure.
									Reconnect once to bring your events back.
								</Trans>
							) : (
								<Trans>Google Calendar now only works in Chrome.</Trans>
							)}
						</p>
						{hasFailed ? (
							<p className="mt-2 text-xs/[17px] text-red-200" role="alert">
								<Trans>We couldn’t reconnect your calendar.</Trans>
							</p>
						) : null}
					</div>
				</div>
				<div className="flex justify-end gap-1 border-t border-white/6 px-2 pt-1 pb-2">
					<button
						className="cursor-pointer rounded-md px-2.5 py-1.5 text-[13px] font-medium text-dark-100 select-none hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-500"
						onClick={calendarConnection.dismissGoogleReconnectNotice}
						type="button"
					>
						{canReconnect ? <Trans>Not now</Trans> : <Trans>Dismiss</Trans>}
					</button>
					{canReconnect ? (
						<button
							className="flex cursor-pointer items-center gap-2 rounded-md bg-dark-100/14 px-3 py-1.5 text-[13px] font-semibold text-white ring-1 ring-white/6 select-none hover:not-disabled:bg-dark-100/22 focus-visible:outline-2 focus-visible:outline-blue-500 active:not-disabled:bg-dark-100/30 disabled:cursor-wait"
							disabled={calendarConnection.isConnecting}
							onClick={handleReconnect}
							type="button"
						>
							{calendarConnection.isConnecting ? (
								<>
									<span
										aria-hidden
										className="size-3.5 animate-spin rounded-full border-2 border-white/85 border-b-transparent"
									/>
									<Trans>Connecting…</Trans>
								</>
							) : hasFailed ? (
								<Trans>Try again</Trans>
							) : (
								<Trans>Reconnect</Trans>
							)}
						</button>
					) : null}
				</div>
			</div>
		</aside>
	)
}
