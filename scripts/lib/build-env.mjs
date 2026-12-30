import { config } from 'dotenv'
import path from 'node:path'
import { z } from 'zod'

import { rootPath } from './root.mjs'

/** Loads the local environment files. Variables that are already set win. */
export const loadBuildEnv = ({ rootDirectory = rootPath } = {}) => {
	config({
		path: [
			'.env.production.local',
			'.env.local',
			'.env.production',
			'.env',
		].map((file) => path.join(rootDirectory, file)),
		quiet: true,
	})
}

/** Describes each variable that would leave a feature out of a release. */
export const getReleaseEnvProblems = (env) => {
	const result = releaseEnvSchema.safeParse(env)
	if (result.success) return []
	return result.error.issues.map(({ path: [name] }) =>
		env[name] ? `${name} is not a valid ID.` : `${name} is missing.`,
	)
}

// Only what the packaged extension needs. The release pins its own Google
// client, and the database belongs to the website.
const releaseEnvSchema = z.object({
	NEXT_PUBLIC_MICROSOFT_CLIENT_ID: z.guid(),
})
