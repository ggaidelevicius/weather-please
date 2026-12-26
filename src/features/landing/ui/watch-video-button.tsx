'use client'

import type { ReactNode } from 'react'

import {
	Dialog,
	DialogBackdrop,
	DialogPanel,
	DialogTitle,
} from '@headlessui/react'
import { IconX } from '@tabler/icons-react'
import { useState } from 'react'

import { VIDEO_ID } from '../model/site'

interface WatchVideoButtonProps {
	children: ReactNode
	className: string
}

export const WatchVideoButton = ({
	children,
	className,
}: Readonly<WatchVideoButtonProps>) => {
	const [isOpen, setIsOpen] = useState(false)
	const handleClose = () => setIsOpen(false)

	return (
		<>
			<button
				aria-haspopup="dialog"
				className={className}
				onClick={() => setIsOpen(true)}
				type="button"
			>
				{children}
			</button>
			<Dialog className="relative z-50" onClose={handleClose} open={isOpen}>
				<DialogBackdrop
					className="fixed inset-0 bg-black/90 transition-opacity duration-300 ease-out data-closed:opacity-0 motion-reduce:transition-none"
					transition
				/>
				<div className="fixed inset-0 flex items-center justify-center p-4 sm:p-8">
					{/* Narrow enough for the whole video to fit in short windows. */}
					<DialogPanel
						className="w-full max-w-[min(80rem,calc((100dvh-9rem)*16/9))] transition duration-300 ease-out data-closed:scale-97 data-closed:opacity-0 motion-reduce:transition-none"
						transition
					>
						<DialogTitle className="sr-only">Weather Please video</DialogTitle>
						<div className="mb-3 flex justify-end">
							<button
								aria-label="Close video"
								className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
								onClick={handleClose}
								type="button"
							>
								<IconX aria-hidden size={18} />
							</button>
						</div>
						{/* Only rendered while open, so nothing loads from YouTube until
					    someone asks for the video. YouTube needs the referrer. */}
						<iframe
							allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
							allowFullScreen
							className="aspect-video w-full rounded-xl bg-black sm:rounded-2xl"
							referrerPolicy="strict-origin-when-cross-origin"
							src={VIDEO_EMBED_URL}
							title="Weather Please video"
						/>
					</DialogPanel>
				</div>
			</Dialog>
		</>
	)
}

const VIDEO_EMBED_URL = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&playsinline=1&rel=0`
