import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'
import { IconCheck } from '@tabler/icons-react'
import { clsx } from 'clsx'

import { DAILY_ART_IDS, DailyArtId } from '../model/daily-art'
import { DailyArtPicture } from './daily-art-picture'

const DAILY_ART_LABELS = {
	[DailyArtId.Agate]: <Trans>Agate</Trans>,
	[DailyArtId.Aperture]: <Trans>Aperture</Trans>,
	[DailyArtId.Aurora]: <Trans>Aurora</Trans>,
	[DailyArtId.Contours]: <Trans>Contours</Trans>,
	[DailyArtId.Currents]: <Trans>Currents</Trans>,
	[DailyArtId.CutPaper]: <Trans>Cut paper</Trans>,
	[DailyArtId.InkInWater]: <Trans>Ink in water</Trans>,
	[DailyArtId.Nebula]: <Trans>Nebula</Trans>,
	[DailyArtId.Silk]: <Trans>Silk</Trans>,
} as const satisfies Record<DailyArtId, ReactNode>

/** Every style, each with a picture of what it can look like. */
export const DailyArtPicker = ({
	chosenIds,
	onToggle,
	vividness,
}: Readonly<{
	chosenIds: DailyArtId[]
	onToggle: (id: DailyArtId) => void
	vividness: number
}>) => (
	<fieldset>
		<legend className="sr-only">
			<Trans>Art styles</Trans>
		</legend>
		<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
			{DAILY_ART_IDS.map((id) => {
				const isChosen = chosenIds.includes(id)
				return (
					<label className="group relative cursor-pointer select-none" key={id}>
						<input
							checked={isChosen}
							className="peer sr-only"
							name="daily-art-style"
							onChange={() => onToggle(id)}
							type="checkbox"
							value={id}
						/>
						<span
							className={clsx(
								'relative block aspect-8/5 overflow-hidden rounded-lg bg-dark-700 outline-2 outline-offset-2 transition-opacity peer-focus-visible:outline-blue-500',
								isChosen
									? 'outline-white/80'
									: 'opacity-55 outline-transparent group-hover:opacity-90',
							)}
						>
							<DailyArtPicture id={id} vividness={vividness} />
							<span
								className={clsx(
									'absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-md',
									isChosen
										? 'bg-white text-dark-900'
										: 'border-2 border-white/80 bg-black/30',
								)}
							>
								{isChosen ? (
									<IconCheck aria-hidden="true" className="size-3.5" />
								) : null}
							</span>
						</span>
						<span
							className={clsx(
								'mt-2 block text-sm',
								isChosen ? 'text-white' : 'text-dark-200',
							)}
						>
							{DAILY_ART_LABELS[id]}
						</span>
					</label>
				)
			})}
		</div>
	</fieldset>
)
