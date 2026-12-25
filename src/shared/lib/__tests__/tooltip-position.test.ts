import { describe, expect, it } from 'vitest'

import { getTooltipPosition } from '../tooltip-position'

const tooltip = { height: 24, width: 100 }
const viewport = { height: 600, width: 800 }
const anchorAt = (left: number, top: number) => ({
	bottom: top + 24,
	left,
	right: left + 24,
	top,
})

describe('getTooltipPosition', () => {
	it('centres the tooltip above its anchor', () => {
		expect(
			getTooltipPosition({ anchor: anchorAt(400, 300), tooltip, viewport }),
		).toEqual({ left: 362, top: 268 })
	})

	it.each([
		{ edge: 'left', expected: 8, left: 4 },
		{ edge: 'right', expected: 692, left: 772 },
	])('stays on screen at the $edge edge', ({ expected, left }) => {
		expect(
			getTooltipPosition({ anchor: anchorAt(left, 300), tooltip, viewport })
				.left,
		).toBe(expected)
	})

	it('goes below when there is no room above', () => {
		expect(
			getTooltipPosition({ anchor: anchorAt(400, 10), tooltip, viewport }).top,
		).toBe(42)
	})
})
