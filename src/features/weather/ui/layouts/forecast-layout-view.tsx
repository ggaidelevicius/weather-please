import { useState } from 'react'

import type { Fade } from '../../../../shared/ui/layout-fade'
import type { ForecastLayoutProps } from './forecast-layout-types'

import { LAYOUT_FADE, VIEW_TRANSITION } from '../../../../shared/ui/layout-fade'
import { SETUP_EXIT_DURATION } from '../../../../shared/ui/panel-motion'
import { DashboardLayout } from '../../../settings/model/dashboard-layout'
import { CaptionForecast } from './caption-forecast'
import { ClockForecast } from './clock-forecast'
import { DockForecast } from './dock-forecast'
import { SoftEdgeForecast } from './soft-edge-forecast'

/** Glass layouts can grow out of another panel's glass. */
export const isGlassLayout = (layout: DashboardLayout): boolean =>
	layout === DashboardLayout.Clock || layout === DashboardLayout.Dock

export const ForecastLayoutView = ({
	glassOriginRef,
	isVisible,
	layout,
	...props
}: Readonly<
	Omit<ForecastLayoutProps, 'fade'> & {
		isVisible: boolean
		layout: Exclude<DashboardLayout, DashboardLayout.Tiles>
	}
>) => {
	// Setup's glass only matters when the layout first appears.
	const [originRef] = useState(glassOriginRef)
	const [hasLeft, setHasLeft] = useState(!isVisible)
	if (!isVisible && !hasLeft) setHasLeft(true)
	const arrival: Fade = originRef ? ARRIVAL_AFTER_SETUP : LAYOUT_FADE
	const fade: Fade = hasLeft
		? {
				...LAYOUT_FADE,
				animate: { opacity: isVisible ? 1 : 0 },
				transition: VIEW_TRANSITION,
			}
		: arrival
	const Layout = LAYOUT_COMPONENTS[layout]

	return <Layout {...props} fade={fade} glassOriginRef={originRef} />
}

const ARRIVAL_AFTER_SETUP = {
	...LAYOUT_FADE,
	animate: {
		filter: 'blur(0px)',
		opacity: 1,
		transitionEnd: { filter: 'none' },
	},
	initial: { filter: 'blur(6px)', opacity: 0 },
	transition: { ...LAYOUT_FADE.transition, delay: SETUP_EXIT_DURATION },
} as const satisfies Fade

const LAYOUT_COMPONENTS = {
	[DashboardLayout.Caption]: CaptionForecast,
	[DashboardLayout.Clock]: ClockForecast,
	[DashboardLayout.Dock]: DockForecast,
	[DashboardLayout.SoftEdge]: SoftEdgeForecast,
}
