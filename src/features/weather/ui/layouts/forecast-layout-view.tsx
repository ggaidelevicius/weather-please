import type { ForecastLayoutProps } from './forecast-layout-types'

import { DashboardLayout } from '../../../settings/model/dashboard-layout'
import { CaptionForecast } from './caption-forecast'
import { ClockForecast } from './clock-forecast'
import { DockForecast } from './dock-forecast'
import { SoftEdgeForecast } from './soft-edge-forecast'

export const ForecastLayoutView = ({
	layout,
	...props
}: Readonly<
	ForecastLayoutProps & {
		layout: Exclude<DashboardLayout, DashboardLayout.Tiles>
	}
>) => {
	const Layout = LAYOUT_COMPONENTS[layout]

	return <Layout {...props} />
}

const LAYOUT_COMPONENTS = {
	[DashboardLayout.Caption]: CaptionForecast,
	[DashboardLayout.Clock]: ClockForecast,
	[DashboardLayout.Dock]: DockForecast,
	[DashboardLayout.SoftEdge]: SoftEdgeForecast,
}
