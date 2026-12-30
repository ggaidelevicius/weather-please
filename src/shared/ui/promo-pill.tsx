import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'
import { IconX } from '@tabler/icons-react'
import { motion } from 'framer-motion'

export const PromoPill = ({
	children,
	onDismiss,
}: Readonly<{ children: ReactNode; onDismiss: () => void }>) => (
	<motion.div
		animate={{ opacity: 1, y: 0 }}
		// In front of the forecast text, which it can cover on phones.
		className="fixed right-6 bottom-16.5 z-32 flex max-w-[calc(100vw-3rem)] items-center gap-1.5 rounded-full border border-white/10 bg-dark-950/78 py-1.5 pr-1.5 pl-3.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md"
		data-recedes
		exit={{ opacity: 0, y: 8 }}
		initial={{ opacity: 0, y: 8 }}
		transition={{ duration: 0.22 }}
	>
		<span className="text-balance">{children}</span>
		<button
			className="cursor-pointer rounded-full p-1 text-dark-100 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-500"
			onClick={onDismiss}
			type="button"
		>
			<IconX aria-hidden size={14} />
			<span className="sr-only">
				<Trans>Dismiss</Trans>
			</span>
		</button>
	</motion.div>
)
