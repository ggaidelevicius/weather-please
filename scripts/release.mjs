import AdmZip from 'adm-zip'
import { spawnSync } from 'child_process'
import fs from 'fs'
import path from 'path'

import { createReleaseManifest, productionGoogleClientId } from './build.mjs'
import { getReleaseEnvProblems, loadBuildEnv } from './lib/build-env.mjs'
import { packageFirefox } from './lib/firefox-package.mjs'
import { readJson, writeJson } from './lib/json.mjs'
import { setCwdToRoot } from './lib/root.mjs'

setCwdToRoot()

const EXTENSION_DIR = 'extension'
const MANIFEST_PATH = 'manifest.json'
const PACKAGE_PATH = 'package.json'
const EXTENSION_MANIFEST_PATH = path.join(EXTENSION_DIR, MANIFEST_PATH)

const args = process.argv.slice(2)
const releaseType = args[0]
const pnpmCommand = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

const checkEnvironment = () => {
	loadBuildEnv()
	const problems = getReleaseEnvProblems(process.env)
	if (problems.length === 0) return
	console.error(
		[
			'Release stopped. Nothing was built, and the version is unchanged.',
			...problems.map((problem) => `- ${problem}`),
			'Set these in .env.local, then run the release again.',
		].join('\n'),
	)
	process.exit(1)
}

const buildRelease = () => {
	const result = spawnSync(pnpmCommand, ['build'], {
		cwd: process.cwd(),
		stdio: 'inherit',
	})
	if (result.error) throw result.error
	if (result.status !== 0)
		throw new Error(`Build failed: ${result.signal ?? result.status}`)
}

const bumpVersion = (currentVersion, releaseType) => {
	const [major, minor, patch] = currentVersion.split('.').map(Number)

	switch (releaseType) {
		case 'major':
			return `${major + 1}.0.0`
		case 'minor':
			return `${major}.${minor + 1}.0`
		case 'patch':
			return `${major}.${minor}.${patch + 1}`
		default:
			throw new Error('Invalid release type')
	}
}

const createZipWithContents = (zip, contentPath, zipName) => {
	const addFolderContentsToZip = (folderPath, zipFolderPath = '') => {
		const items = fs.readdirSync(folderPath)

		if (items.length === 0) {
			zip.addFile(zipFolderPath + '/', Buffer.alloc(0))
		} else {
			items.forEach((item) => {
				const itemPath = folderPath + '/' + item
				if (fs.statSync(itemPath).isDirectory()) {
					addFolderContentsToZip(
						itemPath,
						zipFolderPath ? zipFolderPath + '/' + item : item,
					)
				} else if (itemPath.slice(-4).toLowerCase() !== '.zip') {
					zip.addFile(
						zipFolderPath ? zipFolderPath + '/' + item : item,
						fs.readFileSync(itemPath),
					)
				}
			})
		}
	}

	addFolderContentsToZip(contentPath)

	// Keep the unpacked build usable with its own development registration.
	const manifest = createReleaseManifest(
		JSON.parse(zip.readAsText(MANIFEST_PATH)),
	)
	zip.updateFile(
		MANIFEST_PATH,
		Buffer.from(JSON.stringify(manifest, null, '\t') + '\n'),
	)
	if (
		JSON.parse(zip.readAsText(MANIFEST_PATH)).oauth2?.client_id !==
		productionGoogleClientId
	) {
		throw new Error('Chrome release is missing its production OAuth client.')
	}
	zip.writeZip(zipName)
	fs.renameSync(zipName, EXTENSION_DIR + '/' + zipName)
}

const processReleaseType = (releaseType) => {
	const validReleaseTypes = ['major', 'minor', 'patch']
	if (!validReleaseTypes.includes(releaseType)) {
		console.log(
			"Error: Invalid release type. Use 'major', 'minor', or 'patch'.",
		)
		process.exit(1)
	}

	checkEnvironment()
	buildRelease()

	const manifestContent = readJson({ filePath: MANIFEST_PATH })
	const packageContent = readJson({ filePath: PACKAGE_PATH })

	const newVersion = bumpVersion(manifestContent.version, releaseType)

	manifestContent.version = newVersion
	packageContent.version = newVersion

	writeJson({ data: manifestContent, filePath: MANIFEST_PATH })
	writeJson({ data: packageContent, filePath: PACKAGE_PATH })

	console.log(
		`Version in manifest.json and package.json updated to: ${newVersion}`,
	)

	const extensionManifest = readJson({ filePath: EXTENSION_MANIFEST_PATH })
	writeJson({
		data: { ...extensionManifest, version: newVersion },
		filePath: EXTENSION_MANIFEST_PATH,
	})
	createZipWithContents(
		new AdmZip(),
		EXTENSION_DIR,
		`weather-please-${newVersion}.zip`,
	)
	packageFirefox()
	process.exit(0)
}

if (!releaseType) {
	console.log("Enter the release type ('major', 'minor', or 'patch'): ")
	process.stdin.once('data', (data) => {
		const input = data.toString().trim()
		processReleaseType(input)
	})
} else {
	processReleaseType(releaseType)
}
