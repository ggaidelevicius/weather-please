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

/** Which picture to draw. The day also decides its colours and details. */
export type DailyArt = {
	/** Which of the style's compositions, counting from 0. */
	composition: number
	day: number
	id: DailyArtId
}

export type DailyArtSettings = {
	/** The styles to choose from. There is always at least one. */
	dailyArtSelection: DailyArtId[]
	/** From dark at 0 to vivid at 100. */
	dailyArtVividness: number
}

/** Shows the colours just as each style defines them. */
export const MIDDLE_VIVIDNESS = 50
export const MAXIMUM_VIVIDNESS = 100

export const DAILY_ART_IDS = Object.values(DailyArtId)

/** How many ways each style's shader can arrange its picture. */
export const COMPOSITION_COUNTS: Readonly<Record<DailyArtId, number>> = {
	[DailyArtId.Agate]: 5,
	[DailyArtId.Aperture]: 5,
	[DailyArtId.Aurora]: 2,
	[DailyArtId.Contours]: 5,
	[DailyArtId.Currents]: 5,
	[DailyArtId.CutPaper]: 5,
	[DailyArtId.InkInWater]: 5,
	[DailyArtId.Nebula]: 5,
	[DailyArtId.Silk]: 5,
}

const EPOCH = '1970-01-01'

/** Counts days, so the same date always draws the same picture. */
export const getDailyArtDay = (date: Temporal.PlainDate): number =>
	date.since(EPOCH).days

export const getDailyArt = ({
	dailyArtSelection,
	day,
}: Readonly<
	Pick<DailyArtSettings, 'dailyArtSelection'> & { day: number }
>): DailyArt => {
	// A fixed order, so choosing the same styles again changes nothing.
	const styles = DAILY_ART_IDS.filter((id) => dailyArtSelection.includes(id))
	const id = takeTurns({ items: styles, turn: day })
	const composition = takeTurns({
		items: Array.from({ length: COMPOSITION_COUNTS[id] }, (_, index) => index),
		salt: DAILY_ART_IDS.indexOf(id) + 1,
		// Each style appears once in every round of the styles.
		turn: Math.floor(day / styles.length),
	})
	return { composition, day, id }
}

/** A repeatable random number from 0 to 1. */
export const getSeededRandom = (seed: number): number => {
	let value = Math.trunc(seed + 0x6d_2b_79_f5)
	value = Math.imul(value ^ (value >>> 15), value | 1)
	value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
	return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
}

/**
 * Goes through every item once in a random order, then shuffles again. No item
 * comes up twice in a row. The salt gives a list an order of its own.
 */
const takeTurns = <Item>({
	items,
	salt = 0,
	turn,
}: Readonly<{ items: readonly Item[]; salt?: number; turn: number }>): Item => {
	const position = modulo(turn, items.length)
	// With one or two items there is nothing to shuffle.
	if (items.length < 3) return items[position]
	const round = Math.floor(turn / items.length)
	const order = shuffle({ items, round, salt })
	if (order[0] === shuffle({ items, round: round - 1, salt }).at(-1)) {
		;[order[0], order[1]] = [order[1], order[0]]
	}
	return order[position]
}

const shuffle = <Item>({
	items,
	round,
	salt,
}: Readonly<{ items: readonly Item[]; round: number; salt: number }>): Item[] =>
	items
		.map((item, index) => ({
			item,
			rank: getSeededRandom(round * 131 + index * 7919 + salt * 104_729),
		}))
		.toSorted((left, right) => left.rank - right.rank)
		.map(({ item }) => item)

const modulo = (value: number, divisor: number) =>
	((value % divisor) + divisor) % divisor
