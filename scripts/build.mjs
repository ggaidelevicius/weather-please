import fs from 'fs-extra'
import { globSync } from 'glob'
import path from 'path'
import { fileURLToPath } from 'url'
import { z } from 'zod'

import { readJson, writeJson } from './lib/json.mjs'
import { rootPath } from './lib/root.mjs'

export const buildExtensionOutput = ({ rootDirectory = rootPath } = {}) => {
	const fromRoot = (...parts) => path.join(rootDirectory, ...parts)
	const manifest = readJson({ filePath: fromRoot('manifest.json') })
	const clientId = chromeClientIdSchema.parse(
		process.env.NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID,
	)
	if (clientId) manifest.oauth2 = googleOAuth(clientId)

	const sourcePath = fromRoot('out', '_next')
	const destinationPath = fromRoot('out', 'next')
	fs.moveSync(sourcePath, destinationPath, { overwrite: true })
	console.log('Moved _next directory to next.')

	const extensionPath = fromRoot('extension')
	fs.ensureDirSync(extensionPath)

	for (const file of fs.readdirSync(extensionPath)) {
		fs.removeSync(path.join(extensionPath, file))
	}

	for (const file of globSync(fromRoot('out/**/*.{html,js}'), {
		nodir: true,
	})) {
		let content = fs.readFileSync(file, 'utf-8')
		content = content.replace(/\/_next\//g, '/next/')
		fs.writeFileSync(file, content, 'utf-8')
	}

	// The marketing landing page lives at the site root; the extension's new
	// tab page is the app exported from the /demo route.
	fs.moveSync(
		fromRoot('out', 'demo.html'),
		path.join(extensionPath, 'index.html'),
	)
	fs.moveSync(
		fromRoot('out', 'favicon.png'),
		path.join(extensionPath, 'favicon.png'),
	)
	fs.copySync(fromRoot('out', 'next'), path.join(extensionPath, 'next'))
	fs.copySync(fromRoot('_locales'), path.join(extensionPath, '_locales'))
	fs.removeSync(fromRoot('out'))
	writeJson({
		data: manifest,
		filePath: path.join(extensionPath, 'manifest.json'),
	})
	fs.copySync(
		fromRoot('openstreetmap-tile-rules.json'),
		path.join(extensionPath, 'openstreetmap-tile-rules.json'),
	)

	console.log('Processing completed.')
}

// Chrome binds this public client ID to the published Web Store item.
export const productionGoogleClientId =
	'233947943761-j2q9slrm3htlr72t21u49sh8asb205o0.apps.googleusercontent.com'

export const createReleaseManifest = (manifest) => ({
	...manifest,
	oauth2: googleOAuth(productionGoogleClientId),
})

const googleOAuth = (clientId) => ({
	client_id: clientId,
	scopes: [
		'openid',
		'email',
		'https://www.googleapis.com/auth/calendar.events.readonly',
	],
})

const chromeClientIdSchema = z
	.string()
	.trim()
	.regex(
		/^(?:[\w-]+\.apps\.googleusercontent\.com)?$/,
		'Expected NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID to be a Google OAuth client ID.',
	)
	.optional()

const isCliInvocation =
	process.argv[1] &&
	path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isCliInvocation) {
	try {
		buildExtensionOutput()
	} catch (error) {
		console.error('An error occurred:', error)
		process.exitCode = 1
	}
}
