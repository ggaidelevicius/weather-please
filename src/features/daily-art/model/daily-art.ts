export enum DailyArtId {
	Agate = 'agate',
	Aperture = 'aperture',
	Aurora = 'aurora',
	Contours = 'contours',
	Currents = 'currents',
	CutPaper = 'cut-paper',
	InkInWater = 'ink-in-water',
	Nebula = 'nebula',
	Silk = 'silk',
}

export type DailyArtSettings = {
	/** The styles to choose from. There is always at least one. */
	dailyArtSelection: DailyArtId[]
	/** From muted at 0 to vivid at 100. */
	dailyArtVividness: number
}

/** Shows the colours just as each style defines them. */
export const MIDDLE_VIVIDNESS = 50

export const DAILY_ART_IDS = Object.values(DailyArtId)

const EPOCH = Temporal.PlainDate.from('1970-01-01')

/** Counts days, so the same date always draws the same picture. */
export const getDailyArtDay = (date: Temporal.PlainDate): number =>
	EPOCH.until(date).days

export const getDailyArtId = ({
	dailyArtSelection,
	day,
}: Readonly<
	Pick<DailyArtSettings, 'dailyArtSelection'> & { day: number }
>): DailyArtId =>
	getShuffledStyle({
		day,
		// A fixed order, so choosing the same styles again changes nothing.
		styles: DAILY_ART_IDS.filter((id) => dailyArtSelection.includes(id)),
	})

/** A repeatable random number from 0 to 1. */
export const getSeededRandom = (seed: number): number => {
	let value = Math.trunc(seed + 0x6d_2b_79_f5)
	value = Math.imul(value ^ (value >>> 15), value | 1)
	value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
	return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
}

/**
 * Shows every style once in a random order, then shuffles again. No style
 * appears two days in a row.
 */
const getShuffledStyle = ({
	day,
	styles,
}: Readonly<{ day: number; styles: DailyArtId[] }>): DailyArtId => {
	const position = modulo(day, styles.length)
	// With one or two styles there is nothing to shuffle.
	if (styles.length < 3) return styles[position]
	const round = Math.floor(day / styles.length)
	const order = shuffle({ round, styles })
	if (order[0] === shuffle({ round: round - 1, styles }).at(-1)) {
		;[order[0], order[1]] = [order[1], order[0]]
	}
	return order[position]
}

const shuffle = ({
	round,
	styles,
}: Readonly<{ round: number; styles: DailyArtId[] }>): DailyArtId[] =>
	styles
		.map((id, index) => ({
			id,
			rank: getSeededRandom(round * 131 + index * 7919),
		}))
		.toSorted((left, right) => left.rank - right.rank)
		.map(({ id }) => id)

const modulo = (value: number, divisor: number) =>
	((value % divisor) + divisor) % divisor
