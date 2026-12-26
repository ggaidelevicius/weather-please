import AdmZip from 'adm-zip'
import path from 'node:path'

import { readJson } from './json.mjs'
import { rootPath } from './root.mjs'
import { createSourceArchive } from './source-archive.mjs'

// Turns the Chrome build in extension/ into the ZIP for Firefox, along with the
// source ZIP that Mozilla's reviewers rebuild it from. The folder itself stays
// as Chrome's build.
export const packageFirefox = ({ rootDirectory = rootPath } = {}) => {
	const extensionPath = path.join(rootDirectory, 'extension')
	const manifest = createFirefoxManifest(
		readJson({ filePath: path.join(extensionPath, 'manifest.json') }),
	)
	const name = `weather-please-${manifest.version}-firefox`
	const zipPath = path.join(extensionPath, `${name}.zip`)
	const zip = new AdmZip()
	zip.addLocalFolder(extensionPath, '', (file) => !/\.zip$/i.test(file))
	zip.updateFile(
		'manifest.json',
		Buffer.from(JSON.stringify(manifest, null, '\t') + '\n'),
	)
	zip.writeZip(zipPath)
	return {
		sourcePath: createSourceArchive({
			destination: path.join(extensionPath, `${name}-source.zip`),
			rootDirectory,
		}),
		zipPath,
	}
}

export const createFirefoxManifest = ({
	minimum_chrome_version: _minimumChromeVersion,
	// Google sign-in goes through Chrome's own identity service.
	oauth2: _oauth2,
	...manifest
}) => ({
	...manifest,
	browser_specific_settings: {
		gecko: {
			id: '{9282bc49-b1b4-4f46-b135-1dfe00f182c9}',
			strict_min_version: '139.0',
		},
	},
})
