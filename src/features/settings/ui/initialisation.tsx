import type { Dispatch, RefObject, SetStateAction } from 'react'

import {
	Button,
	Description,
	Dialog,
	DialogPanel,
	DialogTitle,
} from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import { IconAlertTriangle, IconShieldCheckFilled } from '@tabler/icons-react'
import { clsx } from 'clsx'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Image from 'next/image'
import { useState } from 'react'

import type { LocaleKey } from '../../../shared/lib/i18n'
import type { Config } from '../model/config'

import Favicon from '../../../../public/favicon.png'
import { AsyncStatus } from '../../../shared/hooks/async-status'
import { getHttpErrorStatusCode } from '../../../shared/lib/http-error-status'
import { locales } from '../../../shared/lib/i18n'
import { Glass } from '../../../shared/ui/glass'
import { Select } from '../../../shared/ui/input'
import {
	getPanelMovement,
	SETUP_GLASS_FADE,
	SETUP_WORDS_FADE,
} from '../../../shared/ui/panel-motion'
import { SETTINGS_FIELD_LAYOUT } from './sections/section-layout'
import { UnitFields } from './unit-fields'

enum LocationErrorCode {
	PermissionDenied = 'permission_denied',
	PositionUnavailable = 'position_unavailable',
	Timeout = 'timeout',
}

interface InitialisationProps {
	/** The panel's glass, for the dashboard to take over. */
	glassRef: RefObject<HTMLDivElement | null>
	handleChange: (k: keyof Config, v: Config[keyof Config]) => void
	input: Config
	/** Runs once the panel has finished leaving. */
	onClosed: () => void
	pending: boolean
	setInput: Dispatch<SetStateAction<Config>>
}

type LocationError = {
	code: LocationErrorCode
	httpStatusCode: null | number
}

