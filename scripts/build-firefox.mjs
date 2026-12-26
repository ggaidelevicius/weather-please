import { spawnSync } from 'node:child_process'
import path from 'node:path'

import { packageFirefox } from './lib/firefox-package.mjs'
import { rootPath } from './lib/root.mjs'

const result = spawnSync(
	process.execPath,
	[path.join(rootPath, 'scripts', 'build-extension.mjs')],
	{ cwd: rootPath, stdio: 'inherit' },
)
if (result.error) throw result.error
if (result.status !== 0)
	throw new Error(`Build failed: ${result.signal ?? result.status}`)

const { sourcePath, zipPath } = packageFirefox()
console.log(`Firefox ZIP created: ${zipPath}`)
console.log(`Source ZIP created: ${sourcePath}`)
