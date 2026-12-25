import { z } from 'zod'

const promoFlagSchema = z.boolean()

export const readPromoFlag = (key: string) => {
	if (typeof window === 'undefined') {
		return true
	}

	try {
		const storedValue = localStorage.getItem(key)
		if (!storedValue) {
			return false
		}

		const parsed = promoFlagSchema.safeParse(JSON.parse(storedValue))

		return parsed.success ? parsed.data : false
	} catch {
		return false
	}
}

export const writePromoFlag = (key: string) => {
	if (typeof window === 'undefined') {
		return
	}

	try {
		localStorage.setItem(key, JSON.stringify(true))
	} catch {
		// The promo is non-critical; failing to persist only means it may
		// reappear.
	}
}
