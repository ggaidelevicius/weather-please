import type { Dispatch, SetStateAction } from 'react'

import { Trans } from '@lingui/react/macro'

import type { Config } from '../model/config'

import { isFirefox } from '../../../shared/lib/browser'
import { getCurrentTimestamp } from '../../../shared/lib/time'
import { Button } from '../../../shared/ui/button'
import { CHROME_STORE_URL, FIREFOX_STORE_URL } from '../../landing/model/site'

interface ReviewPromptProps {
	config: Config
	setInput: Dispatch<SetStateAction<Config>>
}

const REVIEW_PROMPT_DELAY_MS = 28 * 24 * 60 * 60 * 1000

export const ReviewPrompt = ({
	config,
	setInput,
}: Readonly<ReviewPromptProps>) => {
	if (
		!config.displayedReviewPrompt &&
		getCurrentTimestamp() - config.installed >= REVIEW_PROMPT_DELAY_MS
	) {
		return (
			<div
				className="fixed top-6 right-6 z-30 flex flex-col rounded-lg bg-dark-700 p-5 text-white shadow-md"
				data-recedes
			>
				<p className="mb-2 text-lg font-medium">
					<Trans>You&apos;ve been using Weather Please for a while</Trans>
				</p>
				<p className="mb-4 text-sm text-dark-100">
					<Trans>Would you like to leave a review?</Trans>
				</p>
				<div className="flex flex-row gap-2">
					<Button
						href={`${isFirefox() ? FIREFOX_STORE_URL : CHROME_STORE_URL}/reviews`}
						onClick={() =>
							setInput((prev) => ({
								...prev,
								displayedReviewPrompt: true,
							}))
						}
					>
						<Trans>Leave a review</Trans>
					</Button>
					<Button
						onClick={() =>
							setInput((prev) => ({
								...prev,
								displayedReviewPrompt: true,
							}))
						}
						secondary
					>
						<Trans>Never show this again</Trans>
					</Button>
				</div>
			</div>
		)
	} else {
		return null
	}
}
