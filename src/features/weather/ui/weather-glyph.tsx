import type { ReactNode } from 'react'

import { useId } from 'react'

import type { WeatherKind } from '../model/weather-kind'

import { getWeatherKind } from '../model/weather-kind'

export const WeatherGlyph = ({
	className,
	code,
}: Readonly<{ className?: string; code: number }>) => {
	const maskId = useId()

	return (
		<svg aria-hidden className={className} viewBox="0 0 48 48">
			{renderKind({ kind: getWeatherKind(code), maskId })}
		</svg>
	)
}

const CLOUD_PATH =
	'M13 36a8 8 0 0 1-1.2-15.9A11.5 11.5 0 0 1 34 17.6 9.3 9.3 0 0 1 33.5 36Z'
const RAISED = 'translate(1 -6)'

const CLOUD_COLOR = '#c6ccd7'
const DARK_CLOUD_COLOR = '#949eaf'
const FAR_CLOUD_COLOR = '#747e8f'
const RAIN_COLOR = '#8fafd3'
const SNOW_COLOR = '#cfdcec'
const SUN_COLOR = '#ebc386'

const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315]

const renderKind = ({
	kind,
	maskId,
}: Readonly<{ kind: WeatherKind; maskId: string }>): ReactNode => {
	switch (kind) {
		case 'clear':
			return <Sun radius={8.8} x={24} y={24} />
		case 'cloudy':
			return (
				<>
					<Cloud
						color={FAR_CLOUD_COLOR}
						transform="translate(15 2) scale(.78)"
					/>
					<Cloud transform="translate(-1 4)" />
				</>
			)
		case 'drizzle':
			return (
				<>
					<Cloud transform={RAISED} />
					<Rain path="M16 35l-.9 3.2M24 37l-.9 3.2M32 35l-.9 3.2" />
				</>
			)
		case 'fair':
			return (
				<SunBehindCloud
					cloudTransform="translate(16 17) scale(.7)"
					maskId={maskId}
				>
					<Sun radius={8.4} x={21} y={21} />
				</SunBehindCloud>
			)
		case 'fog':
			return (
				<>
					<Cloud transform="translate(1 -7)" />
					<path
						d="M11 35h27M15 40.5h19"
						stroke="#939dad"
						strokeLinecap="round"
						strokeWidth={2.2}
					/>
				</>
			)
		case 'partly-cloudy':
			return (
				<SunBehindCloud
					cloudTransform="translate(4 7) scale(.95)"
					maskId={maskId}
				>
					<Sun radius={7.2} x={31} y={16} />
				</SunBehindCloud>
			)
		case 'rain':
			return (
				<>
					<Cloud color={DARK_CLOUD_COLOR} transform={RAISED} />
					<Rain path="M14 35l-2.2 8M20.5 35l-2.2 8M27 35l-2.2 8M33.5 35l-2.2 8" />
				</>
			)
		case 'showers':
			return (
				<>
					<Cloud transform={RAISED} />
					<Rain path="M17 35l-1.7 6M24.5 35l-1.7 6M32 35l-1.7 6" />
				</>
			)
		case 'snow':
			return (
				<>
					<Cloud transform={RAISED} />
					<g fill={SNOW_COLOR}>
						<circle cx={15} cy={36} r={1.7} />
						<circle cx={24} cy={40.5} r={1.7} />
						<circle cx={33} cy={36} r={1.7} />
					</g>
				</>
			)
		case 'storm':
			return (
				<>
					<Cloud color={DARK_CLOUD_COLOR} transform={RAISED} />
					<path
						d="M26.5 27 18.5 37.5h5L21.5 46l9-11.5h-5.2L28.5 27Z"
						fill={SUN_COLOR}
						paintOrder="stroke"
						stroke="#25262b"
						strokeLinejoin="round"
						strokeWidth={1.6}
					/>
				</>
			)
	}
}

const Cloud = ({
	color = CLOUD_COLOR,
	transform,
}: Readonly<{ color?: string; transform: string }>) => (
	<path d={CLOUD_PATH} fill={color} transform={transform} />
)

const Rain = ({ path }: Readonly<{ path: string }>) => (
	<path d={path} stroke={RAIN_COLOR} strokeLinecap="round" strokeWidth={2} />
)

const Sun = ({
	radius,
	x,
	y,
}: Readonly<{ radius: number; x: number; y: number }>) => (
	<>
		<circle cx={x} cy={y} fill={SUN_COLOR} r={radius} />
		<g stroke={SUN_COLOR} strokeLinecap="round" strokeWidth={2.4}>
			{RAY_ANGLES.map((angle) => (
				<path
					d={`M${x} ${y - radius - 3.2}v-3`}
					key={angle}
					transform={`rotate(${angle} ${x} ${y})`}
				/>
			))}
		</g>
	</>
)

// The mask cuts a thin gap around the cloud, so the sun never touches it.
const SunBehindCloud = ({
	children,
	cloudTransform,
	maskId,
}: Readonly<{
	children: ReactNode
	cloudTransform: string
	maskId: string
}>) => (
	<>
		<mask
			height={72}
			id={maskId}
			maskUnits="userSpaceOnUse"
			width={72}
			x={-12}
			y={-12}
		>
			<path d="M-12-12h72v72h-72z" fill="#fff" />
			<path
				d={CLOUD_PATH}
				fill="#000"
				stroke="#000"
				strokeWidth={3.4}
				transform={cloudTransform}
			/>
		</mask>
		<g mask={`url(#${maskId})`}>{children}</g>
		<Cloud transform={cloudTransform} />
	</>
)
