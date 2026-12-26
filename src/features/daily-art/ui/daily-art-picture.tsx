import type { StaticImageData } from 'next/image'

import Image from 'next/image'

import agateMiddle from '../images/agate-middle.webp'
import agateMuted from '../images/agate-muted.webp'
import agateVivid from '../images/agate-vivid.webp'
import apertureMiddle from '../images/aperture-middle.webp'
import apertureMuted from '../images/aperture-muted.webp'
import apertureVivid from '../images/aperture-vivid.webp'
import auroraMiddle from '../images/aurora-middle.webp'
import auroraMuted from '../images/aurora-muted.webp'
import auroraVivid from '../images/aurora-vivid.webp'
import contoursMiddle from '../images/contours-middle.webp'
import contoursMuted from '../images/contours-muted.webp'
import contoursVivid from '../images/contours-vivid.webp'
import currentsMiddle from '../images/currents-middle.webp'
import currentsMuted from '../images/currents-muted.webp'
import currentsVivid from '../images/currents-vivid.webp'
import cutPaperMiddle from '../images/cut-paper-middle.webp'
import cutPaperMuted from '../images/cut-paper-muted.webp'
import cutPaperVivid from '../images/cut-paper-vivid.webp'
import inkInWaterMiddle from '../images/ink-in-water-middle.webp'
import inkInWaterMuted from '../images/ink-in-water-muted.webp'
import inkInWaterVivid from '../images/ink-in-water-vivid.webp'
import nebulaMiddle from '../images/nebula-middle.webp'
import nebulaMuted from '../images/nebula-muted.webp'
import nebulaVivid from '../images/nebula-vivid.webp'
import silkMiddle from '../images/silk-middle.webp'
import silkMuted from '../images/silk-muted.webp'
import silkVivid from '../images/silk-vivid.webp'
import { DailyArtId, MIDDLE_VIVIDNESS } from '../model/daily-art'

/**
 * A ready-made picture of a style, because drawing every style live slows the
 * settings down. The muted or vivid picture fades in over the middle one as the
 * colour mood moves towards it.
 */
export const DailyArtPicture = ({
	id,
	vividness,
}: Readonly<{ id: DailyArtId; vividness: number }>) => {
	const mood = vividness / MIDDLE_VIVIDNESS - 1
	const { middle, muted, vivid } = PICTURES[id]
	const tinted = mood < 0 ? muted : vivid

	return (
		<>
			<Image alt="" fill loading="eager" src={middle} unoptimized />
			{mood === 0 ? null : (
				<Image
					alt=""
					fill
					key={mood < 0 ? 'muted' : 'vivid'}
					loading="eager"
					src={tinted}
					style={{ opacity: Math.abs(mood) }}
					unoptimized
				/>
			)}
		</>
	)
}

type Pictures = Readonly<Record<'middle' | 'muted' | 'vivid', StaticImageData>>

// Made by scripts/promo/previews.mjs.
const PICTURES: Readonly<Record<DailyArtId, Pictures>> = {
	[DailyArtId.Agate]: {
		middle: agateMiddle,
		muted: agateMuted,
		vivid: agateVivid,
	},
	[DailyArtId.Aperture]: {
		middle: apertureMiddle,
		muted: apertureMuted,
		vivid: apertureVivid,
	},
	[DailyArtId.Aurora]: {
		middle: auroraMiddle,
		muted: auroraMuted,
		vivid: auroraVivid,
	},
	[DailyArtId.Contours]: {
		middle: contoursMiddle,
		muted: contoursMuted,
		vivid: contoursVivid,
	},
	[DailyArtId.Currents]: {
		middle: currentsMiddle,
		muted: currentsMuted,
		vivid: currentsVivid,
	},
	[DailyArtId.CutPaper]: {
		middle: cutPaperMiddle,
		muted: cutPaperMuted,
		vivid: cutPaperVivid,
	},
	[DailyArtId.InkInWater]: {
		middle: inkInWaterMiddle,
		muted: inkInWaterMuted,
		vivid: inkInWaterVivid,
	},
	[DailyArtId.Nebula]: {
		middle: nebulaMiddle,
		muted: nebulaMuted,
		vivid: nebulaVivid,
	},
	[DailyArtId.Silk]: { middle: silkMiddle, muted: silkMuted, vivid: silkVivid },
}