export const Initialisation = ({
	glassRef,
	handleChange,
	input,
	onClosed,
	pending,
	setInput,
}: Readonly<InitialisationProps>) => {
	const [locationStatus, setLocationStatus] = useState<AsyncStatus>(
		AsyncStatus.Idle,
	)
	const [locationError, setLocationError] = useState<LocationError | null>(null)
	const localeKeys = Object.keys(locales) as LocaleKey[]
	const shouldReduceMotion = useReducedMotion()
	const isLoading = locationStatus === AsyncStatus.Loading

	const handleClick = () => {
		setLocationStatus(AsyncStatus.Loading)
		setLocationError(null)
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				setInput((prev) => ({
					...prev,
					lat: pos.coords.latitude.toString(),
					lon: pos.coords.longitude.toString(),
				}))
				setLocationStatus(AsyncStatus.Success)
			},
			(err) => {
				setLocationStatus(AsyncStatus.Error)
				const httpStatusCode = getHttpErrorStatusCode(err.message)

				if (err.code === err.PERMISSION_DENIED) {
					setLocationError({
						code: LocationErrorCode.PermissionDenied,
						httpStatusCode,
					})
				} else if (err.code === err.POSITION_UNAVAILABLE) {
					setLocationError({
						code: LocationErrorCode.PositionUnavailable,
						httpStatusCode,
					})
				} else if (err.code === err.TIMEOUT) {
					setLocationError({
						code: LocationErrorCode.Timeout,
						httpStatusCode,
					})
				}
			},
		)
	}

	const getErrorInstructions = () => {
		const errorCode = locationError?.code
		const userAgent = navigator.userAgent.toLowerCase()
		const httpStatusCode = locationError?.httpStatusCode

		if (errorCode === LocationErrorCode.PermissionDenied) {
			if (/chrome|edg|firefox|safari/.test(userAgent)) {
				return (
					<Trans>
						<strong>Location access denied.</strong> Click the location icon in
						the address bar, and select &quot;always allow this to access your
						location&quot;. Then click the button below to try again.
					</Trans>
				)
			}
			return (
				<Trans>
					<strong>Location access denied.</strong> Check your browser&apos;s
					settings to allow this site to access your location, then try again.
				</Trans>
			)
		} else if (errorCode === LocationErrorCode.PositionUnavailable) {
			if (httpStatusCode) {
				return (
					<Trans>
						We couldn&apos;t reach the location service right now - this
						isn&apos;t an issue with your device. Please try again in a moment.
					</Trans>
				)
			}

			return (
				<Trans>
					Your location is currently unavailable. Please check that location
					services are enabled on your device and try again.
				</Trans>
			)
		} else if (errorCode === LocationErrorCode.Timeout) {
			if (httpStatusCode) {
				return (
					<Trans>
						The location request timed out - this looks like a service issue
						rather than a problem on your end. Please try again in a moment.
					</Trans>
				)
			}

			return (
				<Trans>
					The location request timed out. Please check your internet connection
					and try again.
				</Trans>
			)
		}
		return null
	}

	return (
		<AnimatePresence onExitComplete={onClosed}>
			{pending ? (
				<Dialog
					className="relative z-50"
					data-glass-dialog
					onClose={() => {}}
					open
					static
				>
					<div className="fixed inset-0 overflow-y-auto">
						<div className="flex min-h-full items-center justify-center p-4 sm:p-6">
							<motion.div
								{...getPanelMovement({
									shouldReduceMotion: Boolean(shouldReduceMotion),
								})}
								className="w-full max-w-92.5"
								exit={undefined}
							>
								<DialogPanel>
									<Glass
										className="relative rounded-[22px]"
										fade={SETUP_GLASS_FADE}
										ref={glassRef}
									>
										<motion.div
											{...SETUP_WORDS_FADE}
											className="relative p-6 sm:p-7"
										>
											<div className="flex items-center justify-center gap-3">
												<Image
													alt=""
													className="size-9 select-none"
													priority
													quality={100}
													src={Favicon}
												/>
												<DialogTitle
													as="h1"
													className="text-xl font-semibold tracking-[-0.015em] text-white"
												>
													Weather Please
												</DialogTitle>
											</div>
											<Description className="mt-4 text-center text-sm/5.5 text-balance text-white/82">
												<Trans>Set your language, units, and location</Trans>
											</Description>
											<div className="mt-6 space-y-2.5">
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
												<UnitFields handleChange={handleChange} input={input} />
											</div>
											{locationError && (
												<div
													className="mt-6 flex gap-2.5 rounded-[14px] bg-black/25 p-3.5 text-sm/5 text-white"
													role="alert"
												>
													<IconAlertTriangle
														aria-hidden
														className="mt-px shrink-0 text-red-300"
														size={18}
														strokeWidth={1.75}
													/>
													<p>{getErrorInstructions()}</p>
												</div>
											)}
											<Button
												className="relative mt-6 flex min-h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-white px-3 py-2 text-sm font-semibold text-dark-800 transition-colors select-none hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:bg-white/80"
												disabled={isLoading}
												onClick={handleClick}
											>
												<span className={clsx(isLoading && 'opacity-0')}>
													{locationError ? (
														<Trans>Try again</Trans>
													) : (
														<Trans>Set my location</Trans>
													)}
												</span>
												{isLoading ? (
													<span
														aria-hidden
														className="absolute size-4.5 animate-spin rounded-full border-2 border-dark-800 border-b-transparent"
													/>
												) : null}
											</Button>
											<p className="mt-4 text-center text-[13px] leading-4.5 text-balance text-(--muted-text)">
												<Trans>If your browser asks, choose Allow</Trans>
											</p>
										</motion.div>
										<motion.p
											{...SETUP_WORDS_FADE}
											className="relative border-t border-white/10 px-6 py-3.5 text-center text-xs text-balance text-(--muted-text)"
										>
											<IconShieldCheckFilled
												aria-hidden
												className="mr-1.5 inline-block align-[-2px]"
												size={13}
											/>
											<Trans>
												Your location is only stored on your device.
											</Trans>
										</motion.p>
									</Glass>
								</DialogPanel>
							</motion.div>
						</div>
					</div>
				</Dialog>
			) : null}
		</AnimatePresence>
	)
}
