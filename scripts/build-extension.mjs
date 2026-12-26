import { config } from 'dotenv'
import fs from 'fs-extra'
import { spawnSync } from 'node:child_process'
import path from 'node:path'

import { buildExtensionOutput } from './build.mjs'
import { getExtensionSourceFiles } from './lib/extension-source.mjs'
import { rootPath } from './lib/root.mjs'

// Bundled file names depend on where this folder sits relative to node_modules,
// so a fixed location lets Mozilla's reviewers reproduce the build.
const stage = path.join(rootPath, '.extension-build')

// Next.js runs directly because pnpm can re-link the shared node_modules to this
// folder, which is deleted afterwards.
const runNext = (args, env) => {
	const result = spawnSync(
		process.execPath,
		[path.join(stage, 'node_modules', 'next', 'dist', 'bin', 'next'), ...args],
		{ cwd: stage, env, stdio: 'inherit' },
	)
	if (result.error) throw result.error
	if (result.status !== 0) {
		throw new Error(
			`Build command failed (${result.signal ?? result.status}): ${args.join(' ')}`,
		)
	}
}

try {
	fs.emptyDirSync(stage)
	config({
		path: [
			'.env.production.local',
			'.env.local',
			'.env.production',
			'.env',
		].map((file) => path.join(rootPath, file)),
		quiet: true,
	})
	for (const file of getExtensionSourceFiles()) {
		fs.copySync(path.join(rootPath, file), path.join(stage, file))
	}
	fs.symlinkSync(
		path.join(rootPath, 'node_modules'),
		path.join(stage, 'node_modules'),
		'junction',
	)
	const env = {
		...process.env,
		NEXT_PUBLIC_WEATHER_PLEASE_BUILD_TARGET: 'extension',
		WEATHER_PLEASE_BUILD_TARGET: 'extension',
	}
	runNext(['build', '--webpack'], env)
	buildExtensionOutput({ rootDirectory: stage })
	fs.moveSync(path.join(stage, 'extension'), path.join(rootPath, 'extension'), {
		overwrite: true,
	})
} catch (error) {
	console.error('Build failed:', error)
	process.exitCode = 1
} finally {
	fs.removeSync(stage)
}
