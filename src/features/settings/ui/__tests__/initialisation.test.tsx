import type { ComponentProps, ReactNode } from 'react'

import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { createDefaultConfig } from '../../model/config'
import { Initialisation } from '../initialisation'

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

vi.mock('next/image', () => ({ default: () => null }))

beforeEach(() => {
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect = vi.fn()
			observe = vi.fn()
			unobserve = vi.fn()
		},
	)
})

afterEach(() => vi.unstubAllGlobals())

it('reports that it has closed only after the panel has gone', async () => {
	const onClosed = vi.fn(() => {
		expect(screen.queryByText('Weather Please')).toBeNull()
	})
	const props = createProps({ onClosed })
	const { rerender } = render(<Initialisation {...props} />)
	expect(screen.getByText('Weather Please')).toBeInTheDocument()

	await act(async () => rerender(<Initialisation {...props} pending={false} />))
	expect(screen.getByText('Weather Please')).toBeInTheDocument()
	expect(onClosed).not.toHaveBeenCalled()

	await waitFor(() => expect(onClosed).toHaveBeenCalledOnce())
})

const createProps = (
	overrides: Partial<ComponentProps<typeof Initialisation>>,
): ComponentProps<typeof Initialisation> => ({
	glassRef: { current: null },
	handleChange: vi.fn(),
	input: createDefaultConfig(),
	onClosed: vi.fn(),
	pending: true,
	setInput: vi.fn(),
	...overrides,
})
