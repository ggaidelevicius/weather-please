import type { IconProps } from '@tabler/icons-react'
import type {
	ForwardRefExoticComponent,
	MouseEventHandler,
	ReactNode,
	RefAttributes,
} from 'react'

import { Button as HeadlessButton } from '@headlessui/react'
import { clsx } from 'clsx'

interface AnchorButtonProps extends BaseButtonProps {
	href: string
	onClick?: MouseEventHandler<HTMLAnchorElement>
	type?: undefined
}

interface BaseButtonProps {
	children: ReactNode
	className?: string
	disabled?: boolean
	fullWidth?: boolean
	secondary?: boolean
}

interface ControlledButtonProps extends BaseButtonProps {
	href?: undefined
	onClick: MouseEventHandler<HTMLButtonElement>
	type?: undefined
}

interface UncontrolledButtonProps extends BaseButtonProps {
	href?: undefined
	onClick?: undefined
	type: 'submit'
}

const isAnchorClick = (
	_handler:
		| MouseEventHandler<HTMLAnchorElement>
		| MouseEventHandler<HTMLButtonElement>
		| undefined,
	href: string | undefined,
): _handler is MouseEventHandler<HTMLAnchorElement> => typeof href === 'string'

const isButtonClick = (
	_handler:
		| MouseEventHandler<HTMLAnchorElement>
		| MouseEventHandler<HTMLButtonElement>
		| undefined,
	href: string | undefined,
): _handler is MouseEventHandler<HTMLButtonElement> => typeof href !== 'string'

export const Button = ({
	children,
	className,
	disabled = false,
	fullWidth = false,
	href,
	onClick,
	secondary = false,
	type,
}: Readonly<
	AnchorButtonProps | ControlledButtonProps | UncontrolledButtonProps
>) => {
	const primaryClasses = fullWidth
		? `group relative flex w-full cursor-pointer items-center rounded-md bg-white px-3 py-2 text-center text-sm font-medium text-dark-600 select-none hover:not-disabled:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:not-disabled:bg-zinc-300 disabled:cursor-wait disabled:bg-zinc-200 ${className}`
		: `group relative flex cursor-pointer items-center place-self-start rounded-md bg-white px-3 py-2 text-sm font-medium text-dark-600 select-none hover:not-disabled:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:not-disabled:bg-zinc-300 disabled:cursor-wait disabled:bg-zinc-200 ${className}`

	const secondaryClasses = fullWidth
		? `group relative flex w-full cursor-pointer items-center rounded-md bg-dark-800 px-3 py-2 text-center text-sm font-medium text-white select-none hover:not-disabled:bg-dark-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:not-disabled:bg-dark-950 disabled:cursor-wait disabled:bg-dark-900 ${className}`
		: `group relative flex cursor-pointer items-center place-self-start rounded-md bg-dark-800 px-3 py-2 text-sm font-medium text-white select-none hover:not-disabled:bg-dark-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:not-disabled:bg-dark-950 disabled:cursor-wait disabled:bg-dark-900 ${className}`

	const classes = secondary ? secondaryClasses : primaryClasses
	const anchorOnClick = isAnchorClick(onClick, href) ? onClick : undefined
	const buttonOnClick = isButtonClick(onClick, href) ? onClick : undefined

	return href ? (
		<a
			aria-disabled={disabled}
			className={clsx(classes, disabled && 'pointer-events-none')}
			data-disabled={disabled ? '' : undefined}
			href={href}
			onClick={(event) => {
				if (disabled) {
					event.preventDefault()
					event.stopPropagation()
					return
				}
				anchorOnClick?.(event)
			}}
			rel="noopener noreferrer"
			tabIndex={disabled ? -1 : undefined}
			target="_blank"
		>
			{disabled && (
				<span className="absolute inset-0 m-auto flex h-5 w-5 -translate-y-2 animate-spin rounded-full border-3 border-t-dark-600 border-r-dark-600 border-b-transparent border-l-dark-600 opacity-0 transition group-data-disabled:translate-y-0 group-data-disabled:opacity-100"></span>
			)}
			<span className="flex place-self-center transition group-data-disabled:translate-y-2 group-data-disabled:opacity-0">
				{children}
			</span>
		</a>
	) : (
		<HeadlessButton
			className={classes}
			disabled={disabled}
			onClick={buttonOnClick}
			type={type}
		>
			{disabled && (
				<span className="absolute inset-0 m-auto flex h-5 w-5 -translate-y-2 animate-spin rounded-full border-3 border-t-dark-600 border-r-dark-600 border-b-transparent border-l-dark-600 opacity-0 transition group-data-disabled:translate-y-0 group-data-disabled:opacity-100"></span>
			)}
			<span className="flex place-self-center transition group-data-disabled:translate-y-2 group-data-disabled:opacity-0">
				{children}
			</span>
		</HeadlessButton>
	)
}

interface IconButtonProps {
	children: ReactNode
	className?: string
	icon: ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>
	onClick: MouseEventHandler<HTMLButtonElement>
}

export const IconButton = ({
	children,
	className,
	icon: Icon,
	onClick,
}: Readonly<IconButtonProps>) => {
	return (
		<HeadlessButton
			className={clsx(
				// The invisible edge keeps the small circle easy to tap.
				'flex size-7.5 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-dark-950/78 text-blue-300 shadow-sm backdrop-blur-md transition-colors select-none after:absolute after:-inset-2 hover:bg-dark-950/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
				className,
			)}
			data-recedes
			onClick={onClick}
		>
			<Icon aria-hidden size={14} strokeWidth={2} />
			<span className="sr-only">{children}</span>
		</HeadlessButton>
	)
}
