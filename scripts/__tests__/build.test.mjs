// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

import { buildExtensionOutput, createReleaseManifest } from '../build.mjs'
import { rootPath } from '../lib/root.mjs'

afterEach(() => vi.unstubAllEnvs())

it('packages the Chrome client ID and Calendar scopes in the manifest', () => {
	const clientId = '123-chrome.apps.googleusercontent.com'
	vi.stubEnv('NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID', clientId)
	const { manifest } = buildFixture()
	expect(manifest.permissions).toContain('identity')
	expect(manifest.oauth2).toEqual({
		client_id: clientId,
		scopes: [
			'openid',
			'email',
			'https://www.googleapis.com/auth/calendar.events.readonly',
		],
	})
})

it.each([undefined, ''])(
	'omits OAuth without a Chrome client ID (%s)',
	(id) => {
		vi.stubEnv('NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID', id)
		vi.stubEnv(
			'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
			'old-web.apps.googleusercontent.com',
		)
		expect(buildFixture().manifest).not.toHaveProperty('oauth2')
	},
)

it.each([undefined, '123-dev.apps.googleusercontent.com'])(
	'pins the Web Store client without changing the unpacked manifest (%s)',
	(id) => {
		vi.stubEnv('NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID', id)
		const { manifest } = buildFixture()
		const release = createReleaseManifest(manifest)
		expect(manifest.oauth2?.client_id).toBe(id)
		expect(release.oauth2).toEqual({
			client_id:
				'233947943761-j2q9slrm3htlr72t21u49sh8asb205o0.apps.googleusercontent.com',
			scopes: [
				'openid',
				'email',
				'https://www.googleapis.com/auth/calendar.events.readonly',
			],
		})
		expect(release.version).toBe(manifest.version)
	},
)

it('rejects an invalid Chrome client ID', () => {
	vi.stubEnv('NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID', 'invalid')
	expect(buildFixture).toThrow('NEXT_PUBLIC_GOOGLE_CHROME_CLIENT_ID')
})

it('packages an enabled application identity rule for map tile requests', () => {
	const { manifest, resource, rules } = buildFixture()
	expect(manifest.permissions).toContain('declarativeNetRequestWithHostAccess')
	expect(manifest.host_permissions).toContain(
		'https://tile.openstreetmap.org/*',
	)
	expect(resource.enabled).toBe(true)
	expect(rules).toContainEqual(
		expect.objectContaining({
			action: {
				requestHeaders: [
					{
						header: 'User-Agent',
						operation: 'set',
						value: expect.stringContaining('WeatherPlease'),
					},
				],
				type: 'modifyHeaders',
			},
			condition: {
				resourceTypes: ['image'],
				urlFilter: '||tile.openstreetmap.org/',
			},
		}),
	)
})

const buildFixture = () => {
	const rootDirectory = fs.mkdtempSync(
		path.join(os.tmpdir(), 'weather-build-test-'),
	)
	try {
		for (const directory of ['out/_next', '_locales/en']) {
			fs.mkdirSync(path.join(rootDirectory, directory), { recursive: true })
		}
		for (const file of ['out/demo.html', 'out/favicon.png']) {
			fs.writeFileSync(path.join(rootDirectory, file), '')
		}
		for (const file of ['manifest.json', 'openstreetmap-tile-rules.json']) {
			fs.copyFileSync(path.join(rootPath, file), path.join(rootDirectory, file))
		}

		buildExtensionOutput({ rootDirectory })

		const extensionPath = path.join(rootDirectory, 'extension')
		const manifest = JSON.parse(
			fs.readFileSync(path.join(extensionPath, 'manifest.json'), 'utf8'),
		)
		const resource = manifest.declarative_net_request.rule_resources.find(
			(resource) => resource.id === 'openstreetmap_tile_headers',
		)
		const rules = JSON.parse(
			fs.readFileSync(path.join(extensionPath, resource.path), 'utf8'),
		)
		return { manifest, resource, rules }
	} finally {
		fs.rmSync(rootDirectory, { force: true, recursive: true })
	}
}
