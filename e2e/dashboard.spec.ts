import { chromium, expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'

import { exerciseDashboard, prepareWeather } from './weather-fixture'

test('web onboarding, settings persistence, and detail navigation', async ({
	context,
	page,
}) => {
	const errors: string[] = []
	page.on('pageerror', (error) => errors.push(error.message))
	await prepareWeather(context)
	await page.goto('/demo')
	await exerciseDashboard(page)
	expect(errors).toEqual([])
})

test('extension hydrates under MV3 and supports the dashboard flow', async () => {
	const extensionPath = path.resolve('extension')
	const context = await chromium.launchPersistentContext('', {
		args: [
			`--disable-extensions-except=${extensionPath}`,
			`--load-extension=${extensionPath}`,
		],
		channel: 'chromium',
		headless: true,
	})
	try {
		await prepareWeather(context)
		const page = await context.newPage()
		const errors: string[] = []
		page.on('pageerror', (error) => errors.push(error.message))
		page.on('console', (message) => {
			if (
				message.type() === 'error' &&
				/content security policy|refused to execute/i.test(message.text())
			)
				errors.push(message.text())
		})
		await page.goto('chrome://newtab/')
		await page.waitForURL('chrome-extension://**/index.html')
		await exerciseDashboard(page)
		await page.getByRole('button', { exact: true, name: 'Settings' }).click()
		await page
			.getByRole('button', { exact: true, name: 'Integrations' })
			.click()
		const manifest = z
			.object({
				oauth2: z.object({ client_id: z.string().min(1) }).optional(),
			})
			.parse(
				JSON.parse(
					readFileSync(path.join(extensionPath, 'manifest.json'), 'utf8'),
				),
			)
		const google = page.getByRole('region', { name: 'Google Calendar' })
		if (manifest.oauth2?.client_id) {
			await expect(
				google.getByRole('button', { exact: true, name: 'Connect' }),
			).toBeVisible()
			await page.keyboard.press('Escape')
			await expect(page.getByRole('dialog')).toHaveCount(0)
			const notice = page
				.getByRole('complementary')
				.filter({ hasText: 'Google Calendar now uses' })
			await expect(notice).toHaveCount(0)
			await page.evaluate(() => {
				localStorage.setItem(
					'weather-please:microsoft-calendar-connection',
					JSON.stringify({
						accounts: [
							{
								accessToken: 'legacy-test-token',
								accountId: 'legacy-google',
								accountLabel: 'legacy@example.com',
								category: 'personal',
								expiresAt: 0,
								isSessionExpired: false,
								provider: 'google',
								refreshToken: 'legacy-test-refresh',
							},
						],
					}),
				)
			})
			await page.reload()
			await expect(
				notice.getByRole('button', { name: 'Reconnect' }),
			).toBeVisible()
			await notice.getByRole('button', { name: 'Dismiss' }).click()
			await expect(notice).toHaveCount(0)
			await page.reload()
			await page.getByRole('button', { exact: true, name: 'Settings' }).click()
			await page
				.getByRole('button', { exact: true, name: 'Integrations' })
				.click()
			await expect(
				google.getByRole('button', { name: 'Reconnect' }),
			).toBeVisible()
			await expect(notice).toHaveCount(0)
		} else {
			await expect(google).toHaveCount(0)
		}
		expect(errors).toEqual([])
	} finally {
		await context.close()
	}
})
