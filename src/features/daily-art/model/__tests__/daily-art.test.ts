import { describe, expect, it } from 'vitest'

import { getDailyArtShader } from '../../shaders/daily-art-shaders'
import {
	COMPOSITION_COUNTS,
	DAILY_ART_IDS,
	DailyArtId,
	getDailyArt,
	getDailyArtDay,
	MIDDLE_VIVIDNESS,
} from '../daily-art'
import { getDailyArtRecipe } from '../daily-art-recipe'

const getArt = ({
	count = 600,
	dailyArtSelection = DAILY_ART_IDS,
	start = 20_800,
}: {
	count?: number
	dailyArtSelection?: DailyArtId[]
	start?: number
}) =>
	Array.from({ length: count }, (_, index) =>
		getDailyArt({ dailyArtSelection, day: start + index }),
	)

const getStyles = (params: Parameters<typeof getArt>[0]) =>
	getArt(params).map(({ id }) => id)

describe('choosing the style of the day', () => {
	it('shows every style once before repeating any', () => {
		const start = 1700 * DAILY_ART_IDS.length
		const styles = getStyles({ count: 60 * DAILY_ART_IDS.length, start })
		for (let i = 0; i < styles.length; i += DAILY_ART_IDS.length) {
			expect(new Set(styles.slice(i, i + DAILY_ART_IDS.length)).size).toBe(
				DAILY_ART_IDS.length,
			)
		}
		const [first, second] = [0, 1].map((round) =>
			styles.slice(
				round * DAILY_ART_IDS.length,
				(round + 1) * DAILY_ART_IDS.length,
			),
		)
		expect(first).not.toEqual(second)
	})

	it.each([2, 3, 5, DAILY_ART_IDS.length])(
		'never shows a style two days in a row when %i are chosen',
		(count) => {
			const dailyArtSelection = DAILY_ART_IDS.slice(0, count)
			const styles = getStyles({
				dailyArtSelection,
			})
			expect(new Set(styles)).toEqual(new Set(dailyArtSelection))
			expect(styles.some((style, index) => style === styles[index + 1])).toBe(
				false,
			)
		},
	)

	it('ignores the order in which styles were chosen', () => {
		const dailyArtSelection = [
			DailyArtId.Silk,
			DailyArtId.Agate,
			DailyArtId.Nebula,
		]
		expect(getStyles({ dailyArtSelection })).toEqual(
			getStyles({
				dailyArtSelection: dailyArtSelection.toReversed(),
			}),
		)
	})

	it('always shows the same style when only one is wanted', () => {
		expect(
			new Set(getStyles({ dailyArtSelection: [DailyArtId.Silk] })),
		).toEqual(new Set([DailyArtId.Silk]))
	})
})

describe('choosing the composition of the day', () => {
	it.each(DAILY_ART_IDS)(
		'shows every composition of %s, and never the same one twice running',
		(id) => {
			for (const dailyArtSelection of [
				[id],
				DAILY_ART_IDS.filter(
					(other) => other !== DailyArtId.Silk || other === id,
				),
				DAILY_ART_IDS,
			]) {
				const compositions = getArt({ count: 900, dailyArtSelection })
					.filter((art) => art.id === id)
					.map(({ composition }) => composition)
				expect(new Set(compositions).size).toBe(COMPOSITION_COUNTS[id])
				expect(
					compositions.some(
						(composition, index) => composition === compositions[index + 1],
					),
				).toBe(false)
			}
		},
	)

	it.each(DAILY_ART_IDS)('has a drawing for each one of %s', (id) => {
		const getShaders = (count: number) =>
			Array.from({ length: count }, (_, composition) =>
				JSON.stringify(getDailyArtShader({ composition, id })),
			)
		const shaders = getShaders(COMPOSITION_COUNTS[id])
		expect(new Set(shaders).size).toBe(COMPOSITION_COUNTS[id])
		const listed = shaders[0].match(/C == (\d)/g)?.map((test) => +test.at(-1)!)
		expect(Math.max(0, ...(listed ?? []))).toBeLessThan(COMPOSITION_COUNTS[id])
	})
})

const getRecipe = ({
	day,
	id,
	vividness = MIDDLE_VIVIDNESS,
}: {
	day: number
	id: DailyArtId
	vividness?: number
}) => getDailyArtRecipe({ day, id, vividness })

describe('drawing the picture of the day', () => {
	const day = getDailyArtDay(Temporal.PlainDate.from('2026-12-25'))

	it('counts days from the date alone', () => {
		expect(getDailyArtDay(Temporal.PlainDate.from('2026-12-26'))).toBe(day + 1)
	})

	it('repeats for the same day and changes with the day and the style', () => {
		const recipe = getRecipe({ day, id: DailyArtId.Silk })
		expect(getRecipe({ day, id: DailyArtId.Silk })).toEqual(recipe)
		expect(getRecipe({ day: day + 1, id: DailyArtId.Silk })).not.toEqual(recipe)
		expect(getRecipe({ day, id: DailyArtId.Agate })).not.toEqual(recipe)
	})

	it('moves the last number well away from the day before', () => {
		const getLastSeed = (offset: number) =>
			getRecipe({ day: day + offset, id: DailyArtId.Agate }).seeds[7]
		for (let offset = 0; offset < 60; offset++) {
			expect(
				Math.abs(getLastSeed(offset) - getLastSeed(offset + 1)),
			).toBeGreaterThan(1 / 6)
		}
	})

	it.each(DAILY_ART_IDS)(
		'draws the light of %s into its ground when dark, and splits the ground when vivid',
		(id) => {
			for (let offset = 0; offset < 12; offset++) {
				const [dark, middle, vivid] = [0, MIDDLE_VIVIDNESS, 100].map(
					(vividness) => getRecipe({ day: day + offset, id, vividness }).colors,
				)
				expect(getColorDistance(dark[1], dark[2])).toBeLessThan(0.02)
				expect(getColorDistance(dark[1], dark[2])).toBeLessThan(
					getColorDistance(middle[1], middle[2]),
				)
				expect(getLuminance(dark[3])).toBeLessThan(getLuminance(middle[3]) / 2)
				expect(getColorDistance(vivid[0], vivid[1])).toBeGreaterThan(
					getColorDistance(middle[0], middle[1]),
				)
			}
		},
	)

	it.each(DAILY_ART_IDS)('gives %s usable colours on every day', (id) => {
		for (let offset = 0; offset < 60; offset++) {
			const { colors, seeds } = getRecipe({
				day: day + offset,
				id,
				vividness: (offset % 5) * 25,
			})
			// The palest golds go slightly past 1, and the shader brings them back.
			expect(Math.min(...colors.flat())).toBeGreaterThanOrEqual(0)
			expect(Math.max(...colors.flat())).toBeLessThan(1.3)
			expect(seeds).toHaveLength(8)
			expect(seeds.every((seed) => seed >= 0 && seed < 1)).toBe(true)
		}
	})
})

const getLuminance = ([red, green, blue]: readonly number[]) =>
	red * 0.2126 + green * 0.7152 + blue * 0.0722

/** Compares only the tints, so brightness plays no part. */
const getColorDistance = (
	left: readonly number[],
	right: readonly number[],
) => {
	const [leftTotal, rightTotal] = [left, right].map((color) =>
		color.reduce((total, value) => total + value, 0),
	)
	return Math.hypot(
		...left.map(
			(value, index) => value / leftTotal - right[index] / rightTotal,
		),
	)
}
