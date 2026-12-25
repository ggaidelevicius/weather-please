// cubic-bezier(0.5, 0, 0.12, 1): gathers pace, then takes its time to settle.
export const swoop = (x) => {
	const across = Math.min(Math.max(x, 0), 1)
	let low = 0
	let high = 1
	for (let i = 0; i < 24; i++) {
		const u = (low + high) / 2
		if (1.5 * u * (1 - u) ** 2 + 0.36 * u ** 2 * (1 - u) + u ** 3 < across)
			low = u
		else high = u
	}
	return 3 * low ** 2 * (1 - low) + low ** 3
}
