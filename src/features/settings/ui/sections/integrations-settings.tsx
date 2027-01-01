import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'
import { IconAlertTriangle, IconInfoCircle } from '@tabler/icons-react'
import { clsx } from 'clsx'

import type {
	CalendarAccountSummary,
	CalendarConnection,
} from '../../../integrations/hooks/use-calendar-connection'
import type { SettingsContentProps } from '../settings-types'

import { isFirefox } from '../../../../shared/lib/browser'
import { Alert } from '../../../../shared/ui/alert'
import { AlertVariant } from '../../../../shared/ui/alert-variant'
import { Button } from '../../../../shared/ui/button'
import { Select, Stepper, Switch } from '../../../../shared/ui/input'
import { CalendarConnectionError } from '../../../integrations/hooks/use-calendar-connection'
import { MAXIMUM_CALENDAR_DAYS } from '../../../integrations/lib/calendar-window'
import {
	CALENDAR_ACCOUNT_CATEGORIES,
	CALENDAR_ACCOUNT_CATEGORY_STYLES,
	CalendarAccountCategory,
} from '../../../integrations/model/account-category'
import { CalendarProvider } from '../../../integrations/model/calendar-provider'
import {
	SecurelyStored,
	SETTINGS_FIELD_LAYOUT,
	SettingsButton,
	SettingsNote,
	SettingsSectionLayout,
	SettingsSubsection,
} from './section-layout'

export const CALENDAR_CONNECTION_ERROR_MESSAGES = {
	[CalendarConnectionError.AuthFailed]: (
		<Trans>
			We couldn&apos;t connect your calendar account. Please try again.
		</Trans>
	),
	[CalendarConnectionError.EventsFailed]: (
		<Trans>
			Some calendar events couldn&apos;t be loaded. Please try again in a
			moment.
		</Trans>
	),
} as const satisfies Record<CalendarConnectionError, ReactNode>

// Brand names are intentionally untranslated.
export const CALENDAR_PROVIDER_LABELS = {
	[CalendarProvider.Google]: 'Google Calendar',
	[CalendarProvider.Microsoft]: 'Microsoft Outlook',
} as const satisfies Record<CalendarProvider, string>

export const CALENDAR_ACCOUNT_CATEGORY_LABELS = {
	[CalendarAccountCategory.Family]: <Trans>Family</Trans>,
	[CalendarAccountCategory.Finance]: <Trans>Finance</Trans>,
	[CalendarAccountCategory.Freelance]: <Trans>Freelance</Trans>,
	[CalendarAccountCategory.Personal]: <Trans>Personal</Trans>,
	[CalendarAccountCategory.School]: <Trans>School</Trans>,
	[CalendarAccountCategory.Work]: <Trans>Work</Trans>,
} as const satisfies Record<CalendarAccountCategory, ReactNode>

export const getCalendarAccountCategoryOptions = () =>
	CALENDAR_ACCOUNT_CATEGORIES.map((category) => ({
		label: CALENDAR_ACCOUNT_CATEGORY_LABELS[category],
		value: category,
	}))

export const getVisibleCalendarProviders = ({
	accounts,
	configuredProviders,
}: Pick<CalendarConnection, 'accounts' | 'configuredProviders'>) => [
	...new Set([
		...(isFirefox() ? [CalendarProvider.Google] : []),
		...configuredProviders,
		...accounts.map((account) => account.provider),
	]),
]

export const CalendarAccountRow = ({
	account,
	calendarConnection,
}: Readonly<{
	account: CalendarAccountSummary
	calendarConnection: CalendarConnection
}>) => (
	<article
		aria-labelledby={`calendar-account-${account.accountId}`}
		className="border-t border-white/7 px-3.5 py-3"
	>
		<div className="space-y-3">
			<div className="flex items-center justify-between gap-3">
				<div className="flex min-w-0 items-center gap-2.5">
					<span
						aria-hidden
						className={clsx(
							'size-2 shrink-0 rounded-full',
							CALENDAR_ACCOUNT_CATEGORY_STYLES[account.category].dotClassName,
						)}
					/>
					<p
						className="truncate text-sm text-white"
						id={`calendar-account-${account.accountId}`}
					>
						{account.accountLabel ?? <Trans>Connected account</Trans>}
					</p>
				</div>
				<SettingsButton
					onClick={() => calendarConnection.disconnect(account.accountId)}
				>
					<Trans>Disconnect</Trans>
				</SettingsButton>
			</div>
			<div>
				<Select
					label={<Trans>Category</Trans>}
					layout={SETTINGS_FIELD_LAYOUT}
					onChange={(e) => {
						calendarConnection.setAccountCategory(
							account.accountId,
							e.target.value as CalendarAccountCategory,
						)
					}}
					options={getCalendarAccountCategoryOptions()}
					value={account.category}
				/>
			</div>
		</div>
		{account.isSessionExpired &&
		calendarConnection.configuredProviders.includes(account.provider) ? (
			<div className="mt-3">
				<Alert icon={IconAlertTriangle} variant={AlertVariant.InfoRed}>
					<div className="flex items-center justify-between gap-3">
						<span>
							<Trans>
								This account&apos;s sign-in expired. Please reconnect it.
							</Trans>
						</span>
						<Button
							className="ml-auto"
							disabled={calendarConnection.isConnecting}
							onClick={() => {
								void calendarConnection.connect(account.provider)
							}}
						>
							<Trans>Reconnect</Trans>
						</Button>
					</div>
				</Alert>
			</div>
		) : null}
	</article>
)

