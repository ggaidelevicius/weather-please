import { readLocalStorage } from '../../../shared/lib/local-storage'
import { readPromoFlag, writePromoFlag } from '../../../shared/lib/promo-flag'

// A new install has no old look, so it shouldn't be told about a new one.
export const getHasDismissedLayoutPromo = () =>
	readPromoFlag(LAYOUT_PROMO_DISMISSED_STORAGE_KEY) ||
	!readLocalStorage('config')

export const persistLayoutPromoDismissed = () => {
	writePromoFlag(LAYOUT_PROMO_DISMISSED_STORAGE_KEY)
}

const LAYOUT_PROMO_DISMISSED_STORAGE_KEY =
	'weather-please:layout-promo-dismissed'
