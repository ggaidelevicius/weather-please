import type { ReactNode } from 'react'

import {
	IconAlertTriangle,
	IconBell,
	IconCalendarEvent,
	IconClock,
	IconInfoCircle,
	IconLayoutDashboard,
	IconLock,
	IconPalette,
	IconSparkles,
} from '@tabler/icons-react'
import { clsx } from 'clsx'
import Image from 'next/image'
import Link from 'next/link'

import type { HeroHourlyForecast } from '../model/hero-forecast'
import type { FeatureSceneId } from '../model/landing-copy'
import type { Light } from './picture-light'

import alertsBackground from '../images/alerts-background.webp'
import calendarPicture from '../images/calendar.webp'
import occasionsPicture from '../images/occasions.webp'
import { FEATURE_SCENE_COPY } from '../model/landing-copy'
import { ArtFrame } from './art-frame'
import { DailyArtVisual } from './daily-art-visual'
import { GoogleApiDisclosure } from './google-api-disclosure'
import { HourlyDetailVisual } from './hourly-detail-visual'
import { LayoutsVisual } from './layouts-visual'
import { PictureLight } from './picture-light'
import { PrivacyVisual } from './privacy-visual'

export const FeatureShowcase = ({
	hourly,
}: Readonly<{ hourly: HeroHourlyForecast }>) => (
	<div className="py-4 sm:py-8">
		{SCENES.map((scene, index) =>
			scene.id === 'occasions' ? (
				<OccasionsScene key={scene.id} scene={scene} />
			) : (
				<ShowcaseScene
					isFlipped={index % 2 === 1}
					key={scene.id}
					scene={scene}
					visual={scene.renderVisual?.({ hourly })}
				/>
			),
		)}
	</div>
)

type Scene = {
	description: string
	footnote?: ReactNode
	icon: typeof IconLock
	id: FeatureSceneId
	label: string
	light?: Light
	renderVisual?: (props: Readonly<{ hourly: HeroHourlyForecast }>) => ReactNode
	title: string
}

const ShowcaseScene = ({
	isFlipped,
	scene,
	visual,
}: Readonly<{
	isFlipped: boolean
	scene: Scene
	visual: ReactNode
}>) => (
	<section
		className={clsx(
			'mx-auto grid max-w-7xl items-center gap-7 px-4 py-12 sm:px-6 lg:gap-14 lg:px-8 lg:py-16',
			isFlipped
				? 'lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)]'
				: 'lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]',
		)}
	>
		<div className={clsx('relative z-10', isFlipped && 'lg:order-2')}>
			<SceneText scene={scene} />
		</div>
		<div className="relative min-w-0">
			{scene.light ? (
				<PictureLight
					className="-inset-x-[30%] -inset-y-[45%] lg:-inset-x-[42%] lg:-inset-y-[55%]"
					light={scene.light}
				/>
			) : null}
			<div className="flex min-h-0 items-center justify-center overflow-hidden">
				{visual}
			</div>
		</div>
	</section>
)

// The only scene that spans the page, because its picture is a whole wall of
// backgrounds.
const OccasionsScene = ({ scene }: Readonly<{ scene: Scene }>) => (
	<section className="relative isolate my-8 overflow-hidden lg:my-12">
		<Image
			alt=""
			className="absolute inset-0 -z-10 size-full mask-[linear-gradient(to_bottom,transparent,black_18%,black_40%,transparent_64%)] object-cover object-[42%_50%] brightness-130 lg:mask-[linear-gradient(to_bottom,transparent,black_18%,black_45%,rgb(0_0_0/0.25)_70%,transparent)]"
			quality={85}
			sizes="max(100vw, 72rem)"
			src={occasionsPicture}
		/>
		<div className="mx-auto max-w-7xl px-4 pt-72 pb-10 sm:px-6 lg:px-8 lg:pt-[max(30rem,38vw)]">
			<SceneText scene={scene} />
		</div>
	</section>
)

