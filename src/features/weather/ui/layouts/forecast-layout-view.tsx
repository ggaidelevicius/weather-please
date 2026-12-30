import { useState } from 'react'

import type { Fade } from '../../../../shared/ui/layout-fade'
import type { ForecastLayoutProps } from './forecast-layout-types'

import { LAYOUT_FADE, VIEW_TRANSITION } from '../../../../shared/ui/layout-fade'
import { DashboardLayout } from '../../../settings/model/dashboard-layout'
import { CaptionForecast } from './caption-forecast'
import { ClockForecast } from './clock-forecast'
import { DockForecast } from './dock-forecast'
import { SoftEdgeForecast } from './soft-edge-forecast'

export const ForecastLayoutView = ({
	isVisible,
	layout,
	...props
}: Readonly<
	Omit<ForecastLayoutProps, 'fade'> & {
		isVisible: boolean
		layout: Exclude<DashboardLayout, DashboardLayout.Tiles>
	}
>) => {
	const [hasLeft, setHasLeft] = useState(!isVisible)
	if (!isVisible && !hasLeft) setHasLeft(true)
	const fade: Fade = {
		...LAYOUT_FADE,
		animate: { opacity: isVisible ? 1 : 0 },
		transition: hasLeft ? VIEW_TRANSITION : LAYOUT_FADE.transition,
	}
	const Layout = LAYOUT_COMPONENTS[layout]

	return <Layout {...props} fade={fade} />
}

const LAYOUT_COMPONENTS = {
	[DashboardLayout.Caption]: CaptionForecast,
	[DashboardLayout.Clock]: ClockForecast,
	[DashboardLayout.Dock]: DockForecast,
	[DashboardLayout.SoftEdge]: SoftEdgeForecast,
}
