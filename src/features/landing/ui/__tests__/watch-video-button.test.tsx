import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { WatchVideoButton } from '../watch-video-button'

afterEach(cleanup)

describe('WatchVideoButton', () => {
	it('loads nothing from YouTube until the video is opened, and removes it on close', async () => {
		render(<WatchVideoButton className="">Watch the video</WatchVideoButton>)

		expect(document.querySelector('iframe')).toBeNull()

		fireEvent.click(screen.getByRole('button', { name: 'Watch the video' }))

		expect(await screen.findByTitle('Weather Please video')).toHaveAttribute(
			'src',
			expect.stringMatching(
				/^https:\/\/www\.youtube-nocookie\.com\/embed\/Bi14qq9htGU\?/,
			),
		)

		fireEvent.click(screen.getByRole('button', { name: 'Close video' }))

		await waitFor(() => expect(document.querySelector('iframe')).toBeNull())
	})
})
