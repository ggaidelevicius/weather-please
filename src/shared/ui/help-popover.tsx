import type { ReactNode } from 'react'

import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react'
import { clsx } from 'clsx'
import { useRef } from 'react'

interface HelpPopoverProps {
	children: ReactNode
	className?: string
	label: string
}

export const HelpPopover = ({
	children,
	className,
	label,
}: Readonly<HelpPopoverProps>) => {
	const buttonRef = useRef<HTMLButtonElement>(null)

	return (
		<Popover className={clsx('relative inline-flex', className)}>
			{({ close, open }) => {
				const handleOpen = () => {
					if (!open) {
						buttonRef.current?.click()
					}
				}

				return (
					<div
						className="relative inline-flex"
						onBlur={(event) => {
							if (
								event.currentTarget.contains(event.relatedTarget as Node | null)
							) {
								return
							}

							close()
						}}
						onMouseEnter={handleOpen}
						onMouseLeave={() => close()}
					>
						<PopoverButton
							aria-label={label}
							className="inline-flex size-4 cursor-help items-center justify-center rounded-full border border-white/40 align-middle text-[0.6125rem] leading-none font-semibold text-(--muted-text,rgb(255_255_255/0.64)) transition-colors hover:border-white/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
							onClick={(event) => {
								// Hovering has already opened it, so a click must not close it.
								if (open) event.preventDefault()
							}}
							ref={buttonRef}
						>
							?
						</PopoverButton>
						<PopoverPanel
							anchor={{ gap: 8, padding: 24, to: 'top' }}
							className="z-60 w-64 rounded-xl bg-dark-900 px-3.5 py-2.5 text-[13px] leading-4.5 text-white shadow-2xl ring-1 ring-white/10 ring-inset"
							role="tooltip"
						>
							{children}
						</PopoverPanel>
					</div>
				)
			}}
		</Popover>
	)
}
