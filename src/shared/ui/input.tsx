import type {
	ChangeEventHandler,
	ComponentPropsWithoutRef,
	ReactNode,
} from 'react'

import {
	Description,
	Field,
	Input as HeadlessInput,
	Select as HeadlessSelect,
	Switch as HeadlessSwitch,
	Textarea as HeadlessTextarea,
	Label,
	Radio,
	RadioGroup,
} from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import { IconChevronDown, IconMinus, IconPlus } from '@tabler/icons-react'
import { clsx } from 'clsx'
import { useId } from 'react'

type FieldLayout = 'split' | 'stacked'

type FieldLayoutProps = {
	layout?: FieldLayout
}

const getFieldClassName = (layout: FieldLayout = 'stacked') =>
	layout === 'split'
		? 'grid min-h-8 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3'
		: undefined

const getLabelClassName = ({
	layout = 'stacked',
}: Readonly<{
	layout?: FieldLayout
}>) =>
	clsx(
		'block text-sm',
		layout === 'split' ? 'font-normal text-white/82' : 'font-medium text-white',
	)

interface SelectProps {
	label: ReactNode
	onChange: ChangeEventHandler<HTMLSelectElement>
	options: { label: ReactNode; value: string }[]
	value: string
}

export const Select = ({
	label,
	layout,
	onChange,
	options,
	value,
}: Readonly<
	FieldLayoutProps &
		Omit<ComponentPropsWithoutRef<'select'>, 'onChange' | 'value'> &
		SelectProps
>) => (
	<Field className={getFieldClassName(layout)}>
		<Label className={getLabelClassName({ layout })}>{label}</Label>
		<div>
			<div className={clsx('relative', layout !== 'split' && 'mt-1.5')}>
				<HeadlessSelect
					className={clsx(
						'block appearance-none text-base select-none sm:text-sm',
						layout === 'split'
							? 'max-w-48 truncate rounded-[10px] bg-white/8 py-1.5 pr-8 pl-3 text-white transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-white'
							: 'w-full rounded-lg bg-dark-700/90 px-3 py-2 pr-9 text-dark-100 outline-1 -outline-offset-1 outline-dark-400 placeholder:text-dark-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500',
					)}
					onChange={onChange}
					value={value}
				>
					{options.map((option) => (
						// Firefox and Windows draw the list in the colours of its options.
						<option
							className="bg-dark-800 text-white"
							key={option.value}
							value={option.value}
						>
							{option.label}
						</option>
					))}
				</HeadlessSelect>
				<IconChevronDown
					aria-hidden="true"
					className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 stroke-white/60"
				/>
			</div>
		</div>
	</Field>
)

interface BaseInputProps {
	label: ReactNode
	layout?: FieldLayout
	required?: boolean
	validation?: boolean
}

interface ControlledInputProps extends BaseInputProps {
	name?: undefined
	onChange: ChangeEventHandler<HTMLInputElement>
	type?: undefined
	value: string
}

interface UncontrolledInputProps extends BaseInputProps {
	name: string
	onChange?: undefined
	type?: 'email'
	value?: undefined
}

export const Input = ({
	label,
	layout,
	name,
	onChange,
	required,
	type,
	validation,
	value,
}: Readonly<ControlledInputProps | UncontrolledInputProps>) => {
	return (
		<Field className={getFieldClassName(layout)}>
			<Label className={getLabelClassName({ layout })}>{label}</Label>
			<div className={layout === 'split' ? 'w-36' : undefined}>
				<HeadlessInput
					className={clsx(
						'block w-full appearance-none px-3 text-base select-none data-invalid:outline-red-500 sm:text-sm',
						layout === 'split'
							? 'rounded-[10px] bg-white/8 py-1.5 text-right text-white tabular-nums outline-white transition-colors hover:bg-white/12 focus:outline-2 data-invalid:outline-2'
							: 'mt-3 rounded-lg bg-dark-700/90 py-2 text-dark-100 outline-1 -outline-offset-1 outline-dark-400 placeholder:text-dark-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500',
					)}
					invalid={validation === false}
					name={name}
					onChange={onChange}
					required={required}
					type={type}
					value={value}
				/>
				{validation === false && (
					<Description className="mt-2 text-sm text-red-400">
						<Trans>
							Invalid value. Settings will not save until this is valid.
						</Trans>
					</Description>
				)}
			</div>
		</Field>
	)
}