export const CalendarProviderSection = ({
	accounts,
	calendarConnection,
	provider,
}: Readonly<{
	accounts: CalendarAccountSummary[]
	calendarConnection: CalendarConnection
	provider: CalendarProvider
}>) => {
	const canAddAccount =
		calendarConnection.configuredProviders.includes(provider) &&
		(provider !== CalendarProvider.Google || accounts.length === 0)

	return (
		<section
			aria-label={CALENDAR_PROVIDER_LABELS[provider]}
			className="overflow-hidden rounded-xl bg-white/4 ring-1 ring-white/7 ring-inset"
		>
			<div className="flex items-center justify-between gap-3 px-3.5 py-3">
				<h4 className="text-sm font-medium text-white">
					{CALENDAR_PROVIDER_LABELS[provider]}
				</h4>
				{canAddAccount ? (
					<SettingsButton
						isDisabled={calendarConnection.isConnecting}
						onClick={() => {
							void calendarConnection.connect(provider)
						}}
					>
						{accounts.length > 0 ? (
							<Trans>Add account</Trans>
						) : (
							<Trans>Connect</Trans>
						)}
					</SettingsButton>
				) : null}
			</div>
			{provider === CalendarProvider.Google && isFirefox() ? (
				<p className="border-t border-white/7 px-3.5 py-3 text-sm text-white/82">
					<Trans>Google Calendar now only works in Chrome.</Trans>
				</p>
			) : null}
			{accounts.map((account) => (
				<CalendarAccountRow
					account={account}
					calendarConnection={calendarConnection}
					key={account.accountId}
				/>
			))}
		</section>
	)
}

export const IntegrationsSettingsSection = ({
	calendarConnection,
	handleChange,
	input,
}: Pick<
	SettingsContentProps,
	'calendarConnection' | 'handleChange' | 'input'
>) => {
	const providers = getVisibleCalendarProviders(calendarConnection)

	return (
		<SettingsSectionLayout>
			<SettingsSubsection>
				<SettingsNote>
					<Trans>
						See upcoming calendar events alongside your forecast. Weather Please
						connects directly to your calendar provider, and your events never
						pass through our servers.
					</Trans>
				</SettingsNote>
				<SecurelyStored />
				{providers.length === 0 ? (
					<Alert icon={IconInfoCircle} variant={AlertVariant.LightBlue}>
						<Trans>
							Calendar connections aren&apos;t available in this build.
						</Trans>
					</Alert>
				) : (
					<>
						<div className="space-y-3 pt-1">
							{providers.map((provider) => (
								<CalendarProviderSection
									accounts={calendarConnection.accounts.filter(
										(account) => account.provider === provider,
									)}
									calendarConnection={calendarConnection}
									key={provider}
									provider={provider}
								/>
							))}
						</div>
						{calendarConnection.accounts.length > 0 ? (
							<>
								<Switch
									checked={input.showCalendarEvents}
									label={<Trans>Show calendar events</Trans>}
									onChange={(checked) =>
										handleChange('showCalendarEvents', checked)
									}
								/>
								{input.showCalendarEvents ? (
									<Stepper
										decreaseLabel={<Trans>Fewer days</Trans>}
										increaseLabel={<Trans>More days</Trans>}
										label={<Trans>Number of days to show</Trans>}
										max={MAXIMUM_CALENDAR_DAYS}
										min={1}
										onChange={(days) =>
											handleChange('calendarDaysToShow', days)
										}
										value={input.calendarDaysToShow}
									/>
								) : null}
							</>
						) : null}
					</>
				)}
				{calendarConnection.error ? (
					<Alert icon={IconAlertTriangle} variant={AlertVariant.InfoRed}>
						{CALENDAR_CONNECTION_ERROR_MESSAGES[calendarConnection.error]}
					</Alert>
				) : null}
			</SettingsSubsection>
		</SettingsSectionLayout>
	)
}