const SceneText = ({ scene }: Readonly<{ scene: Scene }>) => (
	<>
		<p className="mb-3.5 flex items-center gap-1.5 text-[13px] font-medium text-sky-300">
			<scene.icon aria-hidden className="shrink-0" size={15} />
			{scene.label}
		</p>
		<h3 className="text-2xl font-medium tracking-tight text-pretty text-white sm:text-3xl">
			{scene.title}
		</h3>
		<p className="mt-4 max-w-md text-pretty text-dark-100">
			{scene.description}
		</p>
		{scene.footnote ? (
			<p className="mt-6 max-w-md text-xs/5 text-pretty text-dark-300">
				{scene.footnote}
			</p>
		) : null}
	</>
)

const CalendarVisual = () => (
	<ArtFrame
		alt="A new tab with calendar events for today and tomorrow beside the forecast"
		className="aspect-8/5"
		picture={calendarPicture}
	/>
)

// Matches the app's alert pills, which sit in the top corner of the new tab.
const SAMPLE_ALERTS = [
	{
		icon: IconAlertTriangle,
		isWarning: true,
		text: 'Extreme UV starting in 2 hours',
	},
	{
		icon: IconInfoCircle,
		isWarning: false,
		text: '8mm of precipitation expected over the next hour',
	},
	{
		icon: IconInfoCircle,
		isWarning: false,
		text: 'Strong wind gusts for the next 3 hours',
	},
] as const

const AlertsVisual = () => (
	<ArtFrame className="aspect-8/5 p-3 sm:p-6" picture={alertsBackground}>
		<div aria-hidden className="flex max-w-full flex-col items-start gap-2">
			{SAMPLE_ALERTS.map((alert) => (
				<div
					className={clsx(
						'flex h-11 max-w-full items-center overflow-hidden rounded-md pr-4 text-sm font-medium text-white shadow-sm',
						alert.isWarning ? 'bg-red-500/95' : 'bg-blue-500/95',
					)}
					key={alert.text}
				>
					<span className="flex size-11 shrink-0 items-center justify-center">
						<alert.icon size={24} strokeWidth={1.5} />
					</span>
					<span className="truncate">{alert.text}</span>
				</div>
			))}
		</div>
	</ArtFrame>
)

// Each light is the cool colour of its picture, because the warm ones turn
// brown over the dark page.
const SCENE_PRESENTATION = {
	alerts: {
		icon: IconBell,
		light: { color: '36 72 128', strength: 0.31 },
		renderVisual: () => <AlertsVisual />,
	},
	art: {
		icon: IconPalette,
		light: { color: '74 52 138', strength: 0.31 },
		renderVisual: () => <DailyArtVisual />,
	},
	calendar: {
		icon: IconCalendarEvent,
		light: { color: '84 56 146', strength: 0.32 },
		renderVisual: () => <CalendarVisual />,
	},
	detail: {
		icon: IconClock,
		light: { color: '58 54 142', strength: 0.32 },
		renderVisual: ({ hourly }) => <HourlyDetailVisual hourly={hourly} />,
	},
	layouts: {
		icon: IconLayoutDashboard,
		light: { color: '12 92 92', strength: 0.33 },
		renderVisual: () => <LayoutsVisual />,
	},
	occasions: { icon: IconSparkles },
	privacy: { icon: IconLock, renderVisual: () => <PrivacyVisual /> },
} as const satisfies Record<
	FeatureSceneId,
	Pick<Scene, 'icon' | 'light' | 'renderVisual'>
>

const SCENES: readonly Scene[] = FEATURE_SCENE_COPY.map((copy) => ({
	...copy,
	...SCENE_PRESENTATION[copy.id],
	footnote:
		'hasGoogleApiDisclosure' in copy ? (
			<GoogleApiDisclosure internalLink={Link} />
		) : undefined,
}))
