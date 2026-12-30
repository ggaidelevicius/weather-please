import type { I18n, MessageDescriptor } from '@lingui/core'
import type { ReactNode } from 'react'

import { msg } from '@lingui/core/macro'
import { useLingui } from '@lingui/react'
import { Trans } from '@lingui/react/macro'
import { clsx } from 'clsx'

import { DashboardLayout } from '../../model/dashboard-layout'

export const DASHBOARD_LAYOUT_LABELS = {
	[DashboardLayout.Caption]: msg`Caption`,
	[DashboardLayout.Clock]: msg`Clock`,
	[DashboardLayout.Dock]: msg`Dock`,
	[DashboardLayout.SoftEdge]: msg`Soft edge`,
	[DashboardLayout.Tiles]: msg`Tiles`,
} as const satisfies Record<DashboardLayout, MessageDescriptor>

/** Every layout, each drawn small over the given background. */
export const LayoutPicker = ({
	background,
	onChange,
	value,
}: Readonly<{
	background: ReactNode
	onChange: (layout: DashboardLayout) => void
	value: DashboardLayout
}>) => {
	const { i18n } = useLingui()

	return (
		<fieldset>
			<legend className="sr-only">
				<Trans>Layout</Trans>
			</legend>
			<div className="grid grid-cols-3 gap-2.5">
				{getDashboardLayoutOptions(i18n).map(({ label, layout }) => (
					<label className="group cursor-pointer select-none" key={layout}>
						<input
							checked={layout === value}
							className="peer sr-only"
							name="dashboard-layout"
							onChange={() => onChange(layout)}
							type="radio"
							value={layout}
						/>
						<span
							className={clsx(
								'relative block aspect-8/5 overflow-hidden rounded-[9px] bg-linear-to-br from-[#2c3a63] to-[#141a30] outline-2 outline-offset-2 transition-[outline-color] peer-focus-visible:outline-white',
								layout === value
									? 'outline-white/90'
									: 'outline-transparent group-hover:outline-white/30',
							)}
						>
							{background}
							{LAYOUT_DRAWINGS[layout]}
						</span>
						<span
							className={clsx(
								'mt-1.5 block text-[13px] leading-4.5 transition-colors',
								layout === value ? 'text-white' : 'text-(--muted-text)',
							)}
						>
							{label}
						</span>
					</label>
				))}
			</div>
		</fieldset>
	)
}

/** In alphabetical order, whichever language they are shown in. */
const getDashboardLayoutOptions = (i18n: I18n) =>
	Object.values(DashboardLayout)
		.map((layout) => ({
			label: i18n._(DASHBOARD_LAYOUT_LABELS[layout]),
			layout,
		}))
		.toSorted((left, right) =>
			left.label.localeCompare(right.label, i18n.locale || undefined),
		)

const Drawing = ({
	children,
	className,
}: Readonly<{ children: ReactNode; className?: string }>) => (
	<span aria-hidden className={clsx('absolute inset-0', className)}>
		<svg className="size-full" viewBox="0 0 96 60">
			{children}
		</svg>
	</span>
)

const GLASS = {
	fill: 'rgb(30 31 36 / 0.52)',
	stroke: 'rgb(255 255 255 / 0.3)',
	strokeWidth: 0.5,
}

const TILE_FILL = 'rgb(30 31 36 / 0.85)'

const LAYOUT_DRAWINGS = {
	[DashboardLayout.Caption]: (
		<Drawing className="bg-radial-[at_0%_100%] from-black/85 from-30% to-transparent to-75%">
			<path d="M7 43h34v3H7zM7 49h24v3H7z" fill="#fff" />
		</Drawing>
	),
	[DashboardLayout.Clock]: (
		<Drawing>
			<rect {...GLASS} height="16" rx="4" width="42" x="27" y="22" />
			<path
				d="M32 28h12v4H32zM50 27h3v6h-3zM56 27h3v6h-3zM62 27h3v6h-3z"
				fill="#fff"
			/>
		</Drawing>
	),
	[DashboardLayout.Dock]: (
		<Drawing>
			<rect {...GLASS} height="8" rx="3" width="50" x="23" y="47" />
			<path
				d="M28 50h6v2h-6zM39 50h6v2h-6zM50 50h6v2h-6zM61 50h6v2h-6z"
				fill="#fff"
			/>
		</Drawing>
	),
	[DashboardLayout.SoftEdge]: (
		<Drawing className="bg-linear-to-r from-black/80 from-25% to-transparent to-60%">
			<path
				d="M7 7h14v3H7zM7 37h26v2H7zM7 42h26v2H7zM7 47h26v2H7zM7 52h26v2H7z"
				fill="#fff"
			/>
		</Drawing>
	),
	[DashboardLayout.Tiles]: (
		<Drawing>
			{[7, 24, 41, 58, 75].map((x) => (
				<g key={x}>
					<rect fill={TILE_FILL} height="16" rx="2.5" width="14" x={x} y="22" />
					<path d={`M${x + 3} 26h7v2h-7zM${x + 3} 31h4v2h-4z`} fill="#fff" />
				</g>
			))}
		</Drawing>
	),
} as const satisfies Record<DashboardLayout, ReactNode>
