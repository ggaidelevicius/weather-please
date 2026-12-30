import { Trans } from '@lingui/react/macro'
import {
	IconCalendar,
	IconCloud,
	IconCode,
	IconInfoCircle,
	IconPalette,
	IconSettings,
	IconSparkles,
} from '@tabler/icons-react'
import { AnimatePresence } from 'framer-motion'
import { useState } from 'react'

import type { LocaleKey } from '../../../shared/lib/i18n'
import type {
	SettingsContentProps,
	SettingsProps,
	SettingsSectionDefinition,
	SettingsSectionId,
} from './settings-types'

import { locales } from '../../../shared/lib/i18n'
import { IconButton } from '../../../shared/ui/button'
import { GlassPanel } from '../../../shared/ui/glass-panel'
import { DailyPanelWarmUp } from '../../../shared/ui/panel-warm-up'
import { isLikelySoftwareRenderer } from '../../seasonal-events/core/utils'
import { AboutSettingsSection } from './sections/about-settings'
import { AppearanceSettingsSection } from './sections/appearance-settings'
import { DeveloperSettingsSection } from './sections/developer-settings'
import { IntegrationsSettingsSection } from './sections/integrations-settings'
import { SeasonalSettingsSection } from './sections/seasonal-settings'
import { WeatherSettingsSection } from './sections/weather-settings'
import { SettingsHome } from './settings-home'

export const SETTINGS_SECTIONS = [
	{
		icon: <IconPalette aria-hidden size={20} strokeWidth={1.75} />,
		id: 'appearance',
		title: <Trans>Appearance</Trans>,
	},
	{
		icon: <IconCloud aria-hidden size={20} strokeWidth={1.75} />,
		id: 'weather',
		title: <Trans>Weather</Trans>,
	},
	{
		icon: <IconSparkles aria-hidden size={20} strokeWidth={1.75} />,
		id: 'seasonal',
		title: <Trans>Seasonal events</Trans>,
	},
	{
		icon: <IconCalendar aria-hidden size={20} strokeWidth={1.75} />,
		id: 'integrations',
		title: <Trans>Calendar</Trans>,
	},
	{
		icon: <IconInfoCircle aria-hidden size={20} strokeWidth={1.75} />,
		id: 'about',
		title: <Trans>About and language</Trans>,
	},
	{
		icon: <IconCode aria-hidden size={20} strokeWidth={1.75} />,
		id: 'developer',
		title: <Trans>Developer</Trans>,
	},
] as const satisfies ReadonlyArray<SettingsSectionDefinition>

export const getVisibleSettingsSections = ({
	isDeveloperMode,
}: Readonly<{ isDeveloperMode: boolean }>) =>
	isDeveloperMode
		? SETTINGS_SECTIONS
		: SETTINGS_SECTIONS.filter((section) => section.id !== 'developer')

export const Settings = ({
	calendarConnection,
	handleChange,
	input,
	onOpen,
}: Readonly<SettingsProps>) => {
	const [activeSection, setActiveSection] = useState<null | SettingsSectionId>(
		null,
	)
	const [lastSection, setLastSection] = useState<null | SettingsSectionId>(null)
	const [isOpen, setIsOpen] = useState(false)
	const [hasSoftwareRenderer] = useState(isLikelySoftwareRenderer)
	const sections = getVisibleSettingsSections({
		isDeveloperMode: process.env.NODE_ENV === 'development',
	})

	const sectionProps: SettingsContentProps = {
		calendarConnection,
		handleChange,
		hasSoftwareRenderer,
		input,
		localeKeys: Object.keys(locales) as LocaleKey[],
	}

	// Not the first page itself, because that looks up the name of the location.
	// Appearance has the most to draw, which covers the other sections too.
	const warmUpPages = hasSoftwareRenderer
		? undefined
		: ([
				<Trans key="settings">Settings</Trans>,
				<AppearanceSettingsSection key="appearance" {...sectionProps} />,
			] as const)

	const handleBack = () => {
		setLastSection(activeSection)
		setActiveSection(null)
	}

	return (
		<>
			<IconButton
				className="fixed right-6 bottom-6 z-20 [html:has([data-glass-dialog])_&]:opacity-0"
				icon={IconSettings}
				onClick={() => {
					setActiveSection(null)
					setLastSection(null)
					setIsOpen(true)
					onOpen()
				}}
			>
				<Trans>Settings</Trans>
			</IconButton>
			{isOpen || !warmUpPages ? null : <DailyPanelWarmUp pages={warmUpPages} />}
			<AnimatePresence>
				{isOpen ? (
					<GlassPanel
						onBack={activeSection ? handleBack : undefined}
						onClose={() => setIsOpen(false)}
						pageId={activeSection ?? 'home'}
						title={
							sections.find(({ id }) => id === activeSection)?.title ?? (
								<Trans>Settings</Trans>
							)
						}
						warmUpPages={activeSection ? undefined : warmUpPages}
					>
						{activeSection ? (
							renderSection({ ...sectionProps, section: activeSection })
						) : (
							<SettingsHome
								calendarConnection={calendarConnection}
								focusedSection={lastSection}
								input={input}
								onSelect={setActiveSection}
								sections={sections}
							/>
						)}
					</GlassPanel>
				) : null}
			</AnimatePresence>
		</>
	)
}

const renderSection = ({
	section,
	...props
}: SettingsContentProps & { section: SettingsSectionId }) => {
	switch (section) {
		case 'about':
			return <AboutSettingsSection {...props} />
		case 'appearance':
			return <AppearanceSettingsSection {...props} />
		case 'developer':
			return <DeveloperSettingsSection {...props} />
		case 'integrations':
			return <IntegrationsSettingsSection {...props} />
		case 'seasonal':
			return <SeasonalSettingsSection {...props} />
		case 'weather':
			return <WeatherSettingsSection {...props} />
	}
}
