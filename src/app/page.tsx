import { IconPlayerPlayFilled } from '@tabler/icons-react'
import Image from 'next/image'
import Link from 'next/link'

import videoThumbnail from '../features/landing/images/video.webp'
import { getCachedHeroForecast } from '../features/landing/model/cached-hero-forecast'
import { HERO_COPY } from '../features/landing/model/landing-copy'
import { createMarketingMetadata } from '../features/landing/model/metadata'
import { CHROME_STORE_URL } from '../features/landing/model/site'
import { ClosingCallToAction } from '../features/landing/ui/closing-call-to-action'
import { FeatureShowcase } from '../features/landing/ui/feature-showcase'
import { HeroNewTab } from '../features/landing/ui/hero-new-tab'
import {
	PictureLight,
	PictureLightGrain,
} from '../features/landing/ui/picture-light'
import {
	PRIMARY_PILL_LINK_CLASS_NAME,
	SECONDARY_PILL_LINK_CLASS_NAME,
} from '../features/landing/ui/pill-link'
import { WatchVideoButton } from '../features/landing/ui/watch-video-button'

export const metadata = createMarketingMetadata({
	description:
		'Weather Please is a free, open-source browser extension that shows your local weather forecast and upcoming calendar events on every new tab.',
	pathname: '/',
	title: 'Weather Please — weather and calendar in every new tab',
})

const HERO_LIGHT = { color: '62 78 118', strength: 0.24 }

const LandingPage = async () => {
	const { forecast, hourly } = await getCachedHeroForecast()

	return (
		<main className="relative isolate overflow-x-clip">
			<div className="relative">
				{/* Outside the section, which would cut it off at the line below. */}
				<PictureLight
					className="-bottom-74 left-1/2 h-278 w-456 -translate-x-1/2 max-lg:hidden"
					light={HERO_LIGHT}
				/>
				<section className="overflow-hidden pt-10 max-lg:pb-14">
					<div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
						<h1 className="flex flex-col gap-1 text-3xl font-medium tracking-tight text-balance">
							<span className="text-white">{HERO_COPY.headline[0]}</span>
							<span className="sr-only"> </span>
							<span className="text-white/75">{HERO_COPY.headline[1]}</span>
						</h1>
						<p className="mx-auto mt-5 max-w-110 text-[15px]/6.5 text-pretty text-dark-100">
							{HERO_COPY.description}
						</p>
						<div className="mt-6 flex flex-wrap items-center justify-center gap-2">
							<a
								className={PRIMARY_PILL_LINK_CLASS_NAME}
								href={CHROME_STORE_URL}
								rel="noopener noreferrer"
								target="_blank"
							>
								Add to Chrome
							</a>
							<Link className={SECONDARY_PILL_LINK_CLASS_NAME} href="/demo">
								Try the live demo
							</Link>
							<WatchVideoButton
								className={`${SECONDARY_PILL_LINK_CLASS_NAME} cursor-pointer gap-1.5 max-lg:hidden`}
							>
								<IconPlayerPlayFilled aria-hidden size={12} />
								Watch the video
							</WatchVideoButton>
						</div>
					</div>
					{/* Takes the place of the new tab below, which needs a wider screen. */}
					<div className="relative mx-auto mt-10 max-w-2xl px-4 sm:px-6 lg:hidden">
						<PictureLight
							className="-inset-x-[30%] -inset-y-[45%]"
							light={HERO_LIGHT}
						/>
						<WatchVideoButton className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
							<Image
								alt=""
								className="object-cover"
								fill
								quality={85}
								sizes="(min-width: 672px) 624px, 100vw"
								src={videoThumbnail}
							/>
							<span className="absolute inset-0 rounded-2xl ring-1 ring-white/10 ring-inset" />
							<span className="absolute inset-x-0 bottom-4 flex justify-center sm:bottom-6">
								<span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-dark-800 transition-colors group-hover:bg-zinc-200">
									<IconPlayerPlayFilled aria-hidden size={12} />
									Watch the video
								</span>
							</span>
						</WatchVideoButton>
					</div>
					<HeroNewTab forecast={forecast} />
				</section>
			</div>
			<section className="scroll-mt-24 border-t border-white/10" id="features">
				<FeatureShowcase hourly={hourly} />
			</section>
			<ClosingCallToAction />
			<PictureLightGrain />
		</main>
	)
}

export default LandingPage
