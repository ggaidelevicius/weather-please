import type { StaticImageData } from 'next/image'

import Image from 'next/image'

import agateDark from '../images/agate-dark.webp'
import agateMiddle from '../images/agate-middle.webp'
import agateVivid from '../images/agate-vivid.webp'
import apertureDark from '../images/aperture-dark.webp'
import apertureMiddle from '../images/aperture-middle.webp'
import apertureVivid from '../images/aperture-vivid.webp'
import auroraDark from '../images/aurora-dark.webp'
import auroraMiddle from '../images/aurora-middle.webp'
import auroraVivid from '../images/aurora-vivid.webp'
import contoursDark from '../images/contours-dark.webp'
import contoursMiddle from '../images/contours-middle.webp'
import contoursVivid from '../images/contours-vivid.webp'
import currentsDark from '../images/currents-dark.webp'
import currentsMiddle from '../images/currents-middle.webp'
import currentsVivid from '../images/currents-vivid.webp'
import cutPaperDark from '../images/cut-paper-dark.webp'
import cutPaperMiddle from '../images/cut-paper-middle.webp'
import cutPaperVivid from '../images/cut-paper-vivid.webp'
import inkInWaterDark from '../images/ink-in-water-dark.webp'
import inkInWaterMiddle from '../images/ink-in-water-middle.webp'
import inkInWaterVivid from '../images/ink-in-water-vivid.webp'
import nebulaDark from '../images/nebula-dark.webp'
import nebulaMiddle from '../images/nebula-middle.webp'
import nebulaVivid from '../images/nebula-vivid.webp'
import silkDark from '../images/silk-dark.webp'
import silkMiddle from '../images/silk-middle.webp'
import silkVivid from '../images/silk-vivid.webp'
import { DailyArtId, MIDDLE_VIVIDNESS } from '../model/daily-art'

/**
 * A ready-made picture of a style, because drawing every style live slows the
 * settings down. The dark or vivid picture fades in over the middle one as the
 * colour mood moves towards it. Neither can be dragged, because a press that
 * moves slightly would then drag the picture instead of choosing its style.
 */
export const DailyArtPicture = ({
	id,
	vividness,
}: Readonly<{ id: DailyArtId; vividness: number }>) => {
	const mood = vividness / MIDDLE_VIVIDNESS - 1
	const { dark, middle, vivid } = PICTURES[id]
	const tinted = mood < 0 ? dark : vivid
	// The real art darkens early, then more slowly.
	const opacity = mood < 0 ? 1 - (1 + mood) ** 2 : mood

	return (
		<>
			<Image
				alt=""
				draggable={false}
				fill
				loading="eager"
				src={middle}
				unoptimized
			/>
			{mood === 0 ? null : (
				<Image
					alt=""
					draggable={false}
					fill
					key={mood < 0 ? 'dark' : 'vivid'}
					loading="eager"
					src={tinted}
					style={{ opacity }}
					unoptimized
				/>
			)}
		</>
	)
}

type Pictures = Readonly<Record<'dark' | 'middle' | 'vivid', StaticImageData>>

// Made by scripts/promo/previews.mjs.
const PICTURES: Readonly<Record<DailyArtId, Pictures>> = {
	[DailyArtId.Agate]: {
		dark: agateDark,
		middle: agateMiddle,
		vivid: agateVivid,
	},
	[DailyArtId.Aperture]: {
		dark: apertureDark,
		middle: apertureMiddle,
		vivid: apertureVivid,
	},
	[DailyArtId.Aurora]: {
		dark: auroraDark,
		middle: auroraMiddle,
		vivid: auroraVivid,
	},
	[DailyArtId.Contours]: {
		dark: contoursDark,
		middle: contoursMiddle,
		vivid: contoursVivid,
	},
	[DailyArtId.Currents]: {
		dark: currentsDark,
		middle: currentsMiddle,
		vivid: currentsVivid,
	},
	[DailyArtId.CutPaper]: {
		dark: cutPaperDark,
		middle: cutPaperMiddle,
		vivid: cutPaperVivid,
	},
	[DailyArtId.InkInWater]: {
		dark: inkInWaterDark,
		middle: inkInWaterMiddle,
		vivid: inkInWaterVivid,
	},
	[DailyArtId.Nebula]: {
		dark: nebulaDark,
		middle: nebulaMiddle,
		vivid: nebulaVivid,
	},
	[DailyArtId.Silk]: { dark: silkDark, middle: silkMiddle, vivid: silkVivid },
}
