import type { Icon } from '@tabler/icons-react'
import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'
import {
	IconBug,
	IconChevronRight,
	IconLock,
	IconStar,
	IconUser,
} from '@tabler/icons-react'

import type { SettingsContentProps } from '../settings-types'

import { isFirefox } from '../../../../shared/lib/browser'
import { locales } from '../../../../shared/lib/i18n'
import { Select } from '../../../../shared/ui/input'
import {
	CHROME_STORE_URL,
	FIREFOX_STORE_URL,
} from '../../../landing/model/site'
import {
	SETTINGS_FIELD_LAYOUT,
	SettingsNote,
	SettingsSectionLayout,
	SettingsSubsection,
} from './section-layout'

export const ATTRIBUTION_LINKS = [
	{
		href: 'https://open-meteo.com/',
		label: <Trans>Weather data by Open-Meteo</Trans>,
	},
	{
		href: 'https://www.openstreetmap.org/copyright',
		label: <Trans>Reverse geocoding by OpenStreetMap contributors</Trans>,
	},
] as const satisfies ReadonlyArray<{ href: string; label: ReactNode }>

export const AboutSettingsSection = ({
	handleChange,
	input,
	localeKeys,
}: Pick<SettingsContentProps, 'handleChange' | 'input' | 'localeKeys'>) => (
	<SettingsSectionLayout>
		<SettingsSubsection>
			<Select
				label={<Trans>Language</Trans>}
				layout={SETTINGS_FIELD_LAYOUT}
				onChange={(e) => {
					handleChange('lang', e.target.value)
				}}
				options={localeKeys.map((key) => ({
					label: locales[key].label,
					value: key,
				}))}
				value={input.lang}
			/>
			<div className="space-y-1">
				<SettingsLink
					href={`${isFirefox() ? FIREFOX_STORE_URL : CHROME_STORE_URL}/reviews`}
					icon={IconStar}
				>
					<Trans>Leave a review</Trans>
				</SettingsLink>
				<SettingsLink
					href={`https://weather-please.app/bug?locale=${input.lang}`}
					icon={IconBug}
				>
					<Trans>Report a bug</Trans>
				</SettingsLink>
				<SettingsLink href={locales[input.lang].privacy} icon={IconLock}>
					<Trans>Privacy policy</Trans>
				</SettingsLink>
				<SettingsLink
					href="https://ggaidelevicius.com/?utm_source=weather_please"
					icon={IconUser}
				>
					ggaidelevicius.com
				</SettingsLink>
			</div>
		</SettingsSubsection>
		<SettingsSubsection title={<Trans>Attributions</Trans>}>
			<SettingsNote>
				<Trans>
					Weather Please uses the following third-party data sources and
					location services.
				</Trans>
			</SettingsNote>
			<ul className="space-y-1.5">
				{ATTRIBUTION_LINKS.map((link) => (
					<li key={link.href}>
						<a
							className="rounded-sm text-[13px] text-white/82 underline decoration-white/30 underline-offset-3 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
							href={link.href}
							rel="noopener noreferrer"
							target="_blank"
						>
							{link.label}
						</a>
					</li>
				))}
			</ul>
		</SettingsSubsection>
	</SettingsSectionLayout>
)

const SettingsLink = ({
	children,
	href,
	icon: LinkIcon,
}: Readonly<{ children: ReactNode; href: string; icon: Icon }>) => (
	<a
		className="flex min-h-9 items-center gap-3 rounded-lg text-sm text-white/82 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white"
		href={href}
		rel="noopener noreferrer"
		target="_blank"
	>
		<LinkIcon
			aria-hidden
			className="shrink-0 text-(--muted-text)"
			size={18}
			strokeWidth={1.75}
		/>
		<span className="flex-1">{children}</span>
		<IconChevronRight
			aria-hidden
			className="shrink-0 text-white/40"
			size={16}
		/>
	</a>
)