interface BaseTextareaProps {
	label: ReactNode
	validation?: boolean
}

interface ControlledTextareaProps extends BaseTextareaProps {
	name?: undefined
	onChange: ChangeEventHandler<HTMLTextAreaElement>
	required: undefined
	value: string
}

interface UncontrolledTextareaProps extends BaseTextareaProps {
	name: string
	onChange?: undefined
	required?: boolean
	value?: undefined
}

export const Textarea = ({
	label,
	name,
	onChange,
	required,
	validation,
	value,
}: Readonly<ControlledTextareaProps | UncontrolledTextareaProps>) => {
	return (
		<Field>
			<Label className={getLabelClassName({})}>{label}</Label>
			<div>
				<HeadlessTextarea
					className="mt-3 block w-full resize-none appearance-none rounded-lg bg-dark-700/90 px-3 py-2 text-base text-dark-100 outline-1 -outline-offset-1 outline-dark-400 select-none placeholder:text-dark-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500 data-invalid:outline-red-500 sm:text-sm"
					invalid={validation === false}
					name={name}
					onChange={onChange}
					required={required}
					rows={4}
					value={value}
				/>
				{validation === false && (
					<Description className="mt-2 text-sm text-red-400">
						<Trans>
							Invalid value. Settings will not save until this is valid.
						</Trans>
					</Description>
				)}
			</div>
		</Field>
	)
}

interface SliderProps {
	/** Names the mark on the track at the default value. */
	defaultLabel: ReactNode
	defaultValue: number
	label: ReactNode
	max: number
	maxLabel: ReactNode
	min: number
	minLabel: ReactNode
	onChange: (value: number) => void
	step: number
	/** What the track runs through, as a CSS background. */
	track?: string
	value: number
}

export const Slider = ({
	defaultLabel,
	defaultValue,
	label,
	max,
	maxLabel,
	min,
	minLabel,
	onChange,
	step,
	track,
	value,
}: Readonly<SliderProps>) => {
	const share = (defaultValue - min) / (max - min)
	// The middle of the 20 px thumb stops half its width short of each end.
	const defaultPosition = `calc(10px + ${share} * (100% - 20px))`

	return (
		<Field>
			<Label className={getLabelClassName({ layout: 'split' })}>{label}</Label>
			<div className="relative mt-2 flex h-5 items-center">
				<span
					aria-hidden="true"
					className="absolute inset-x-0 h-1.5 rounded-full bg-white/14 ring-1 ring-white/10"
					style={{ background: track }}
				/>
				<span
					aria-hidden="true"
					className="absolute h-3 w-0.5 -translate-x-1/2 rounded-full bg-white/80 shadow-sm"
					style={{ left: defaultPosition }}
				/>
				<HeadlessInput
					className="relative h-5 w-full cursor-pointer appearance-none bg-transparent focus:outline-none [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&:focus-visible::-moz-range-thumb]:outline-2 [&:focus-visible::-moz-range-thumb]:outline-offset-2 [&:focus-visible::-moz-range-thumb]:outline-white [&:focus-visible::-webkit-slider-thumb]:outline-2 [&:focus-visible::-webkit-slider-thumb]:outline-offset-2 [&:focus-visible::-webkit-slider-thumb]:outline-white"
					max={max}
					min={min}
					onChange={(event) => onChange(event.target.valueAsNumber)}
					step={step}
					type="range"
					value={value}
				/>
			</div>
			<div
				aria-hidden="true"
				className="relative mt-1 flex justify-between text-xs text-(--muted-text,rgb(255_255_255/0.64))"
			>
				<span>{minLabel}</span>
				<span
					className="absolute -translate-x-1/2"
					style={{ left: defaultPosition }}
				>
					{defaultLabel}
				</span>
				<span>{maxLabel}</span>
			</div>
		</Field>
	)
}

