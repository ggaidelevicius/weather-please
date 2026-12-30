// @vitest-environment node
import { expect, it } from 'vitest'

import { getReleaseEnvProblems } from '../lib/build-env.mjs'

const NAME = 'NEXT_PUBLIC_MICROSOFT_CLIENT_ID'

it('accepts an environment with everything a release needs', () => {
	expect(
		getReleaseEnvProblems({ [NAME]: '00000000-1111-2222-3333-444444444444' }),
	).toEqual([])
})

it.each([undefined, ''])('names a variable that is missing (%s)', (value) => {
	expect(getReleaseEnvProblems({ [NAME]: value })).toEqual([
		`${NAME} is missing.`,
	])
})

it('names an invalid variable without printing its value', () => {
	expect(getReleaseEnvProblems({ [NAME]: 'your-client-id' })).toEqual([
		`${NAME} is not a valid ID.`,
	])
})
