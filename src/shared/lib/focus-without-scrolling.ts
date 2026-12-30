/** Works as a ref, for moving focus to an element as it appears. */
export const focusWithoutScrolling = (element: HTMLElement | null) => {
	element?.focus({ preventScroll: true })
}