interface SegmentsProps<Value extends string> {
	label: ReactNode
	onChange: (value: Value) => void
	options: ReadonlyArray<{ label: ReactNode; value: Value }>
	value: Value
}

/** A choice between a few short options, all of them in view. */
export const Segments = <Value extends string>({
	label,
	onChange,
	options,
	value,
}: Readonly<SegmentsProps<Value>>) => (
	<Field className={getFieldClassName('split')}>
		<Label className={getLabelClassName({ layout: 'split' })}>{label}</Label>
		<RadioGroup
			className="flex rounded-[10px] bg-white/8 p-0.5 text-sm"
			onChange={onChange}
			value={value}
		>
			{options.map((option) => (
				<Radio
					className="cursor-pointer rounded-lg px-2.5 py-1 whitespace-nowrap text-(--muted-text,rgb(255_255_255/0.64)) transition-colors select-none hover:text-white focus-visible:outline-2 focus-visible:outline-white data-checked:bg-white/15 data-checked:text-white"
					key={option.value}
					value={option.value}
				>
					{option.label}
				</Radio>
			))}
		</RadioGroup>
	</Field>
)

interface StepperProps {
	decreaseLabel: ReactNode
	increaseLabel: ReactNode
	label: ReactNode
	max: number
	min: number
	onChange: (value: number) => void
	value: number
}

export const Stepper = ({
	decreaseLabel,
	increaseLabel,
	label,
	max,
	min,
	onChange,
	value,
}: Readonly<StepperProps>) => {
	const labelId = useId()
	const buttonClassName =
		'grid h-7 w-8 cursor-pointer place-items-center rounded-lg text-white transition-colors hover:not-disabled:bg-white/11 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default disabled:text-white/30'

	return (
		<div
			aria-labelledby={labelId}
			className={getFieldClassName('split')}
			role="group"
		>
			<span className={getLabelClassName({ layout: 'split' })} id={labelId}>
				{label}
			</span>
			<div className="flex items-center rounded-[10px] bg-white/8 p-0.5">
				<button
					className={buttonClassName}
					disabled={value <= min}
					onClick={() => onChange(value - 1)}
					type="button"
				>
					<IconMinus aria-hidden size={14} />
					<span className="sr-only">{decreaseLabel}</span>
				</button>
				<output className="w-6 text-center text-sm text-white tabular-nums">
					{value}
				</output>
				<button
					className={buttonClassName}
					disabled={value >= max}
					onClick={() => onChange(value + 1)}
					type="button"
				>
					<IconPlus aria-hidden size={14} />
					<span className="sr-only">{increaseLabel}</span>
				</button>
			</div>
		</div>
	)
}

interface SwitchProps {
	checked: boolean
	isDisabled?: boolean
	label: ReactNode
	labelAccessory?: ReactNode
	onChange: (e: boolean) => void
}

export const Switch = ({
	checked,
	isDisabled = false,
	label,
	labelAccessory,
	onChange,
}: Readonly<SwitchProps>) => (
	<Field
		className={clsx(
			getFieldClassName('split'),
			'transition-opacity data-disabled:opacity-45',
		)}
		disabled={isDisabled}
	>
		<Label className={clsx(getLabelClassName({ layout: 'split' }), 'min-w-0')}>
			{label}
			{labelAccessory ? (
				<span className="ml-1 inline-flex align-middle">{labelAccessory}</span>
			) : null}
		</Label>
		<HeadlessSwitch
			checked={checked}
			className="group inline-flex h-5.5 w-9.5 cursor-pointer items-center rounded-full bg-white/14 transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white data-checked:bg-white/94 data-disabled:cursor-default"
			onChange={onChange}
		>
			<span className="size-4 translate-x-0.75 rounded-full bg-white/80 transition group-data-checked:translate-x-4.75 group-data-checked:bg-dark-800" />
		</HeadlessSwitch>
	</Field>
)
