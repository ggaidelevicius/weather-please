import type { ReactNode } from 'react'

import { Button } from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import { IconShieldCheckFilled } from '@tabler/icons-react'

export const SETTINGS_FIELD_LAYOUT = 'split' as const

export const SettingsSubsection = ({
	children,
	headerAccessory,
	title,
}: Readonly<{
	children: ReactNode
	headerAccessory?: ReactNode
	title?: ReactNode
}>) => (
	<div className="space-y-2.5">
		{title ? (
			<div className="flex items-center justify-between gap-3">
				<h3 className="text-sm font-semibold text-white">{title}</h3>
				{headerAccessory}
			</div>
		) : null}
		{children}
	</div>
)

export const SettingsSectionLayout = ({
	children,
}: Readonly<{ children: ReactNode }>) => (
	<div className="space-y-7">{children}</div>
)

export const SettingsNote = ({
	children,
}: Readonly<{ children: ReactNode }>) => (
	<p className="text-[13px] leading-4.5 text-(--muted-text)">{children}</p>
)

export const SecurelyStored = () => (
	<span className="inline-flex shrink-0 items-center gap-1 text-xs text-(--muted-text)">
		<IconShieldCheckFilled aria-hidden size={13} />
		<Trans>Securely stored</Trans>
	</span>
)

export const SettingsButton = ({
	children,
	isDisabled = false,
	onClick,
}: Readonly<{
	children: ReactNode
	isDisabled?: boolean
	onClick: () => void
}>) => (
	<Button
		className="shrink-0 cursor-pointer rounded-[10px] bg-white/11 px-3 py-1.5 text-sm text-white transition-colors select-none hover:bg-white/17 focus-visible:outline-2 focus-visible:outline-white disabled:animate-pulse disabled:cursor-wait"
		disabled={isDisabled}
		onClick={onClick}
	>
		{children}
	</Button>
)
