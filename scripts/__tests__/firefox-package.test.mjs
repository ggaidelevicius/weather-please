// @vitest-environment node
import AdmZip from 'adm-zip'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, it } from 'vitest'

import { createReleaseManifest } from '../build.mjs'
import { packageFirefox } from '../lib/firefox-package.mjs'
import { rootPath } from '../lib/root.mjs'

it('packages the Chrome build for Firefox, with its source and without Chrome’s own settings', () => {
	const rootDirectory = fs.mkdtempSync(
		path.join(os.tmpdir(), 'weather-firefox-test-'),
	)
	const chromeManifest = createReleaseManifest(
		JSON.parse(fs.readFileSync(path.join(rootPath, 'manifest.json'), 'utf8')),
	)
	const files = {
		'.env.local': 'secret',
		'extension/index.html': 'page',
		'extension/manifest.json': JSON.stringify(chromeManifest),
		'extension/next/app.js': 'app',
		'extension/weather-please-1.0.0.zip': 'chrome',
		'package.json': '{}',
	}
	try {
		for (const [file, content] of Object.entries(files)) {
			const filePath = path.join(rootDirectory, file)
			fs.mkdirSync(path.dirname(filePath), { recursive: true })
			fs.writeFileSync(filePath, content)
		}
		const { sourcePath, zipPath } = packageFirefox({ rootDirectory })
		const name = `weather-please-${chromeManifest.version}-firefox`
		expect(path.basename(zipPath)).toBe(`${name}.zip`)
		expect(path.basename(sourcePath)).toBe(`${name}-source.zip`)
		expect(getFileNames(zipPath)).toEqual([
			'index.html',
			'manifest.json',
			'next/app.js',
		])
		expect(getFileNames(sourcePath)).toEqual(['package.json'])

		const {
			minimum_chrome_version: _minimumChromeVersion,
			oauth2: _oauth2,
			...shared
		} = chromeManifest
		expect(JSON.parse(new AdmZip(zipPath).readAsText('manifest.json'))).toEqual(
			{
				...shared,
				browser_specific_settings: {
					gecko: {
						id: '{9282bc49-b1b4-4f46-b135-1dfe00f182c9}',
						strict_min_version: '139.0',
					},
				},
			},
		)
		// The unpacked folder stays usable in Chrome.
		expect(
			fs.readFileSync(
				path.join(rootDirectory, 'extension/manifest.json'),
				'utf8',
			),
		).toBe(files['extension/manifest.json'])
	} finally {
		fs.rmSync(rootDirectory, { force: true, recursive: true })
	}
})

const getFileNames = (zipPath) =>
	new AdmZip(zipPath)
		.getEntries()
		.filter((entry) => !entry.isDirectory)
		.map((entry) => entry.entryName)
		.sort()
